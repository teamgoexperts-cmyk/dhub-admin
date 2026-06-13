import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { DataGrid } from '@mui/x-data-grid';
import { IconDownload } from '@tabler/icons-react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import { ToastContainer, toast } from 'react-toastify';
import { URLS } from '../../Url';
import { formatCurrency, formatDateTime, getAuthHeaders } from './financeUtils';
import { exportRowsToExcel } from 'src/utils/tableExport';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Withdrawals' }];

const mapLegacyStatus = (status) => {
  const raw = String(status || '').toLowerCase();
  if (raw === 'withdrawn') return 'pending';
  return raw || 'pending';
};

const getWithdrawalStatus = (status) => String(status || '').toLowerCase();

const isPendingWithdrawal = (status) => {
  const value = getWithdrawalStatus(status);
  return value === 'pending' || value === 'withdrawn';
};

const isApprovedWithdrawal = (status) => {
  const value = getWithdrawalStatus(status);
  return value === 'success' || value === 'completed' || value === 'approved';
};

const getAdminPartyLabel = (row) => {
  const source = String(row?.source || '').toLowerCase();
  const metadata = row?.metadata || {};
  const customerName = metadata.customerName || metadata.customerEmail || metadata.customerPhone || '';
  const customerContact = metadata.customerPhone || metadata.customerEmail || 'No contact';
  if (source === 'booking_platform_fee' || source === 'service_cart_booking') {
    return {
      name: customerName || 'Customer Booking',
      role: row?.walletOwnerRole || 'Customer',
      contact: customerContact,
    };
  }
  if (row?.providerId) {
    return { name: row.beneficiaryName || 'Partner', role: 'Partner', contact: row.beneficiaryEmail || row.beneficiaryPhone || 'No contact' };
  }
  if (source.startsWith('manual_')) {
    return { name: 'Admin Adjustment', role: 'Admin', contact: 'Internal adjustment' };
  }
  return { name: row?.beneficiaryName || 'Admin Wallet', role: 'Admin', contact: row?.beneficiaryEmail || row?.beneficiaryPhone || 'No contact' };
};

const defaultManualForm = {
  sourceRole: 'provider',
  identifier: '',
  adjustmentType: 'credit',
  amount: '',
  remark: '',
};

const Withdrawals = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [adminHistoryLoading, setAdminHistoryLoading] = useState(true);
  const [adminHistoryRows, setAdminHistoryRows] = useState([]);
  const [adminHistorySummary, setAdminHistorySummary] = useState(null);
  const [search, setSearch] = useState('');
  const [sourceRole, setSourceRole] = useState('');
  const [status, setStatus] = useState('pending');
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualForm, setManualForm] = useState(defaultManualForm);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const [selectionModel, setSelectionModel] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const fetchWithdrawals = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(URLS.GetFinanceWithdrawals, {
        headers: getAuthHeaders(),
        params: {
          searchQuery: search,
          sourceRole,
          status,
          page: 1,
          limit: 200,
        },
      });
      setRows(response.data?.data || []);
      setSummary(response.data?.summary || null);
    } catch (error) {
      const isFinanceRouteMissing = error?.response?.status === 404;
      if (!isFinanceRouteMissing) {
        toast.error(error.response?.data?.message || 'Failed to load withdrawals');
      }

      if (isFinanceRouteMissing) {
        try {
          const legacyRes = await axios.post(
            URLS.GetLegacyProviderWithdrawals,
            {},
            {
              headers: getAuthHeaders(),
              params: {
                searchQuery: search,
              },
            },
          );

          const legacyRows = (legacyRes?.data?.walletWithdraws || []).map((item) => ({
            _id: item?._id,
            createdAt: item?.logCreatedDate || item?.createdAt || '',
            beneficiaryName:
              `${item?.providerfirstName || ''} ${item?.providerLastName || ''}`.trim() || 'Unknown',
            beneficiaryEmail: item?.providerEmail || '',
            beneficiaryPhone: item?.providerPhone || '',
            sourceRole: 'provider',
            recordType: item?.source === 'wallet_transaction' ? 'wallet_transaction' : 'legacy_provider_wallet',
            walletId: item?.generateId || item?.providerId || '-',
            amount: Number(item?.amount || 0),
            status: mapLegacyStatus(item?.status),
            accountLabel: item?.providerPhone ? `Phone: ${item.providerPhone}` : 'Provider withdrawal request',
            referenceId: item?.tranction_id || item?._id || '-',
            remark: item?.reason || '',
          }));

          const legacySummary = legacyRows.reduce(
            (acc, row) => {
              acc.totalAmount += Number(row.amount || 0);
              acc.providerCount += 1;
              if (row.status === 'pending') acc.pendingCount += 1;
              return acc;
            },
            { totalAmount: 0, pendingCount: 0, providerCount: 0, customerCount: 0 },
          );

          setRows(legacyRows);
          setSummary(legacySummary);
        } catch (legacyError) {
          toast.error(legacyError.response?.data?.message || 'Failed to load withdrawals');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [search, sourceRole, status]);

  const fetchAdminHistory = useCallback(async () => {
    setAdminHistoryLoading(true);
    try {
      const response = await axios.get(URLS.GetAdminWalletLedger, {
        headers: getAuthHeaders(),
        params: {
          page: 1,
          limit: 10,
        },
      });
      setAdminHistoryRows(response.data?.data || []);
      setAdminHistorySummary(response.data?.summary || null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load admin wallet history');
    } finally {
      setAdminHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  useEffect(() => {
    fetchAdminHistory();
  }, [fetchAdminHistory]);

  const handleWithdrawalAction = async (row, action) => {
    setActionLoadingId(row._id);
    try {
      const response = await axios.post(
        URLS.UpdateFinanceWithdrawal,
        {
          recordId: row._id,
          sourceRole: row.sourceRole,
          recordType: row.recordType,
          action,
          referenceId: row.referenceId,
        },
        {
          headers: getAuthHeaders(),
        },
      );
      toast.success(response.data?.message || `Withdrawal ${action}d successfully`);
      const nextStatus = action === 'approve' ? 'success' : 'reversed';
      setRows((prevRows) =>
        prevRows.map((item) => (item._id === row._id ? { ...item, status: nextStatus } : item)),
      );
      setDetailRow((prevRow) => (prevRow?._id === row._id ? { ...prevRow, status: nextStatus } : prevRow));
      fetchAdminHistory();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} withdrawal`);
    } finally {
      setActionLoadingId('');
    }
  };

  const openManualDialog = (row = null) => {
    if (row) {
      setManualForm({
        sourceRole: row.sourceRole || 'provider',
        identifier: row.beneficiaryPhone || row.walletId || '',
        adjustmentType: 'credit',
        amount: '',
        remark: '',
      });
    } else {
      setManualForm(defaultManualForm);
    }
    setManualOpen(true);
  };

  const submitManualAdjustment = async () => {
    if (!manualForm.identifier || !manualForm.amount) {
      toast.error('Identifier and amount are required');
      return;
    }

    setManualSubmitting(true);
    try {
      const response = await axios.post(URLS.FinanceWalletAdjustment, manualForm, {
        headers: getAuthHeaders(),
      });
      toast.success(response.data?.message || 'Wallet adjusted successfully');
      setManualOpen(false);
      setManualForm(defaultManualForm);
      fetchWithdrawals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to adjust wallet');
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleBulkDelete = () => {
    if (!selectionModel.length) return;
    setConfirmDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    setConfirmDialogOpen(false);
    setBulkDeleting(true);
    try {
      const response = await axios.post(
        URLS.BulkDeleteFinanceWithdrawals,
        { recordIds: selectionModel },
        { headers: getAuthHeaders() },
      );
      toast.success(response.data?.message || 'Deleted successfully');
      setSelectionModel([]);
      fetchWithdrawals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete records');
    } finally {
      setBulkDeleting(false);
    }
  };

  const isRejectedWithdrawal = (status) => {
    const value = getWithdrawalStatus(status);
    return value === 'failed' || value === 'rejected' || value === 'reversed';
  };

  const filteredRows = useMemo(() => {
    if (!status) return rows;
    return rows.filter((row) => {
      const s = String(row.status || '').toLowerCase();
      if (status === 'pending') return s === 'pending' || s === 'withdrawn';
      if (status === 'success') return s === 'success' || s === 'completed' || s === 'approved';
      if (status === 'reversed') return s === 'reversed' || s === 'rejected' || s === 'failed';
      return s === status;
    });
  }, [rows, status]);

  const handleExportExcel = () => {
    exportRowsToExcel({
      rows: filteredRows,
      fileName: `withdrawals-${new Date().toISOString().slice(0, 10)}.xls`,
      columns: [
        { label: 'S.No', value: (_row, index) => index + 1 },
        { label: 'Requested', value: (row) => formatDateTime(row.createdAt) },
        { label: 'Beneficiary', value: 'beneficiaryName' },
        { label: 'Role', value: (row) => (row.sourceRole === 'provider' ? 'Provider' : 'Customer') },
        { label: 'Contact', value: (row) => row.beneficiaryEmail || row.beneficiaryPhone || '' },
        { label: 'Wallet Ref', value: 'walletId' },
        { label: 'Amount', value: (row) => formatCurrency(row.amount) },
        { label: 'Status', value: 'status' },
        { label: 'Reference ID', value: 'referenceId' },
        { label: 'Remark', value: 'remark' },
      ],
    });
    toast.success('Excel download started');
  };

  const columns = useMemo(
    () => [
      {
        field: 'sno',
        headerName: 'S. No',
        width: 80,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const sortedRows = params.api.getSortedRowIds();
          return sortedRows.indexOf(params.id) + 1;
        },
      },
      {
        field: 'createdAt',
        headerName: 'Requested',
        minWidth: 170,
        renderCell: (params) => formatDateTime(params.value),
      },
      {
        field: 'beneficiaryName',
        headerName: 'Beneficiary',
        minWidth: 220,
        flex: 1,
        renderCell: (params) => (
          <Box>
            <Typography variant="body2" fontWeight={700}>
              {params.row.beneficiaryName || 'Unknown'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {params.row.beneficiaryEmail || params.row.beneficiaryPhone || 'No contact'}
            </Typography>
          </Box>
        ),
      },
      {
        field: 'sourceRole',
        headerName: 'Queue',
        minWidth: 120,
        renderCell: (params) => (
          <Chip
            size="small"
            label={params.value === 'provider' ? 'Provider' : 'Customer'}
            color={params.value === 'provider' ? 'primary' : 'secondary'}
            variant="outlined"
          />
        ),
      },
      {
        field: 'walletId',
        headerName: 'Wallet Ref',
        minWidth: 150,
      },
      {
        field: 'amount',
        headerName: 'Amount',
        minWidth: 100,
        renderCell: (params) => (
          <Typography variant="body2" fontWeight={700}>
            {formatCurrency(params.value)}
          </Typography>
        ),
      },
      {
        field: 'status',
        headerName: 'Status',
        minWidth: 120,
        renderCell: (params) => {
          const statusValue = String(params.value || '').toLowerCase();
          const color =
            statusValue === 'success' || statusValue === 'completed' || statusValue === 'approved'
              ? 'success'
              : statusValue === 'pending' || statusValue === 'withdrawn'
                ? 'warning'
                : statusValue === 'failed' || statusValue === 'rejected' || statusValue === 'reversed'
                  ? 'error'
                  : 'default';

          return <Chip size="small" label={params.value} color={color} />;
        },
      },
      {
        field: 'actions',
        headerName: 'Actions',
        minWidth: 220,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const row = params.row;
          const isApproved = isApprovedWithdrawal(row.status);
          const isRejected = isRejectedWithdrawal(row.status);

          let btnText = 'Withdrawal Request';
          let btnVariant = 'outlined';
          let btnColor = 'inherit';
          let btnSx = { color: 'white', borderColor: 'rgba(255,255,255,0.3)' };

          if (isApproved) {
            btnText = 'Completed';
            btnVariant = 'contained';
            btnColor = 'success';
            btnSx = { bgcolor: 'success.main', color: 'white', '&:hover': { bgcolor: 'success.dark' } };
          } else if (isRejected) {
            btnText = 'Rejected';
            btnVariant = 'contained';
            btnColor = 'error';
            btnSx = { bgcolor: 'error.main', color: 'white', '&:hover': { bgcolor: 'error.dark' } };
          }

          return (
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant={btnVariant}
                color={btnColor}
                onClick={() => {
                  setDetailRow(row);
                  setDetailOpen(true);
                }}
                sx={btnSx}
              >
                {btnText}
              </Button>
            </Stack>
          );
        },
      },
    ],
    [actionLoadingId],
  );

  const adminHistoryColumns = useMemo(
    () => [
      {
        field: 'sno',
        headerName: 'S. No',
        width: 80,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const sortedRows = params.api.getSortedRowIds();
          return sortedRows.indexOf(params.id) + 1;
        },
      },
      {
        field: 'createdAt',
        headerName: 'Created',
        minWidth: 160,
        renderCell: (params) => formatDateTime(params.value),
      },
      {
        field: 'providerName',
        headerName: 'Party',
        minWidth: 240,
        flex: 1,
        renderCell: (params) => (
          <Box>
            {(() => {
              const party = getAdminPartyLabel(params.row);
              return (
                <>
                  <Typography variant="body2" fontWeight={700}>
                    {party.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {party.role} {party.contact ? `• ${party.contact}` : ''}
                  </Typography>
                </>
              );
            })()}
          </Box>
        ),
      },
      {
        field: 'transactionType',
        headerName: 'Type',
        minWidth: 110,
        renderCell: (params) => (
          <Chip
            size="small"
            label={String(params.row.transactionType || params.row.type || 'unknown')}
            color={String(params.row.transactionType || params.row.type || '').toLowerCase() === 'credit' ? 'success' : 'error'}
            variant="outlined"
          />
        ),
      },
      {
        field: 'amount',
        headerName: 'Amount',
        minWidth: 140,
        renderCell: (params) => (
          <Typography variant="body2" fontWeight={700}>
            {formatCurrency(params.value)}
          </Typography>
        ),
      },
      {
        field: 'balanceAfter',
        headerName: 'Balance After',
        minWidth: 150,
        renderCell: (params) => formatCurrency(params.value),
      },
      {
        field: 'status',
        headerName: 'Status',
        minWidth: 110,
        renderCell: (params) => (
          <Chip size="small" label={params.row.status || 'success'} color="success" variant="outlined" />
        ),
      },
    ],
    [],
  );

  return (
    <PageContainer title="Withdrawals" description="Customer and provider withdrawal tracking">
      <Breadcrumb title="Withdrawals" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />
      <Paper variant="outlined" sx={{ borderRadius: 2 }}>
        <Box p={3}>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="h5" fontWeight={700}>
                Withdrawals Request
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Combined view of customer wallet withdrawals and provider payout requests.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" startIcon={<IconDownload size={18} />} onClick={handleExportExcel} disabled={loading || filteredRows.length === 0} sx={excelButtonSx}>
                Excel
              </Button>
              <Button variant="outlined" onClick={fetchWithdrawals}>
                Refresh
              </Button>
              {selectionModel.length > 0 && (
                <Button
                  variant="contained"
                  color="error"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                >
                  Delete ({selectionModel.length})
                </Button>
              )}
              <Button variant="contained" onClick={() => openManualDialog()}>
                Manual Wallet Entry
              </Button>
            </Stack>
          </Stack>
          {summary ? (
            <Box
              sx={{
                mt: 2,
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
              }}
            >
              {[
                {
                  label: 'Pending approvals',
                  value: summary.pendingCount ?? 0,
                  helper: 'Withdrawals waiting for admin action',
                  accent: 'warning.main',
                },
                {
                  label: 'Provider requests',
                  value: summary.providerCount ?? 0,
                  helper: 'Partner payout requests in the queue',
                  accent: 'info.main',
                },
                {
                  label: 'Customer requests',
                  value: summary.customerCount ?? 0,
                  helper: 'Customer wallet withdrawals',
                  accent: 'success.main',
                },
                {
                  label: 'Total amount',
                  value: formatCurrency(summary.totalAmount || 0),
                  helper: 'Combined withdrawal amount',
                  accent: 'secondary.main',
                  isCurrency: true,
                },
              ].map((card) => (
                <Paper
                  key={card.label}
                  variant="outlined"
                  sx={{
                    p: 2.25,
                    borderRadius: 2,
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    minHeight: 112,
                  }}
                >
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {card.label}
                  </Typography>
                  <Typography
                    variant={card.isCurrency ? 'h6' : 'h4'}
                    fontWeight={800}
                    sx={{ color: card.accent, lineHeight: 1.1 }}
                  >
                    {card.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    {card.helper}
                  </Typography>
                </Paper>
              ))}
            </Box>
          ) : null}
        </Box>
        <Divider />
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ p: 2, alignItems: { md: 'center' } }}
        >
          <TextField
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by person, account, reference"
            sx={{ minWidth: 300, bgcolor: 'background.paper' }}
          />
          <Select
            size="small"
            value={sourceRole}
            onChange={(e) => setSourceRole(e.target.value)}
            displayEmpty
          >
            <MenuItem value="">All queues</MenuItem>
            <MenuItem value="provider">Provider</MenuItem>
            <MenuItem value="user">Customer</MenuItem>
          </Select>
          <Select size="small" value={status} onChange={(e) => setStatus(e.target.value)} displayEmpty>
            <MenuItem value="">All states</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="success">Approved</MenuItem>
            <MenuItem value="reversed">Rejected / Reversed</MenuItem>
          </Select>
        </Stack>
        <Box sx={{ width: '100%', p: 2 }}>
          <DataGrid
            autoHeight
            checkboxSelection
            disableRowSelectionOnClick
            rows={filteredRows}
            onRowSelectionModelChange={(newSelectionModel) => {
              setSelectionModel(newSelectionModel);
            }}
            rowSelectionModel={selectionModel}
            getRowId={(row) =>
              row.id ||
              row._id ||
              `${row.sourceRole || 'withdrawal'}-${row.walletId || 'wallet'}-${row.referenceId || row.createdAt || Math.random()}`
            }
            columns={columns}
            loading={loading}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </Box>
      </Paper>

      {/* <Paper variant="outlined" sx={{ borderRadius: 2, mt: 2 }}>
        <Box p={3}>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Admin Wallet History
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Recent admin credits and debits from bookings and adjustments.
              </Typography>
            </Box>
            {adminHistorySummary ? (
              <Stack direction="row" spacing={3}>
                <Typography variant="body2">
                  Total: <strong>{adminHistorySummary.totalTransactions || 0}</strong>
                </Typography>
                <Typography variant="body2">
                  Income: <strong>{formatCurrency(adminHistorySummary.totalIncome || 0)}</strong>
                </Typography>
                <Typography variant="body2">
                  Expense: <strong>{formatCurrency(adminHistorySummary.totalExpense || 0)}</strong>
                </Typography>
              </Stack>
            ) : null}
          </Stack>
        </Box>
        <Divider />
        <Box sx={{ width: '100%', p: 2 }}>
          <DataGrid
            autoHeight
            disableRowSelectionOnClick
            rows={adminHistoryRows}
            getRowId={(row) =>
              row.id ||
              row._id ||
              `${row.walletOwnerRole || 'admin'}-${row.orderId || row.bookingId || row.createdAt || Math.random()}`
            }
            columns={adminHistoryColumns}
            loading={adminHistoryLoading}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </Box>
      </Paper> */}



      <Dialog open={manualOpen} onClose={() => !manualSubmitting && setManualOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Manual Wallet Adjustment</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Select
              value={manualForm.sourceRole}
              onChange={(e) => setManualForm((prev) => ({ ...prev, sourceRole: e.target.value }))}
            >
              <MenuItem value="provider">Provider</MenuItem>
              <MenuItem value="user">Customer</MenuItem>
            </Select>
            <TextField
              label="Wallet Ref / Phone / Email"
              value={manualForm.identifier}
              onChange={(e) => setManualForm((prev) => ({ ...prev, identifier: e.target.value }))}
              fullWidth
            />
            <Select
              value={manualForm.adjustmentType}
              onChange={(e) => setManualForm((prev) => ({ ...prev, adjustmentType: e.target.value }))}
            >
              <MenuItem value="credit">Credit</MenuItem>
              <MenuItem value="debit">Debit</MenuItem>
            </Select>
            <TextField
              label="Amount"
              type="number"
              value={manualForm.amount}
              onChange={(e) => setManualForm((prev) => ({ ...prev, amount: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Remark"
              value={manualForm.remark}
              onChange={(e) => setManualForm((prev) => ({ ...prev, remark: e.target.value }))}
              multiline
              minRows={3}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={manualSubmitting} onClick={() => setManualOpen(false)}>
            Cancel
          </Button>
          <Button disabled={manualSubmitting} variant="contained" onClick={submitManualAdjustment}>
            {manualSubmitting ? 'Saving...' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>
      {/* Detailed Detail Dialog */}
      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h5">Withdrawal Details</Typography>
          <IconButton onClick={() => setDetailOpen(false)} size="small" sx={{ color: 'grey.500' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 3 }}>
          {detailRow && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                <Typography variant="caption" color="textSecondary" gutterBottom>
                  STATUS
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip
                    size="small"
                    label={detailRow.status?.toUpperCase()}
                    color={
                      isApprovedWithdrawal(detailRow.status)
                        ? 'success'
                        : isPendingWithdrawal(detailRow.status)
                        ? 'warning'
                        : 'error'
                    }
                  />
                </Box>
              </Paper>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="textSecondary">
                    AMOUNT
                  </Typography>
                  <Typography variant="subtitle1" fontWeight="600" color="primary">
                    {formatCurrency(detailRow.amount)}
                  </Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="textSecondary">
                    SOURCE ROLE
                  </Typography>
                  <Typography variant="subtitle1" fontWeight="500">
                    {detailRow.sourceRole?.toUpperCase() || 'N/A'}
                  </Typography>
                </Paper>
              </Box>

              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="caption" color="textSecondary" gutterBottom>
                  BENEFICIARY INFORMATION
                </Typography>
                <Typography variant="subtitle1" fontWeight="600" sx={{ mt: 0.5 }}>
                  {detailRow.beneficiaryName || 'N/A'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {detailRow.beneficiaryEmail || detailRow.beneficiaryPhone || 'No contact info'}
                </Typography>
                {detailRow.accountLabel && (
                  <Typography variant="body2" sx={{ mt: 1, p: 0.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                    {detailRow.accountLabel}
                  </Typography>
                )}
              </Paper>

              {/* Bank / Payout Account Details */}
              {(() => {
                const payout = detailRow.payoutAccount || detailRow.metadata?.payoutAccount || {};
                const hasBankInfo = payout.bankName || payout.accountNumber || payout.accountHolderName || payout.ifscCode || payout.upiId;
                if (!hasBankInfo) return null;
                return (
                  <Paper variant="outlined" sx={{ p: 2, borderLeft: '4px solid', borderLeftColor: 'info.main' }}>
                    <Typography variant="caption" color="textSecondary" gutterBottom>
                      BANK / PAYOUT ACCOUNT DETAILS
                    </Typography>
                    <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {payout.mode && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">Mode:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.mode?.toUpperCase()}
                          </Typography>
                        </Box>
                      )}
                      {payout.accountHolderName && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">Account Holder:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.accountHolderName}
                          </Typography>
                        </Box>
                      )}
                      {payout.bankName && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">Bank Name:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.bankName}
                          </Typography>
                        </Box>
                      )}
                      {(payout.accountNumber || payout.maskedAccountNumber) && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">Account Number:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.maskedAccountNumber || payout.accountNumber}
                          </Typography>
                        </Box>
                      )}
                      {payout.ifscCode && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">IFSC Code:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.ifscCode}
                          </Typography>
                        </Box>
                      )}
                      {payout.upiId && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2">UPI ID:</Typography>
                          <Typography variant="body2" fontWeight="500">
                            {payout.upiId}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Paper>
                );
              })()}

              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="caption" color="textSecondary" gutterBottom>
                  TRANSACTION DETAILS
                </Typography>
                <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2">Reference ID:</Typography>
                    <Typography variant="body2" fontWeight="500">
                      {detailRow.referenceId || 'N/A'}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2">Wallet ID:</Typography>
                    <Typography variant="body2" fontWeight="500">
                      {detailRow.walletId || 'N/A'}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2">Created At:</Typography>
                    <Typography variant="body2">
                      {formatDateTime(detailRow.createdAt)}
                    </Typography>
                  </Box>
                </Box>
              </Paper>

              {detailRow.remark && (
                <Paper variant="outlined" sx={{ p: 2, borderLeft: '4px solid', borderLeftColor: 'primary.main' }}>
                  <Typography variant="caption" color="textSecondary">
                    REMARK/REASON
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {detailRow.remark}
                  </Typography>
                </Paper>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          {detailRow && (() => {
            const isPending = isPendingWithdrawal(detailRow.status);
            const isApproved = isApprovedWithdrawal(detailRow.status);
            return (
              <>
                <Button
                  onClick={() => openManualDialog(detailRow)}
                  variant="outlined"
                  size="small"
                >
                  Manage Wallet
                </Button>
                <Box sx={{ flex: 1 }} />
                {isPending && (
                  <>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={actionLoadingId === detailRow._id}
                      onClick={() => handleWithdrawalAction(detailRow, 'reject')}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="contained"
                      color="success"
                      disabled={actionLoadingId === detailRow._id}
                      onClick={() => handleWithdrawalAction(detailRow, 'approve')}
                    >
                      Approve
                    </Button>
                  </>
                )}
              </>
            );
          })()}
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Confirm Dialog */}
      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
          <Typography variant="h5" color="error">
            Confirm Deletion
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 2 }}>
          <Typography variant="body1">
            Are you sure you want to delete <strong>{selectionModel.length}</strong> selected withdrawal requests?
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', p: 3, pt: 0 }}>
          <Button
            onClick={() => setConfirmDialogOpen(false)}
            variant="outlined"
            sx={{ minWidth: 100 }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmBulkDelete}
            variant="contained"
            color="error"
            sx={{ minWidth: 100 }}
            autoFocus
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default Withdrawals;

