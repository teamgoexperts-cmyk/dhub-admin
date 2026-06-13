import React, { useState, useEffect, useMemo, useRef } from 'react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import CustomCKEditor from '../../components/theme-elements/CustomCKEditor';
import { ToastContainer, toast } from 'react-toastify';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import { useTheme } from '@mui/material/styles';
import 'react-toastify/dist/ReactToastify.css';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate } from 'react-router';
import { Button, IconButton } from '@mui/material';
import { URLS } from '../../Url';
import { getEncodedImageUrl } from 'src/utils/imageHelper';
import axios from 'axios';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import {
  TextField,
  Avatar,
  Paper,
  Box,
  Typography,
  Divider,
  CardContent,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  Grid,
  styled,
  Select,
  MenuItem,
  DialogActions,
  CircularProgress,
  Menu,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconEye,
  IconAnalyze,
  IconMail,
  IconSend,
  IconTablePlus,
  IconChartBar,
  IconSettingsAutomation,
  IconCircle,
  IconDotsVertical,
  IconDownload
} from '@tabler/icons-react';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Service Provider ' }];

// Styled Components
const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

// Styled Menu Component
const StyledMenu = styled(Menu)(({ theme }) => ({
  '& .MuiPaper-root': {
    minWidth: 180,
    boxShadow: theme.shadows[8],
    borderRadius: '8px',
    '& .MuiMenuItem-root': {
      padding: '10px 16px',
      gap: '12px',
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: theme.palette.action.hover,
      },
    },
  },
}));

// Main Providers Component
const Providers = () => {
  const theme = useTheme();
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [openBulkModal, setOpenBulkModal] = useState(false);
  const [openMailModal, setOpenMailModal] = useState(false);
  const [selectionModel, setSelectionModel] = useState([]);

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData?.rolesAndPermission?.[0] || {};

  // Action Menu State
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);

  const [formEdit, setFormEdit] = useState({
    _id: '',
    status: '',
    comment: '',
  });

  const [bulkForm, setBulkForm] = useState({
    status: '',
    comment: '',
  });

  const [openMetricsModal, setOpenMetricsModal] = useState(false);
  const [metricsForm, setMetricsForm] = useState({
    providerId: '',
    providerType: 'regular',
    metrics: {
      satisfactionRate: 0,
      totalRatings: 0,
      happyResidents: 0,
      safeLocations: 0,
      isVerified: false
    }
  });

  const childCategories = [
    { label: 'ALL', id: '' },
    { label: 'Verified Partners', id: '683dbbfbb62d2a241de0f7e3' },
    { label: 'Service Center', id: '683dbc04b62d2a241de0f7e8' }
  ];

  const [selectedUser, setSelectedUser] = useState(null);
  const [isLoading, setIsLoading] = useState({ mail: false });
  const [mailForm, setMailForm] = useState({ subject: '', messageHtml: '' });
  const editorRef = useRef(null);

  const navigate = useNavigate();
  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const handleActionMenuOpen = (event, row) => {
    setActionMenuAnchor(event.currentTarget);
    setSelectedRow(row);
  };

  const handleActionMenuClose = () => {
    setActionMenuAnchor(null);
    setSelectedRow(null);
  };

  const handleAddPopUp = () => { navigate('/add-provider'); };
  const handleViewPopUp = (row) => {
    navigate('/view-provider');
    localStorage.setItem('providerId', row._id);
    handleActionMenuClose();
  };
  const handleEditPopUp = (row) => {
    navigate('/edit-provider');
    localStorage.setItem('providerId', row._id);
    handleActionMenuClose();
  };
  const handleServiceRequests = (row) => {
    localStorage.setItem('ProfessionalProviderId', row._id);
    navigate('/service-requests');
    handleActionMenuClose();
  };

  const handleMetricsPopUp = async (data) => {
    setLoading(true);
    try {
      const res = await axios.get(`${URLS.GetProviderMetrics}?providerId=${data._id}&providerType=regular`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const metricsData = res.data.data?.displayMetrics || res.data.metrics || res.data.data?.metrics;
      if (metricsData) {
        setMetricsForm({
          providerId: data._id,
          providerType: 'regular',
          metrics: {
            satisfactionRate: metricsData.satisfactionRate ?? 0,
            totalRatings: metricsData.totalRatings ?? 0,
            happyResidents: metricsData.happyResidents ?? 0,
            safeLocations: metricsData.safeLocations ?? 0,
            isVerified: metricsData.isVerified ?? false
          }
        });
      } else {
        setMetricsForm({
          providerId: data._id,
          providerType: 'regular',
          metrics: { satisfactionRate: 0, totalRatings: 0, happyResidents: 0, safeLocations: 0, isVerified: false }
        });
      }
      setOpenMetricsModal(true);
    } catch (error) {
      console.error('Error fetching metrics', error);
      setMetricsForm({
        providerId: data._id,
        providerType: 'regular',
        metrics: { satisfactionRate: 0, totalRatings: 0, happyResidents: 0, safeLocations: 0, isVerified: false }
      });
      setOpenMetricsModal(true);
    } finally {
      setLoading(false);
      handleActionMenuClose();
    }
  };

  const handleMetricsChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = value;
    if (type === 'checkbox') { finalValue = checked; }
    else if (value === '') { finalValue = 0; }
    else {
      finalValue = name === 'satisfactionRate' ? parseFloat(value) : parseInt(value);
      if (isNaN(finalValue)) finalValue = 0;
    }
    setMetricsForm(prev => ({ ...prev, metrics: { ...prev.metrics, [name]: finalValue } }));
  };

  const handleMetricsSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(URLS.UpdateProviderMetrics, metricsForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(res.data.message || 'Metrics updated successfully');
      setOpenMetricsModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update metrics');
    } finally { setLoading(false); }
  };

  const handleMailClick = (data) => {
    setSelectedUser(data);
    setOpenMailModal(true);
    setMailForm({ subject: '', messageHtml: '' });
    handleActionMenuClose();
  };

  const handleMailModalClose = () => {
    setOpenMailModal(false);
    setMailForm({ subject: '', messageHtml: '' });
  };

  const handleEditorChange = (event, editor) => {
    const data = editor.getData();
    setMailForm({ ...mailForm, messageHtml: data });
  };

  const handleMailSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) { toast.error('No user selected'); return; }
    setIsLoading((prev) => ({ ...prev, mail: true }));
    try {
      const response = await axios.post(
        URLS.ProviderSendMail,
        { sub: mailForm.subject, body: mailForm.messageHtml, userId: selectedUser._id },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      if (response.status === 200) {
        toast.success(`Email sent successfully to ${selectedUser.email}`);
        handleMailModalClose();
      } else { toast.error(response.data.message || 'Failed to send email'); }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send email');
    } finally { setIsLoading((prev) => ({ ...prev, mail: false })); }
  };

  const handleDelete = async (data) => {
    if (!token) { toast.error('Authentication token missing.'); return; }
    if (window.confirm('Do you really want to delete this provider?')) {
      setLoading(true);
      try {
        const res = await axios.delete(`${URLS.DeleteProvider}/${data._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 200) {
          toast.success(res.data.message);
          setData((prev) => prev.filter((item) => item._id !== data._id));
          setFilteredData((prev) => prev.filter((item) => item._id !== data._id));
        }
      } catch (error) { toast.error(error.response?.data?.message || 'An error occurred'); }
      finally { setLoading(false); }
    }
    handleActionMenuClose();
  };

  const handleBulkDelete = async () => {
    if (!token) return;
    if (selectionModel.length === 0) { toast.warning('Please select at least one provider.'); return; }
    const selectedProviders = selectionModel.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
    if (!window.confirm(`Delete ${selectedProviders.length} provider(s)?`)) return;
    setLoading(true);
    try {
      await axios.post(
        URLS.BulkDeleteProvider,
        { ids: selectedProviders.map((provider) => provider._id) },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      toast.success('Batch delete completed.');
      setSelectionModel([]);
      const deletedIds = new Set(selectedProviders.map((p) => p._id));
      setData((prev) => prev.filter((item) => !deletedIds.has(item._id)));
      setFilteredData((prev) => prev.filter((item) => !deletedIds.has(item._id)));
    } catch (error) { toast.error('Bulk delete failed.'); }
    finally { setLoading(false); }
  };

  const handleExport = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(URLS.ExportProviders, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          type: '',
          searchQuery: search,
          childcategoryId: selectedCategoryId,
        },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `approved-service-providers-${new Date().toISOString().slice(0, 10)}.xls`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to export providers');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusUpdate = () => {
    if (selectionModel.length === 0) { toast.warning('Please select at least one provider.'); return; }
    setBulkForm({ status: '', comment: '' });
    setOpenBulkModal(true);
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    const selectedProviders = selectionModel.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
    setLoading(true);
    try {
      for (const provider of selectedProviders) {
        const payload = { status: bulkForm.status, ...(bulkForm.status === 'rejected' && { comment: bulkForm.comment }) };
        await axios.put(`${URLS.UpdateProviderStatus}${provider._id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      }
      toast.success('Batch status update completed.');
      setSelectionModel([]);
      setOpenBulkModal(false);
      getData();
    } catch (error) { toast.error('Bulk update failed.'); }
    finally { setLoading(false); }
  };

  const getData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.post(URLS.GetProviderStatus, { type: '', childcategoryId: selectedCategoryId }, { headers: { Authorization: `Bearer ${token}` } });
      setData((res.data.activeproviders || []).filter((item) => item.status !== 'blocked'));
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  useEffect(() => { getData(); }, [selectedCategoryId]);
  useEffect(() => {
    if (search === '') { setFilteredData(data); }
    else {
      const q = search.toLowerCase();
      setFilteredData(data.filter((item) => {
        const name = `${item.firstName || ''} ${item.lastName || ''}`.toLowerCase();
        const businessName = `${item.business_name || ''}`.toLowerCase();
        const phone = `${item.phone || ''}`.toLowerCase();
        return name.includes(q) || businessName.includes(q) || phone.includes(q);
      }));
    }
  }, [data, search]);

  const handleUpdatePopUp = (data) => {
    setFormEdit({ _id: data._id, status: data.status || '', comment: data.comment || '' });
    setOpenModal(true);
    handleActionMenuClose();
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { status: formEdit.status, ...(formEdit.status === 'rejected' && { comment: formEdit.comment }) };
      const res = await axios.put(`${URLS.UpdateProviderStatus}${formEdit._id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(res.data.message);
      getData();
      setOpenModal(false);
    } catch (err) { toast.error('Update failed'); }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        field: 'sno',
        headerName: 'S. No',
        width: 60,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" height="100%">
            {params.api.getSortedRowIds().indexOf(params.id) + 1}
          </Box>
        ),
      },
      {
        field: 'sectionInfo',
        headerName: 'Provider Info',
        flex: 1.5,
        minWidth: 200,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" gap={2} height="100%">
            <Avatar src={getEncodedImageUrl(params.row.image)} sx={{ width: 40, height: 40 }} />
            <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2 }}>
                {`${params.row.firstName || ''} ${params.row.lastName || ''}`.trim() || 'N/A'}
              </Typography>
              {params.row.business_name && (
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: '0.7rem',
                    lineHeight: 1.2,
                    color: 'text.secondary',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: 220,
                  }}
                >
                  {params.row.business_name}
                </Typography>
              )}
            </Box>
          </Box>
        ),
      },
      {
        field: 'phone',
        headerName: 'Phone',
        width: 150,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" height="100%">
            <Typography variant="body2">{params.row.phone}</Typography>
          </Box>
        ),
      },
      {
        field: 'categoryName',
        headerName: 'Category Name',
        flex: 1.2,
        minWidth: 180,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" height="100%">
            <Typography variant="body2">{params.row.categoryName || params.row.childcategoryName || 'N/A'}</Typography>
          </Box>
        ),
      },
      {
        field: 'childcategoryName',
        headerName: 'Child Category',
        flex: 1,
        minWidth: 150,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" height="100%">
            <Typography variant="body2">{params.row.childcategoryName}</Typography>
          </Box>
        ),
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 120,
        headerAlign: 'center',
        align: 'center',
        renderCell: (params) => {
          let statusText;
          let statusColor;

          switch (params.row.status) {
            case 'active':
              statusText = 'Active';
              statusColor = 'success';
              break;
            case 'rejected':
              statusText = 'Rejected';
              statusColor = 'error';
              break;
            case 'blocked':
              statusText = 'Blocked';
              statusColor = 'warning';
              break;
            default:
              statusText = 'Pending';
              statusColor = 'default';
          }

          return <Chip label={statusText} size="small" color={statusColor} variant="outlined" />;
        },
      },
      {
        field: 'action',
        headerName: 'Action',
        width: 80,
        headerAlign: 'center',
        align: 'center',
        sortable: false,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" justifyContent="center" height="100%">
            <IconButton size="small" onClick={(e) => handleActionMenuOpen(e, params.row)} sx={{ p: 0 }}>
              <IconDotsVertical size={20} />
            </IconButton>
          </Box>
        ),
      },
    ];
    return baseColumns.filter((col) => col.field !== 'childcategoryName' || selectedCategoryId === '');
  }, [selectedCategoryId, rolesAndPermission]);

  const rows = useMemo(() => filteredData?.map((item, index) => ({ id: index, ...item })) || [], [filteredData]);

  return (
    <PageContainer title="Service Provider Page">
      <Breadcrumb title="Service Provider Management" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />

      <Paper variant="outlined" sx={{ mt: 3, borderRadius: '8px', overflow: 'hidden' }}>
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', mb: 3, pb: 1 }}>
            {childCategories.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategoryId === cat.id ? 'contained' : 'outlined'}
                onClick={() => setSelectedCategoryId(cat.id)}
                sx={{
                  borderRadius: '8px', px: 3, fontWeight: 600,
                  backgroundColor: selectedCategoryId === cat.id ? '#007367' : 'transparent',
                  color: selectedCategoryId === cat.id ? '#fff' : '#757575',
                  borderColor: selectedCategoryId === cat.id ? '#007367' : '#e0e0e0',
                }}
              >
                {cat.label}
              </Button>
            ))}
          </Box>

          <Box display="flex" justifyContent="space-between" alignItems="center" p={2} flexWrap="wrap" gap={2}>
            <Typography variant="h6">Service Provider List</Typography>
            <Box display="flex" gap={2} alignItems="center">
              <TextField size="small" placeholder="Search by name, business name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
              {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
                <Button variant="outlined" disabled={selectionModel.length === 0} onClick={handleBulkStatusUpdate} startIcon={<IconAnalyze size={18} />}>
                  Status ({selectionModel.length})
                </Button>
              )}
              <Button variant="contained" disabled={loading} onClick={handleExport} startIcon={<IconDownload size={18} />} sx={excelButtonSx}>
                Export
              </Button>
              {(rolesAndPermission.all_providers_delete || rolesAndPermission.accessAll) && (
                <Button variant="outlined" color="error" disabled={selectionModel.length === 0} onClick={handleBulkDelete} startIcon={<IconTrash size={18} />}>
                  Delete ({selectionModel.length})
                </Button>
              )}
              {(rolesAndPermission.all_providers_add || rolesAndPermission.accessAll) && (
                <Button variant="contained" onClick={handleAddPopUp} startIcon={<IconPlus size={20} />}>
                  Create Provider
                </Button>
              )}
            </Box>
          </Box>
        </Box>

        <Divider />
        <CardContent>
          <DataGrid
            rows={rows}
            columns={columns}
            getRowSpacing={() => ({ top: 0, bottom: 0 })}
            pageSizeOptions={[5, 10, 20]}
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
            checkboxSelection
            rowSelectionModel={selectionModel}
            onRowSelectionModelChange={setSelectionModel}
            disableRowSelectionOnClick
            autoHeight
            sx={{
              '& .MuiDataGrid-row': {
                backgroundColor: 'background.paper',
                borderBottom: '1px solid #f0f0f0',
                '&:hover': { backgroundColor: '#f8f9fa' }
              },
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                padding: '8px'
              },
              '& .MuiDataGrid-columnHeaders': { backgroundColor: '#f8f9fa', borderBottom: '1px solid #f0f0f0' }
            }}
          />
        </CardContent>
      </Paper>

      <StyledMenu
        anchorEl={actionMenuAnchor}
        open={Boolean(actionMenuAnchor)}
        onClose={handleActionMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleUpdatePopUp(selectedRow)}>
            <ListItemIcon><IconAnalyze size={18} color={theme.palette.info.main} /></ListItemIcon>
            <ListItemText>Update Status</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleEditPopUp(selectedRow)}>
            <ListItemIcon><IconEdit size={18} color={theme.palette.primary.main} /></ListItemIcon>
            <ListItemText>Edit Provider</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={() => handleServiceRequests(selectedRow)}>
          <ListItemIcon><IconTablePlus size={18} color={theme.palette.success.main} /></ListItemIcon>
          <ListItemText>Service Rates</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleViewPopUp(selectedRow)}>
          <ListItemIcon><IconEye size={18} color={theme.palette.secondary.main} /></ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleMetricsPopUp(selectedRow)}>
            <ListItemIcon><IconChartBar size={18} color={theme.palette.info.dark} /></ListItemIcon>
            <ListItemText>View Metrics</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleMailClick(selectedRow)}>
            <ListItemIcon><IconMail size={18} color={theme.palette.warning.main} /></ListItemIcon>
            <ListItemText>Send Email</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_delete || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleDelete(selectedRow)}>
            <ListItemIcon><IconTrash size={18} color={theme.palette.error.main} /></ListItemIcon>
            <ListItemText>Delete Provider</ListItemText>
          </MenuItem>
        )}
      </StyledMenu>

      {/* Modals */}
      <Dialog open={openMailModal} onClose={handleMailModalClose} maxWidth="md" fullWidth>
        <DialogTitle>Send Email to {selectedUser?.firstName}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <CustomFormLabel>Subject</CustomFormLabel>
              <TextField fullWidth value={mailForm.subject} onChange={(e) => setMailForm({ ...mailForm, subject: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <CustomFormLabel>Message</CustomFormLabel>
              <Box sx={{ border: '1px solid #ddd', minHeight: '300px' }}>
                <CKEditor editor={CustomCKEditor} data={mailForm.messageHtml} onChange={handleEditorChange} />
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleMailModalClose}>Cancel</Button>
          <Button variant="contained" onClick={handleMailSubmit} disabled={isLoading.mail}>Send</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Status</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <CustomFormLabel>Status</CustomFormLabel>
              <CustomSelect fullWidth value={formEdit.status} onChange={(e) => setFormEdit({ ...formEdit, status: e.target.value })}>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="blocked">Blocked</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </CustomSelect>
            </Grid>
            {(formEdit.status === 'blocked' || formEdit.status === 'rejected') && (
              <Grid item xs={12}>
                <CustomFormLabel>Reason</CustomFormLabel>
                <TextField fullWidth multiline rows={3} value={formEdit.comment} onChange={(e) => setFormEdit({ ...formEdit, comment: e.target.value })} />
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSubmit}>Update</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openBulkModal} onClose={() => setOpenBulkModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Bulk Status Update ({selectionModel.length})</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <CustomFormLabel>Status</CustomFormLabel>
              <CustomSelect fullWidth value={bulkForm.status} onChange={(e) => setBulkForm({ ...bulkForm, status: e.target.value })}>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="blocked">Blocked</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </CustomSelect>
            </Grid>
            {bulkForm.status === 'rejected' && (
              <Grid item xs={12}>
                <CustomFormLabel>Reason</CustomFormLabel>
                <TextField fullWidth multiline rows={3} value={bulkForm.comment} onChange={(e) => setBulkForm({ ...bulkForm, comment: e.target.value })} />
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenBulkModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleBulkSubmit}>Update All</Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default Providers;

