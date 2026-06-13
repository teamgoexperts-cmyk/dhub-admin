import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Button, Avatar, Typography, Chip, Paper, Divider, CardContent,
  TextField, Dialog, DialogTitle, DialogContent, DialogActions, Alert,
  Stack, Pagination, styled,
} from '@mui/material';
import { IconCheck, IconX, IconEye, IconDownload } from '@tabler/icons-react';
import { useTheme } from '@mui/material/styles';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PageContainer from 'src/components/container/PageContainer';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import { URLS } from 'src/Url';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Partner Deletion Requests' }];

const CustomPagination = styled(Pagination)({ '& .MuiPaginationItem-root': { borderRadius: '6px' } });

const STATUS_COLORS = { pending: 'warning', processed: 'success', cancelled: 'error' };

const PartnerDeletionRequests = () => {
  const theme = useTheme();
  const token = JSON.parse(localStorage.getItem('user'))?.token || '';
  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData?.rolesAndPermission?.[0] || {};

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const LIMIT = 10;

  const [actionLoading, setActionLoading] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: '', row: null });
  const [detailDialog, setDetailDialog] = useState({ open: false, row: null });

  const getData = useCallback(async (page = 1, searchQuery = '', status = 'pending') => {
    setLoading(true);
    try {
      const res = await axios.post(URLS.DeletionRequestsGetAll, {
        page, limit: LIMIT, status, ...(searchQuery.trim() && { searchQuery: searchQuery.trim() }),
      }, { headers: { Authorization: `Bearer ${token}` } });

      setData(res.data.data || []);
      setTotalCount(res.data.count || 0);
      setTotalPages(res.data.totalPages || 1);
      setCurrentPage(res.data.currentPage || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch deletion requests');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { getData(1, '', statusFilter); }, [getData, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => getData(1, search, statusFilter), 500);
    return () => clearTimeout(t);
  }, [search, getData, statusFilter]);

  const handleApprove = async () => {
    const row = confirmDialog.row;
    setActionLoading(row._id);
    setConfirmDialog({ open: false, type: '', row: null });
    try {
      await axios.put(`${URLS.DeletionRequestApprove}/${row._id}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Request approved. Provider account deleted.');
      getData(currentPage, search, statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    const row = confirmDialog.row;
    setActionLoading(row._id);
    setConfirmDialog({ open: false, type: '', row: null });
    try {
      await axios.put(`${URLS.DeletionRequestReject}/${row._id}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Request rejected.');
      getData(currentPage, search, statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(URLS.ExportProviderDeletionRequests, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          status: statusFilter,
          searchQuery: search,
        },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `partner-deletion-requests-${new Date().toISOString().slice(0, 10)}.xls`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export deletion requests');
    } finally {
      setLoading(false);
    }
  };

  const columns = useMemo(() => [
    {
      field: 'sno', headerName: 'S.No', width: 60, sortable: false,
      renderCell: (params) => params.api.getSortedRowIds().indexOf(params.id) + 1,
    },
    {
      field: 'provider', headerName: 'Provider', flex: 1, minWidth: 200,
      renderCell: (params) => {
        const p = params.row.provider;
        const name = p ? `${p.firstName || ''} ${p.lastName || ''}`.trim() || p.business_name || 'Unknown' : 'Unknown';
        return (
          <Box display="flex" alignItems="center" gap={1.5}>
            <Avatar src={p?.image ? `${URLS.FileBase}${p.image}` : ''} sx={{ width: 36, height: 36 }} />
            <Box>
              <Typography variant="body2" fontWeight={500}>{name}</Typography>
              <Typography variant="caption" color="text.secondary">{p?.phone || ''}</Typography>
            </Box>
          </Box>
        );
      },
    },
    {
      field: 'email', headerName: 'Email', flex: 1, minWidth: 180,
      renderCell: (params) => params.row.provider?.email || 'N/A',
    },
    {
      field: 'serviceCategory', headerName: 'Category', flex: 0.8, minWidth: 150,
      renderCell: (params) => params.row.serviceCategory || 'N/A',
    },
    {
      field: 'reason', headerName: 'Reason', flex: 1, minWidth: 160,
      renderCell: (params) => (
        <Chip label={params.row.reason || 'N/A'} size="small" variant="outlined" />
      ),
    },
    {
      field: 'userModel', headerName: 'Type', width: 130,
      renderCell: (params) => (
        <Chip
          label={params.row.userModel === 'professional_providers' ? 'Professional' : 'Service Provider'}
          size="small"
          color={params.row.userModel === 'professional_providers' ? 'secondary' : 'primary'}
          variant="outlined"
        />
      ),
    },
    {
      field: 'status', headerName: 'Status', width: 110,
      renderCell: (params) => (
        <Chip label={params.row.status} size="small" color={STATUS_COLORS[params.row.status] || 'default'} />
      ),
    },
    {
      field: 'requestedAt', headerName: 'Requested', width: 120,
      renderCell: (params) => {
        const d = new Date(params.row.requestedAt || params.row.createdAt);
        return <Typography variant="caption">{d.toLocaleDateString('en-IN')}</Typography>;
      },
    },
    {
      field: 'action', headerName: 'Actions', width: 220, sortable: false,
      renderCell: (params) => {
        const isPending = params.row.status === 'pending';
        return (
          <Stack direction="row" spacing={0.5}>
            <Button size="small" variant="outlined" color="secondary"
              sx={{ minWidth: 32, px: 1 }}
              onClick={() => setDetailDialog({ open: true, row: params.row })}>
              <IconEye size={16} />
            </Button>
            {isPending && (rolesAndPermission.accessAll === true) && (
              <>
                <Button size="small" variant="contained" color="success"
                  disabled={actionLoading === params.row._id}
                  sx={{ minWidth: 32, px: 1 }}
                  onClick={() => setConfirmDialog({ open: true, type: 'approve', row: params.row })}>
                  <IconCheck size={16} />
                </Button>
                <Button size="small" variant="contained" color="error"
                  disabled={actionLoading === params.row._id}
                  sx={{ minWidth: 32, px: 1 }}
                  onClick={() => setConfirmDialog({ open: true, type: 'reject', row: params.row })}>
                  <IconX size={16} />
                </Button>
              </>
            )}
          </Stack>
        );
      },
    },
  ], [actionLoading, rolesAndPermission]);

  const rows = useMemo(() => data.map((item, i) => ({ id: i, ...item })), [data]);

  return (
    <PageContainer title="Partner Deletion Requests" description="Manage partner account deletion requests">
      <Breadcrumb title="Partner Deletion Requests" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />

      <Paper variant="outlined" sx={{ mt: 3, borderRadius: 2, boxShadow: theme.shadows[2] }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" p={2} flexWrap="wrap" gap={2}>
          <Box display="flex" gap={1}>
            {['pending', 'processed', 'cancelled'].map(s => (
              <Button key={s} size="small"
                variant={statusFilter === s ? 'contained' : 'outlined'}
                color={STATUS_COLORS[s]}
                onClick={() => { setStatusFilter(s); setCurrentPage(1); }}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            ))}
          </Box>
          <TextField size="small" placeholder="Search by name, email or phone"
            value={search} onChange={e => setSearch(e.target.value)}
            sx={{ minWidth: 250 }} />
          <Button variant="contained" size="small" disabled={loading} onClick={handleExport} startIcon={<IconDownload size={16} />} sx={excelButtonSx}>
            Export
          </Button>
        </Box>

        <Box px={2} pb={1}>
          <Typography variant="caption" color="text.secondary">
            Total: {totalCount} request(s)
          </Typography>
        </Box>

        <Divider />
        <CardContent>
          {data.length === 0 && !loading ? (
            <Alert severity="info">No {statusFilter} deletion requests found.</Alert>
          ) : (
            <>
              <DataGrid rows={rows} columns={columns} loading={loading}
                autoHeight hideFooter disableRowSelectionOnClick disableColumnMenu />
              <Box display="flex" justifyContent="flex-end" alignItems="center" pt={2} gap={2}>
                <Typography variant="body2" color="text.secondary">
                  Page {currentPage} of {totalPages}
                </Typography>
                <CustomPagination count={totalPages} page={currentPage} color="primary" size="small"
                  onChange={(_, p) => { setCurrentPage(p); getData(p, search, statusFilter); }} />
              </Box>
            </>
          )}
        </CardContent>
      </Paper>

      {/* Confirm Dialog */}
      <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog({ open: false, type: '', row: null })} maxWidth="sm" fullWidth>
        <DialogTitle>
          {confirmDialog.type === 'approve' ? 'Approve Deletion Request' : 'Reject Deletion Request'}
        </DialogTitle>
        <DialogContent>
          {confirmDialog.type === 'approve' ? (
            <Alert severity="error" sx={{ mt: 1 }}>
              This will <strong>permanently soft-delete</strong> the provider's account. They will lose access immediately.
            </Alert>
          ) : (
            <Alert severity="warning" sx={{ mt: 1 }}>
              The deletion request will be cancelled. The provider's account will remain active.
            </Alert>
          )}
          {confirmDialog.row && (
            <Box mt={2}>
              <Typography variant="body2"><strong>Provider:</strong> {`${confirmDialog.row.provider?.firstName || ''} ${confirmDialog.row.provider?.lastName || ''}`.trim() || 'N/A'}</Typography>
              <Typography variant="body2"><strong>Reason:</strong> {confirmDialog.row.reason}</Typography>
              {confirmDialog.row.comment && <Typography variant="body2"><strong>Comment:</strong> {confirmDialog.row.comment}</Typography>}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setConfirmDialog({ open: false, type: '', row: null })}>Cancel</Button>
          <Button variant="contained" color={confirmDialog.type === 'approve' ? 'error' : 'warning'}
            onClick={confirmDialog.type === 'approve' ? handleApprove : handleReject}>
            {confirmDialog.type === 'approve' ? 'Approve & Delete' : 'Reject Request'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailDialog.open} onClose={() => setDetailDialog({ open: false, row: null })} maxWidth="sm" fullWidth>
        <DialogTitle>Request Details</DialogTitle>
        <DialogContent>
          {detailDialog.row && (
            <Box mt={1} display="flex" flexDirection="column" gap={1.5}>
              <Typography variant="body2"><strong>Provider:</strong> {`${detailDialog.row.provider?.firstName || ''} ${detailDialog.row.provider?.lastName || ''}`.trim() || 'N/A'}</Typography>
              <Typography variant="body2"><strong>Email:</strong> {detailDialog.row.provider?.email || 'N/A'}</Typography>
              <Typography variant="body2"><strong>Phone:</strong> {detailDialog.row.provider?.phone || 'N/A'}</Typography>
              <Typography variant="body2"><strong>Type:</strong> {detailDialog.row.userModel === 'professional_providers' ? 'Professional' : 'Service Provider'}</Typography>
              <Typography variant="body2"><strong>Service Category:</strong> {detailDialog.row.serviceCategory}</Typography>
              <Typography variant="body2"><strong>Reason:</strong> {detailDialog.row.reason}</Typography>
              {detailDialog.row.comment && <Typography variant="body2"><strong>Comment:</strong> {detailDialog.row.comment}</Typography>}
              <Typography variant="body2"><strong>Status:</strong> <Chip label={detailDialog.row.status} size="small" color={STATUS_COLORS[detailDialog.row.status]} /></Typography>
              <Typography variant="body2"><strong>Requested At:</strong> {new Date(detailDialog.row.requestedAt || detailDialog.row.createdAt).toLocaleString('en-IN')}</Typography>
              <Typography variant="body2"><strong>Expected Deletion:</strong> {detailDialog.row.expectedDeletionDate ? new Date(detailDialog.row.expectedDeletionDate).toLocaleDateString('en-IN') : 'N/A'}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailDialog({ open: false, row: null })}>Close</Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default PartnerDeletionRequests;
