import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Chip,
  Divider,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { IconDownload } from '@tabler/icons-react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import { ToastContainer, toast } from 'react-toastify';
import { URLS } from '../../Url';
import { formatDate, formatDateTime, getAuthHeaders } from './financeUtils';
import { exportRowsToExcel } from 'src/utils/tableExport';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Subscriptions' }];

const Subscriptions = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [selectionModel, setSelectionModel] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const fetchSubscriptions = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(URLS.GetFinanceSubscriptions, {
        headers: getAuthHeaders(),
        params: {
          searchQuery: search,
          status,
          paymentStatus,
          activeOnly: true,
          page: 1,
          limit: 200,
        },
      });
      setRows(response.data?.data || []);
      setSummary(response.data?.summary || null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }, [paymentStatus, search, status]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleBulkDelete = () => {
    if (!selectionModel.length) return;
    setConfirmDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    setConfirmDialogOpen(false);
    setBulkDeleting(true);
    try {
      const response = await axios.post(
        URLS.BulkDeleteFinanceSubscriptions,
        { recordIds: selectionModel },
        { headers: getAuthHeaders() },
      );
      toast.success(response.data?.message || 'Deleted successfully');
      setSelectionModel([]);
      fetchSubscriptions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete records');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportExcel = () => {
    exportRowsToExcel({
      rows,
      fileName: `subscriptions-${new Date().toISOString().slice(0, 10)}.xls`,
      columns: [
        { label: 'S.No', value: (_row, index) => index + 1 },
        { label: 'Provider', value: 'providerName' },
        { label: 'Business Name', value: 'providerBusinessName' },
        { label: 'Contact', value: (row) => row.providerEmail || row.providerPhone || '' },
        { label: 'Plan', value: 'plansName' },
        { label: 'Service', value: 'serviceName' },
        { label: 'Subscription Status', value: 'status' },
        { label: 'Payment Status', value: (row) => (row.payment_status ? 'paid' : 'unpaid') },
        { label: 'Gateway', value: 'payment_gateway' },
        { label: 'Expiry', value: (row) => formatDate(row.expire_date) },
        { label: 'Created', value: (row) => formatDateTime(row.logCreatedDate) },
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
        field: 'providerName',
        headerName: 'Provider',
        minWidth: 220,
        flex: 1,
        renderCell: (params) => (
          <Box>
            <Typography variant="body2" fontWeight={700}>
              {params.row.providerName || 'Unknown'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {params.row.providerBusinessName || params.row.providerEmail || params.row.providerPhone}
            </Typography>
          </Box>
        ),
      },
      {
        field: 'plansName',
        headerName: 'Plan',
        minWidth: 180,
        flex: 1,
      },
      {
        field: 'serviceName',
        headerName: 'Service',
        minWidth: 170,
        flex: 1,
      },
      {
        field: 'status',
        headerName: 'Subscription',
        minWidth: 140,
        renderCell: (params) => (
          <Chip
            size="small"
            label={params.value || 'unknown'}
            color={params.value === 'active' ? 'success' : 'default'}
          />
        ),
      },
      {
        field: 'payment_status',
        headerName: 'Payment',
        minWidth: 120,
        renderCell: (params) => (
          <Chip
            size="small"
            label={params.value ? 'paid' : 'unpaid'}
            color={params.value ? 'success' : 'warning'}
            variant="outlined"
          />
        ),
      },
      {
        field: 'payment_gateway',
        headerName: 'Gateway',
        minWidth: 120,
      },
      {
        field: 'expire_date',
        headerName: 'Expiry',
        minWidth: 140,
        renderCell: (params) => formatDate(params.value),
      },
      {
        field: 'logCreatedDate',
        headerName: 'Created',
        minWidth: 170,
        renderCell: (params) => formatDateTime(params.value),
      },
    ],
    [],
  );

  return (
    <PageContainer title="Subscriptions" description="Subscription purchases for active service partners">
      <Breadcrumb title="Subscriptions" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />
      <Paper variant="outlined" sx={{ borderRadius: 2 }}>
        <Box p={3}>
          <Typography variant="h5" fontWeight={700}>
            Subscriptions
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Provider subscription payments and active plan coverage for active services.
          </Typography>
          {summary ? (
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mt: 2 }}>
              <Typography variant="body2">
                Total: <strong>{summary.total}</strong>
              </Typography>
              <Typography variant="body2">
                Active: <strong>{summary.active}</strong>
              </Typography>
              <Typography variant="body2">
                Paid: <strong>{summary.paid}</strong>
              </Typography>
              <Typography variant="body2">
                Unpaid: <strong>{summary.unpaid}</strong>
              </Typography>
            </Stack>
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
            placeholder="Search by provider, plan, service"
            sx={{ minWidth: 300, bgcolor: 'background.paper' }}
          />
          <Select size="small" value={status} onChange={(e) => setStatus(e.target.value)} displayEmpty>
            <MenuItem value="">All subscription states</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="expired">Expired</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
          </Select>
          <Select
            size="small"
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            displayEmpty
          >
            <MenuItem value="">All payment states</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
            <MenuItem value="unpaid">Unpaid</MenuItem>
          </Select>
          <Box sx={{ flex: 1 }} />
          <Stack direction="row" spacing={1}>
            <Button variant="contained" startIcon={<IconDownload size={18} />} onClick={handleExportExcel} disabled={loading || rows.length === 0} sx={excelButtonSx}>
              Excel
            </Button>
            <Button variant="outlined" onClick={fetchSubscriptions}>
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
          </Stack>
        </Stack>
        <Box sx={{ width: '100%', p: 2 }}>
          <DataGrid
            autoHeight
            checkboxSelection
            disableRowSelectionOnClick
            rows={rows}
            getRowId={(row) =>
              row.id ||
              row._id ||
              `${row.providerEmail || row.providerPhone || 'subscription'}-${row.plansName || 'plan'}-${row.logCreatedDate || Math.random()}`
            }
            columns={columns}
            loading={loading}
            onRowSelectionModelChange={(newSelectionModel) => {
              setSelectionModel(newSelectionModel);
            }}
            rowSelectionModel={selectionModel}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </Box>
      </Paper>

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
            Are you sure you want to delete <strong>{selectionModel.length}</strong> selected subscriptions?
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

export default Subscriptions;

