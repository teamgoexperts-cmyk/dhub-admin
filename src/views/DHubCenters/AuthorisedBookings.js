import React, { useState, useEffect } from 'react';
import { IconTrash, IconDownload, IconUserCheck, IconEye } from '@tabler/icons-react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from '../../components/shared/ParentCard';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { URLS } from '../../Url';
import axios from 'axios';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Autherised Bookings' }];

const STATUS_COLORS = {
  pending: 'warning',
  confirmed: 'info',
  completed: 'success',
  cancelled: 'error',
  assignToProvider: 'primary',
  acceptedByProvider: 'success',
};

const valueText = (value) => {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    return value.name || value.categoryName || value.cityName || value.business_name || value.businessName || value._id || '';
  }
  return String(value);
};

const getId = (value) => value?._id || value || '';

const idMatches = (source, target) => {
  const targetId = String(getId(target) || '');
  if (!targetId) return true;
  if (Array.isArray(source)) {
    return source.some((item) => String(getId(item) || '') === targetId);
  }
  return String(getId(source) || '') === targetId;
};

const includesLoose = (source, target) => {
  const left = Array.isArray(source) ? source.map(valueText).join(' ') : valueText(source);
  const right = valueText(target);
  if (!right) return true;
  return left.toLowerCase().includes(right.toLowerCase());
};

const isActiveProvider = (provider) => {
  const status = String(provider?.status || '').toLowerCase();
  return !status || status === 'active';
};

const firstLabel = (value, fallback = '') => {
  const source = Array.isArray(value) ? value[0] : value;
  return valueText(source) || fallback;
};

const normalizeProvider = (provider) => ({
  ...provider,
  businessName: provider.businessName || provider.business_name || '',
  cityName: valueText(provider.cityName || provider.city || provider.cityId),
  categories: Array.isArray(provider.categories)
    ? provider.categories
    : Array.isArray(provider.categoryName)
      ? provider.categoryName
      : provider.categoryName
        ? [provider.categoryName]
        : [],
  type: provider.type || 'serviceCenter',
});

const statusLabel = (status) => {
  const labels = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    assignToProvider: 'Assigned',
    acceptedByProvider: 'Accepted',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return labels[status] || valueText(status) || 'Pending';
};

const detailValue = (value) => valueText(value) || '-';

const DetailItem = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={600}>
      {detailValue(value)}
    </Typography>
  </Box>
);

const buildAddress = (booking) => [
  booking?.address,
  booking?.addressLineOne,
  booking?.addressLineTwo,
  booking?.landmark,
  booking?.pincode,
].filter(Boolean).join(', ');

const customerName = (booking) => {
  const fullName = `${booking?.firstName || ''} ${booking?.lastName || ''}`.trim();
  return booking?.customerName || fullName || valueText(booking?.customerId) || '-';
};

const AuthorisedBookings = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectionModel, setSelectionModel] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignBooking, setAssignBooking] = useState(null);
  const [assignProviders, setAssignProviders] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [selectedProviderIds, setSelectedProviderIds] = useState([]);
  const [providerSearch, setProviderSearch] = useState('');
  const [viewBooking, setViewBooking] = useState(null);
  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const res = await axios.get(`${URLS.GetAutherisedBookings}${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data.bookings || []);
      setSelectionModel([]);
    } catch {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [statusFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this booking?')) return;
    try {
      const res = await axios.delete(`${URLS.DeleteAutherisedBooking}${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) { toast.success(res.data.message); fetchData(); }
    } catch { toast.error('Failed to delete'); }
  };

  const handleBulkDelete = async () => {
    if (selectionModel.length === 0) return toast.error('Please select bookings to delete');
    if (!window.confirm(`Delete ${selectionModel.length} selected booking(s)?`)) return;

    setBulkDeleting(true);
    try {
      const res = await axios.post(URLS.BulkDeleteAutherisedBookings, { ids: selectionModel }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setSelectionModel([]);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete selected bookings');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await axios.get(URLS.ExportAutherisedBookings, {
        headers: { Authorization: `Bearer ${token}` },
        params: statusFilter ? { status: statusFilter } : {},
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `dhub-authorised-bookings-${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success('Excel download started');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export authorised bookings');
    } finally {
      setExporting(false);
    }
  };

  const handleAssignPartner = async (booking) => {
    setAssignBooking(booking);
    setAssignDialogOpen(true);
    setAssignProviders([]);
    setSelectedProviderIds((booking.providerIds || []).map((id) => id?._id || id));
    setProviderSearch('');
    setAssignLoading(true);

    try {
      let providers = [];

      try {
        const res = await axios.post(
          URLS.GetAutherisedBookingProviders,
          {
            bookingId: booking._id,
            categoryId: getId(booking.categoryId),
            cityId: getId(booking.cityId),
            cityName: booking.cityName,
            providerMode: 'service-center',
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        if (res.data.success) {
          providers = res.data.data || [];
        }
      } catch {
        const fallbackRes = await axios.post(
          URLS.GetProviderStatus,
          {
            type: '',
            categoryId: getId(booking.categoryId),
            cityId: getId(booking.cityId),
          },
          { headers: { Authorization: `Bearer ${token}` } },
        );

        providers = fallbackRes.data.activeproviders || fallbackRes.data.providers || fallbackRes.data.data || [];
        providers = providers.filter((provider) => {
          const categoryMatches = getId(booking.categoryId)
            ? idMatches(provider.categoryId, booking.categoryId)
            : includesLoose(provider.categoryName || provider.categories, booking.categoryName);

          const cityMatches = getId(booking.cityId)
            ? idMatches(provider.cityId, booking.cityId)
            : includesLoose(provider.cityName, booking.cityName);

          return categoryMatches && cityMatches && isActiveProvider(provider);
        });
      }

      setAssignProviders(providers.filter(isActiveProvider).map(normalizeProvider));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load providers');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleCloseAssignDialog = () => {
    setAssignDialogOpen(false);
    setAssignBooking(null);
    setAssignProviders([]);
    setSelectedProviderIds([]);
    setProviderSearch('');
  };

  const handleProviderToggle = (providerId) => {
    setSelectedProviderIds((previous) =>
      previous.includes(providerId)
        ? previous.filter((id) => id !== providerId)
        : [...previous, providerId],
    );
  };

  const handleAssignSubmit = async () => {
    if (!assignBooking?._id) return;
    if (selectedProviderIds.length === 0) {
      toast.error('Please select at least one provider');
      return;
    }

    setAssignSubmitting(true);
    try {
      const res = await axios.put(
        `${URLS.AssignAutherisedBookingToProvider}/${assignBooking._id}`,
        {
          providerIds: selectedProviderIds,
          statusTextMessage: 'Booking sent to partner',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (res.data.success) {
        toast.success(res.data.message || 'Booking assigned successfully');
        handleCloseAssignDialog();
        fetchData();
      } else {
        toast.error(res.data.message || 'Failed to assign booking');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign booking');
    } finally {
      setAssignSubmitting(false);
    }
  };

  const filteredAssignProviders = assignProviders.filter((provider) => {
    const search = providerSearch.trim().toLowerCase();
    if (!search) return true;
    const name = [
      provider.businessName,
      provider.firstName,
      provider.lastName,
      provider.phone,
      provider.email,
    ].filter(Boolean).join(' ').toLowerCase();
    return name.includes(search);
  });

  const columns = [
    {
      field: 'sno', headerName: 'S.No', width: 65, sortable: false,
      renderCell: (params) => params.api.getRowIndexRelativeToVisibleRows(params.id) + 1,
    },
    { field: 'cityName', headerName: 'City', flex: 1 },
    { field: 'categoryName', headerName: 'Category', flex: 1 },
    { field: 'brandName', headerName: 'Brand', flex: 1 },
    {
      field: 'status', headerName: 'Status', width: 150,
      renderCell: (params) => (
        <Chip
          label={statusLabel(params.value)}
          size="small"
          color={STATUS_COLORS[params.value] || 'info'}
          sx={{ minWidth: 92, fontWeight: 700 }}
        />
      ),
    },
    { field: 'logCreatedDate', headerName: 'Date', flex: 1,
      renderCell: (params) => params.value ? new Date(params.value).toLocaleDateString('en-IN') : '-',
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 330,
      minWidth: 330,
      sortable: false,
      filterable: false,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => (
        <Stack direction="row" spacing={1} justifyContent="center" sx={{ width: '100%' }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<IconUserCheck size={15} />}
            onClick={() => handleAssignPartner(params.row)}
            disabled={params.row.status === 'completed' || params.row.status === 'cancelled'}
            sx={{ minWidth: 94 }}
          >
            Assign
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<IconEye size={15} />}
            onClick={() => setViewBooking(params.row)}
            sx={{ minWidth: 84 }}
          >
            View
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<IconTrash size={15} />}
            onClick={() => handleDelete(params.row._id)}
            sx={{ minWidth: 88 }}
          >
            Delete
          </Button>
        </Stack>
      ),
    },
  ];

  return (
    <PageContainer title="Autherised Bookings">
      <Breadcrumb title="Autherised Bookings" items={BCrumb} />
      <ToastContainer />
      <ParentCard
        title="Autherised Bookings List"
        codeModel={
          <Box display="flex" alignItems="center" gap={2}>
            <Button
              variant="contained"
              startIcon={<IconDownload size="18" />}
              onClick={handleExportExcel}
              disabled={exporting || loading}
              sx={excelButtonSx}
            >
              {exporting ? 'Exporting...' : 'Excel'}
            </Button>
            {selectionModel.length > 0 && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<IconTrash size="18" />}
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
              >
                {bulkDeleting ? 'Deleting...' : `Delete (${selectionModel.length})`}
              </Button>
            )}
            <Typography variant="body2">Filter by status:</Typography>
            <Select
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              displayEmpty
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="confirmed">Confirmed</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </Select>
          </Box>
        }
      >
        <Box sx={{ height: 600, width: '100%', mt: 2 }}>
          <DataGrid
            rows={data}
            columns={columns}
            getRowId={(row) => row._id}
            loading={loading}
            checkboxSelection
            rowSelectionModel={selectionModel}
            onRowSelectionModelChange={(newSelection) => setSelectionModel(newSelection)}
            disableRowSelectionOnClick
            disableSelectionOnClick
          />
        </Box>
      </ParentCard>

      <Dialog
        open={Boolean(viewBooking)}
        onClose={() => setViewBooking(null)}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" gap={2} flexWrap="wrap">
            <Box>
              <Typography variant="h5" fontWeight={700}>Booking Details</Typography>
              <Typography variant="body2" color="text.secondary">
                {viewBooking?._id ? `Booking ID: ${viewBooking._id}` : 'Authorised booking'}
              </Typography>
            </Box>
            {viewBooking?.status && (
              <Chip
                label={statusLabel(viewBooking.status)}
                color={STATUS_COLORS[viewBooking.status] || 'info'}
                sx={{ fontWeight: 700 }}
              />
            )}
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight={700} mb={1}>
                Booking Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="City" value={viewBooking?.cityName} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Category" value={viewBooking?.categoryName} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Brand" value={viewBooking?.brandName} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Service" value={viewBooking?.authorisedServiceName} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Type" value={viewBooking?.type} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem
                    label="Date"
                    value={viewBooking?.logCreatedDate ? new Date(viewBooking.logCreatedDate).toLocaleDateString('en-IN') : '-'}
                  />
                </Grid>
                <Grid item xs={12}>
                  <DetailItem label="Description" value={viewBooking?.description} />
                </Grid>
              </Grid>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight={700} mb={1}>
                Customer Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Customer Name" value={customerName(viewBooking)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Phone" value={viewBooking?.phone || viewBooking?.altPhone} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <DetailItem label="Email" value={viewBooking?.email} />
                </Grid>
                <Grid item xs={12}>
                  <DetailItem label="Address" value={buildAddress(viewBooking)} />
                </Grid>
              </Grid>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight={700} mb={1}>
                Assigned Partners
              </Typography>
              {Array.isArray(viewBooking?.assignedProviderSnapshots) && viewBooking.assignedProviderSnapshots.length > 0 ? (
                <Stack spacing={1}>
                  {viewBooking.assignedProviderSnapshots.map((provider, index) => (
                    <Box
                      key={provider._id || index}
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 2,
                        p: 1.5,
                      }}
                    >
                      <Typography variant="body2" fontWeight={700}>
                        {provider.businessName || provider.name || `Partner ${index + 1}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {[provider.phone, provider.cityName, provider.categoryName].filter(Boolean).join(' • ') || 'Partner details unavailable'}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No partner assigned yet.
                </Typography>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setViewBooking(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={assignDialogOpen}
        onClose={handleCloseAssignDialog}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            width: { xs: 'calc(100% - 24px)', sm: '82vw', md: 980 },
            maxWidth: 980,
            borderRadius: 2,
          },
        }}
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" gap={2} flexWrap="wrap">
            <Box>
              <Typography variant="h5" fontWeight={700}>Assign Partner</Typography>
              <Typography variant="body2" color="text.secondary">
                {assignBooking?.authorisedServiceName || 'Authorised booking'}
              </Typography>
            </Box>
            <Stack direction="row" gap={1} flexWrap="wrap">
              {assignBooking?.cityName && <Chip label={`City: ${assignBooking.cityName}`} />}
              {assignBooking?.categoryName && <Chip label={`Category: ${assignBooking.categoryName}`} />}
            </Stack>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Box display="flex" justifyContent="space-between" alignItems="center" gap={2} mb={2} flexWrap="wrap">
            <Typography variant="body2" color="text.secondary">
              Showing providers mapped to this booking category and city.
            </Typography>
            <TextField
              size="small"
              placeholder="Search provider..."
              value={providerSearch}
              onChange={(e) => setProviderSearch(e.target.value)}
              sx={{ minWidth: { xs: '100%', sm: 280 } }}
            />
          </Box>

          {assignLoading ? (
            <Box minHeight={260} display="flex" alignItems="center" justifyContent="center">
              <CircularProgress />
            </Box>
          ) : filteredAssignProviders.length === 0 ? (
            <Box minHeight={180} display="flex" alignItems="center" justifyContent="center" textAlign="center">
              <Box>
                <Typography variant="h6">No providers found</Typography>
                <Typography variant="body2" color="text.secondary">
                  No active providers matched this category and city.
                </Typography>
              </Box>
            </Box>
          ) : (
            <Grid container spacing={2}>
              {filteredAssignProviders.map((provider) => {
                const selected = selectedProviderIds.includes(provider._id);
                const fullName = `${provider.firstName || ''} ${provider.lastName || ''}`.trim();
                const displayName = provider.businessName || fullName || 'Individual';
                const categoryName = firstLabel(provider.categories, assignBooking?.categoryName || 'Category');
                const cityName = provider.cityName || valueText(assignBooking?.cityName) || 'City';

                return (
                  <Grid item xs={12} sm={6} md={4} key={provider._id}>
                    <Card
                      onClick={() => handleProviderToggle(provider._id)}
                      sx={{
                        cursor: 'pointer',
                        border: selected ? '2px solid #13deb9' : '1px solid',
                        borderColor: selected ? '#13deb9' : 'divider',
                        bgcolor: selected ? 'rgba(19, 222, 185, 0.08)' : 'background.paper',
                        borderRadius: 2,
                        height: '100%',
                        minHeight: 170,
                      }}
                    >
                      <CardContent sx={{ p: 2.5 }}>
                        <Box display="flex" gap={2} alignItems="flex-start">
                          <Avatar
                            src={provider.image || provider.logo ? URLS.FileBase + (provider.image || provider.logo) : ''}
                            sx={{ width: 64, height: 64 }}
                          >
                            {displayName.charAt(0).toUpperCase()}
                          </Avatar>
                          <Box flex={1} minWidth={0}>
                            <Typography variant="subtitle1" fontWeight={700} noWrap>
                              {displayName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" noWrap>
                              {provider.phone || provider.email || 'No contact'}
                            </Typography>
                            <Stack direction="row" gap={0.75} mt={1} flexWrap="wrap">
                              <Chip
                                label={provider.type === 'serviceCenter' ? 'Service Center' : 'Verified Partner'}
                                size="small"
                                color={provider.type === 'serviceCenter' ? 'info' : 'success'}
                              />
                              <Chip label={categoryName} size="small" variant="outlined" />
                              <Chip label={cityName} size="small" variant="outlined" />
                            </Stack>
                          </Box>
                          <Checkbox checked={selected} />
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>
            {selectedProviderIds.length} selected
          </Typography>
          <Button onClick={handleCloseAssignDialog} disabled={assignSubmitting}>Cancel</Button>
          <Button
            variant="contained"
            startIcon={assignSubmitting ? <CircularProgress size={16} color="inherit" /> : <IconUserCheck size={18} />}
            onClick={handleAssignSubmit}
            disabled={assignSubmitting || selectedProviderIds.length === 0}
          >
            {assignSubmitting ? 'Assigning...' : 'Assign Partner'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default AuthorisedBookings;
