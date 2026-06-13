import React, { useState, useEffect, useMemo } from 'react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconEye,
  IconAnalyze,
  IconTablePlus,
  IconSettingsAutomation,
  IconChartBar,
  IconCircle,
  IconDotsVertical,
  IconSearch,
  IconDownload,
  IconStar,
  IconStarFilled
} from '@tabler/icons-react';
import PageContainer from 'src/components/container/PageContainer';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Button,
  TextField,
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
  Switch,
  FormControlLabel,
  IconButton,
  Menu,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate } from 'react-router';
import { URLS } from '../../Url';
import axios from 'axios';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Service Provider ' }];

const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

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

const Providers = () => {
  const theme = useTheme();
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [openBulkModal, setOpenBulkModal] = useState(false);
  const [selectionModel, setSelectionModel] = useState([]);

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
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [cities, setCities] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  const filteredCategories = useMemo(() => {
    return categories;
  }, [categories]);

  const filteredSubcategories = useMemo(() => {
    if (selectedCategory) {
      return subcategories.filter((sc) => sc.categoryId === selectedCategory);
    }
    return subcategories;
  }, [subcategories, selectedCategory]);

  const counts = useMemo(() => {
    return {
      active: filteredData.filter((p) => p.status === 'active').length,
      inactive: filteredData.filter((p) => ['inactive', 'blocked', 'rejected', 'pending'].includes(p.status)).length,
      total: filteredData.length,
    };
  }, [filteredData]);

  const fetchFilterOptions = async () => {
    try {
      const [servicesRes, categoriesRes, subcategoriesRes, citiesRes] = await Promise.all([
        axios.post(URLS.GetOnDemandSevice, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetDemandCategory, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetOnDemandSubCategory, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetCity, {}, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      
      setServices(servicesRes.data.ondemandservices || []);
      setCategories(categoriesRes.data.ondemandcategorys || []);
      setSubcategories(subcategoriesRes.data.ondemandsubcategorys || []);
      setCities(citiesRes.data.city || []);
    } catch (error) {
      console.error('Failed to fetch options:', error);
    }
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedSubcategory('');
    setSelectedCity('');
    setSearch('');
  };

  const childCategories = [
    { label: 'ALL', id: '' },
    { label: 'Verified Partners', id: '683dbbfbb62d2a241de0f7e3' },
    { label: 'Service Center', id: '683dbc04b62d2a241de0f7e8' }
  ];

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData?.rolesAndPermission?.[0] || {};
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
  const handleServiceRequests = (row) => {
    localStorage.setItem('ProfessionalProviderId', row._id);
    navigate('/service-requests');
    handleActionMenuClose();
  };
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

  const handleMetricsPopUp = async (row) => {
    setLoading(true);
    try {
      const res = await axios.get(`${URLS.GetProviderMetrics}?providerId=${row._id}&providerType=regular`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const metricsData = res.data.data?.displayMetrics || res.data.metrics || res.data.data?.metrics;
      if (metricsData) {
        setMetricsForm({
          providerId: row._id,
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
          providerId: row._id,
          providerType: 'regular',
          metrics: { satisfactionRate: 0, totalRatings: 0, happyResidents: 0, safeLocations: 0, isVerified: false }
        });
      }
      setOpenMetricsModal(true);
    } catch (error) {
      setMetricsForm({
        providerId: row._id,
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
    if (type === 'checkbox') finalValue = checked;
    else if (value === '') finalValue = 0;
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

  const handleDelete = async (row) => {
    if (!token) return;
    handleActionMenuClose();
    if (window.confirm('Do you really want to delete this provider?')) {
      setLoading(true);
      try {
        const res = await axios.delete(`${URLS.DeleteProvider}/${row._id}`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 200) {
          toast.success(res.data.message);
          setData((prev) => prev.filter((item) => item._id !== row._id));
          setFilteredData((prev) => prev.filter((item) => item._id !== row._id));
        }
      } catch (error) { toast.error('Delete failed'); }
      finally { setLoading(false); }
    }
  };

  const handleBulkDelete = async () => {
    if (!token || selectionModel.length === 0) return;
    const selectedProviders = selectionModel.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
    if (!window.confirm(`Do you really want to delete ${selectedProviders.length} provider(s)?`)) return;
    setLoading(true);
    try {
      await axios.post(
        URLS.BulkDeleteProvider,
        { ids: selectedProviders.map((p) => p._id) },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      toast.success('Successfully deleted selected providers.');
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
          type: 'all',
          searchQuery: search,
          childcategoryId: selectedCategoryId,
          categoryId: selectedCategory,
          subcategoryId: selectedSubcategory,
          cityId: selectedCity,
        },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `service-providers-${new Date().toISOString().slice(0, 10)}.xls`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to export providers');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusUpdate = () => {
    if (selectionModel.length === 0) return;
    setBulkForm({ status: '', comment: '' });
    setOpenBulkModal(true);
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    const selectedProviders = selectionModel.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
    setLoading(true);
    try {
      for (const p of selectedProviders) {
        const payload = { status: bulkForm.status, ...((bulkForm.status === 'rejected' || bulkForm.status === 'blocked') && { comment: bulkForm.comment }) };
        await axios.put(`${URLS.UpdateProviderStatus}${p._id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      }
      toast.success('Bulk status update completed.');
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
      const res = await axios.post(URLS.GetProviderStatus, { 
        type: '', 
        childcategoryId: selectedCategoryId,
        categoryId: selectedCategory,
        subcategoryId: selectedSubcategory,
        cityId: selectedCity
      }, { headers: { Authorization: `Bearer ${token}` } });
      const providers = (res.data.activeproviders || []).filter((item) => item.status !== 'blocked');
      setData(providers.sort((a, b) => new Date(b.logCreatedDate || 0) - new Date(a.logCreatedDate || 0)));
    } catch (error) { toast.error('Failed to fetch providers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { 
    fetchFilterOptions();
  }, []);

  useEffect(() => { getData(); }, [selectedCategoryId, selectedCategory, selectedSubcategory, selectedCity]);
  useEffect(() => {
    if (search === '') setFilteredData(data);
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

  const handleUpdatePopUp = (row) => {
    setFormEdit({ _id: row._id, status: row.status || '', comment: row.comment || '' });
    setOpenModal(true);
    handleActionMenuClose();
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { status: formEdit.status, comment: formEdit.comment };
      const res = await axios.put(`${URLS.UpdateProviderStatus}${formEdit._id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(res.data.message);
      getData();
      setOpenModal(false);
    } catch (err) { toast.error('Update failed'); }
  };

  const handleToggleTrending = async (row) => {
    if (!token) return toast.error('Token missing');
    setLoading(true);
    try {
      const res = await axios.put(`${URLS.ToggleTrendingProvider}${row._id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 200) { toast.success(res.data.message); getData(); }
    } catch (error) { toast.error('Failed to toggle trending'); }
    finally { setLoading(false); }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        field: 'sno',
        headerName: 'S.No',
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
            <ImageHoverPreview
              imagePath={params?.row?.image}
              alt={`${params?.row?.firstName || ''} ${params?.row?.lastName || ''}`.trim() || 'Provider image'}
              row={params?.row}
              fallback={params?.row?.firstName?.charAt(0)?.toUpperCase()}
              avatarSx={{ width: 40, height: 40 }}
            />
            <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2 }}>
                {`${params?.row?.firstName || ''} ${params?.row?.lastName || ''}`.trim() || 'N/A'}
              </Typography>
              {params?.row?.business_name && (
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
                  {params?.row?.business_name}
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
            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{params?.row?.phone}</Typography>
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
            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
              {params?.row?.categoryName || params?.row?.childcategoryName || 'N/A'}
            </Typography>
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
            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{params?.row?.childcategoryName}</Typography>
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

          switch (params?.row?.status) {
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
            <IconButton size="small" onClick={(e) => handleActionMenuOpen(e, params?.row)} sx={{ p: 0 }}>
              <IconDotsVertical size={20} />
            </IconButton>
          </Box>
        ),
      },
    ];

    return baseColumns.filter((col) => col.field !== 'childcategoryName' || selectedCategoryId === '');
  }, [selectedCategoryId, rolesAndPermission, loading, data]);

  const rows = useMemo(() => filteredData?.map((item, index) => ({ id: index, ...item })) || [], [filteredData]);

  return (
    <PageContainer title="All Providers">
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

          <Box display="flex" justifyContent="space-between" alignItems="center" px={3} py={2} borderBottom="1px solid" borderColor="divider">
            <Typography variant="h5" fontWeight="700">Service Provider List</Typography>
            <Box display="flex" gap={1.5}>
              <Paper variant="outlined" sx={{ px: 2, py: 0.75, display: 'flex', alignItems: 'center', gap: 1, borderRadius: '12px', bgcolor: 'rgba(0, 200, 83, 0.08)', borderColor: 'success.main' }}>
                <Typography variant="caption" color="success.main" fontWeight="700" sx={{ textTransform: 'uppercase' }}>Active</Typography>
                <Typography variant="h6" color="success.main" fontWeight="700">{counts.active}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ px: 2, py: 0.75, display: 'flex', alignItems: 'center', gap: 1, borderRadius: '12px', bgcolor: 'rgba(244, 67, 54, 0.08)', borderColor: 'error.main' }}>
                <Typography variant="caption" color="error.main" fontWeight="700" sx={{ textTransform: 'uppercase' }}>Inactive</Typography>
                <Typography variant="h6" color="error.main" fontWeight="700">{counts.inactive}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ px: 2, py: 0.75, display: 'flex', alignItems: 'center', gap: 1, borderRadius: '12px', bgcolor: 'rgba(33, 150, 243, 0.08)', borderColor: 'primary.main' }}>
                <Typography variant="caption" color="primary.main" fontWeight="700" sx={{ textTransform: 'uppercase' }}>Total</Typography>
                <Typography variant="h6" color="primary.main" fontWeight="700">{counts.total}</Typography>
              </Paper>
            </Box>
          </Box>

          <Box p={3}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField fullWidth size="small" placeholder="Search by name, business, mobile..." value={search} onChange={(e) => setSearch(e.target.value)}
                  InputProps={{ startAdornment: <IconSearch size={18} style={{ marginRight: 8, opacity: 0.5 }} /> }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={2.5}>
                <Select fullWidth size="small" displayEmpty value={selectedCategory} onChange={(e) => { setSelectedCategory(e.target.value); setSelectedSubcategory(''); }}>
                  <MenuItem value="">All Categories</MenuItem>
                  {filteredCategories.map(c => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
                </Select>
              </Grid>
              <Grid item xs={12} sm={6} md={2.5}>
                <Select fullWidth size="small" displayEmpty value={selectedSubcategory} onChange={(e) => setSelectedSubcategory(e.target.value)}>
                  <MenuItem value="">All Subcategories</MenuItem>
                  {filteredSubcategories.map(sc => <MenuItem key={sc._id} value={sc._id}>{sc.name}</MenuItem>)}
                </Select>
              </Grid>
              <Grid item xs={12} sm={5} md={2.5}>
                <Select fullWidth size="small" displayEmpty value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
                  <MenuItem value="">All Cities</MenuItem>
                  {cities.map(city => <MenuItem key={city._id} value={city._id}>{city.name}</MenuItem>)}
                </Select>
              </Grid>
              <Grid item xs={12} sm={1} md={1}>
                <IconButton color="error" onClick={clearFilters} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px', bgcolor: 'background.paper' }}>
                  <IconTrash size={20} />
                </IconButton>
              </Grid>

              <Grid item xs={12} sx={{ mt: 1 }}>
                <Box display="flex" justifyContent="flex-end" alignItems="center" gap={1.5}>
                  {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
                    <Button variant="outlined" color="primary" disabled={selectionModel.length === 0} onClick={handleBulkStatusUpdate} startIcon={<IconAnalyze size={18} />} sx={{ borderRadius: '8px' }}>
                      Update Status ({selectionModel.length})
                    </Button>
                  )}
                  <Button variant="contained" disabled={loading} onClick={handleExport} startIcon={<IconDownload size={18} />} sx={excelButtonSx}>
                    Export
                  </Button>
                  {(rolesAndPermission.all_providers_delete || rolesAndPermission.accessAll) && (
                    <Button variant="outlined" color="error" disabled={selectionModel.length === 0} onClick={handleBulkDelete} startIcon={<IconTrash size={18} />} sx={{ borderRadius: '8px' }}>
                      Delete Selected ({selectionModel.length})
                    </Button>
                  )}
                  {(rolesAndPermission.all_providers_add || rolesAndPermission.accessAll) && (
                    <Button variant="contained" color="primary" onClick={handleAddPopUp} startIcon={<IconPlus size={20} />} sx={{ borderRadius: '8px', px: 3 }}>
                      Create Provider
                    </Button>
                  )}
                </Box>
              </Grid>
            </Grid>
          </Box>
        </Box>

        <Divider />
        <CardContent>
          <DataGrid
            rows={rows}
            columns={columns}
            getRowId={(row) => row.id}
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
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                '&:hover': { backgroundColor: 'rgba(0, 115, 103, 0.15)' }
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
          <MenuItem onClick={() => { handleToggleTrending(selectedRow); handleActionMenuClose(); }}>
            <ListItemIcon>
              {selectedRow?.isTrending === 'active' ? (
                <IconStarFilled size={18} color={theme.palette.warning.main} />
              ) : (
                <IconStar size={18} color={theme.palette.text.secondary} />
              )}
            </ListItemIcon>
            <ListItemText>{selectedRow?.isTrending === 'active' ? 'Untrending' : 'Set Trending'}</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleUpdatePopUp(selectedRow)}>
            <ListItemIcon><IconAnalyze size={18} color={theme.palette.info.main} /></ListItemIcon>
            <ListItemText>Change Status</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleEditPopUp(selectedRow)}>
            <ListItemIcon><IconEdit size={18} color={theme.palette.primary.main} /></ListItemIcon>
            <ListItemText>Edit</ListItemText>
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
            <ListItemText>Metrics</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_delete || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleDelete(selectedRow)}>
            <ListItemIcon><IconTrash size={18} color={theme.palette.error.main} /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
        )}
      </StyledMenu>

      {/* Modals */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Provider Status</DialogTitle>
        <form onSubmit={handleEditSubmit}>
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
            <Button variant="contained" type="submit">Update</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={openBulkModal} onClose={() => setOpenBulkModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Bulk Status Update ({selectionModel.length})</DialogTitle>
        <form onSubmit={handleBulkSubmit}>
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
              {(bulkForm.status === 'rejected' || bulkForm.status === 'blocked') && (
                <Grid item xs={12}>
                  <CustomFormLabel>Reason</CustomFormLabel>
                  <TextField fullWidth multiline rows={3} value={bulkForm.comment} onChange={(e) => setBulkForm({ ...bulkForm, comment: e.target.value })} />
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenBulkModal(false)}>Cancel</Button>
            <Button variant="contained" type="submit">Update All</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Metrics Modal */}
      <Dialog open={openMetricsModal} onClose={() => setOpenMetricsModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Provider Metrics</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <CustomFormLabel>Satisfaction Rate (%)</CustomFormLabel>
              <TextField fullWidth type="number" name="satisfactionRate" value={metricsForm.metrics.satisfactionRate} onChange={handleMetricsChange} />
            </Grid>
            <Grid item xs={6}>
              <CustomFormLabel>Total Ratings</CustomFormLabel>
              <TextField fullWidth type="number" name="totalRatings" value={metricsForm.metrics.totalRatings} onChange={handleMetricsChange} />
            </Grid>
            <Grid item xs={6}>
              <CustomFormLabel>Happy Residents</CustomFormLabel>
              <TextField fullWidth type="number" name="happyResidents" value={metricsForm.metrics.happyResidents} onChange={handleMetricsChange} />
            </Grid>
            <Grid item xs={6}>
              <CustomFormLabel>Safe Locations</CustomFormLabel>
              <TextField fullWidth type="number" name="safeLocations" value={metricsForm.metrics.safeLocations} onChange={handleMetricsChange} />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={metricsForm.metrics.isVerified} onChange={handleMetricsChange} name="isVerified" />}
                label="Is Verified"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenMetricsModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleMetricsSubmit}>Save Metrics</Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default Providers;
