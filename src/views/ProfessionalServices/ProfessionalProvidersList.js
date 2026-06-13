import React, { useState, useEffect, useMemo } from 'react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import { IconPlus, IconEdit, IconTrash, IconEye, IconAnalyze, IconTablePlus, IconUsers, IconSettingsAutomation, IconX, IconDotsVertical, IconDownload, IconStar, IconStarFilled } from '@tabler/icons-react';
import PageContainer from 'src/components/container/PageContainer';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Button } from '@mui/material';
import {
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
  IconButton,
  Menu,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate } from 'react-router';
import { URLS } from '../../Url';
import axios from 'axios';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Professional Providers' }];

// Styled Components
const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

// Main Professional Providers Component
const ProfessionalProviders = () => {
  const theme = useTheme();
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [openBulkModal, setOpenBulkModal] = useState(false);
  const [selectionModel, setSelectionModel] = useState([]);
  const [formEdit, setFormEdit] = useState({
    _id: '',
    status: '',
    comment: '',
  });
  const [bulkForm, setBulkForm] = useState({
    status: '',
    comment: '',
  });
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuRow, setMenuRow] = useState(null);

  const handleMenuOpen = (event, row) => {
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const counts = useMemo(() => {
    return {
      active: filteredData.filter((p) => p.status === 'active').length,
      inactive: filteredData.filter((p) => p.status === 'inactive').length,
      total: filteredData.length,
    };
  }, [filteredData]);

  // Filter States
  const [selectedService, setSelectedService] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  // Options States
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [cities, setCities] = useState([]);

  const filteredCategories = useMemo(() => {
    if (!selectedService) return categories;
    return categories.filter((c) => c.serviceId === selectedService);
  }, [categories, selectedService]);

  const filteredSubcategories = useMemo(() => {
    if (selectedCategory) {
      return subcategories.filter((sc) => sc.categoryId === selectedCategory);
    }
    if (selectedService) {
      return subcategories.filter((sc) => sc.serviceId === selectedService);
    }
    return subcategories;
  }, [subcategories, selectedCategory, selectedService]);

  // Delete Dialog State
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    reason: '',
    itemToDelete: null, // can be single ID or array of IDs
    isBulk: false,
  });

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData?.rolesAndPermission?.[0] || {};
  const navigate = useNavigate();
  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const handleRatePopUp = (row) => {
    localStorage.setItem('ProfessionalProviderId', row._id);
    navigate(`/provider-service-rates?providerId=${row._id}`);
  };

  const handleTeamPopUp = (row) => {
    localStorage.setItem('ProfessionalProviderId', row._id);
    localStorage.setItem('ProfessionalProviderName', `${row.firstName} ${row.lastName}`);
    navigate(`/team-management?providerId=${row._id}`);
  };

  const handleAddPopUp = () => navigate('/Addprofessional-providers');
  const handleViewPopUp = (row) => navigate(`/view-professional-provider/${row._id}`);
  const handleEditPopUp = (row) => navigate(`/edit-professional-provider/${row._id}`);

  const handleMetricsPopUp = (row) => {
    // Navigate to metrics if needed or open modal
    // navigate(`/provider-metrics/${row._id}`);
  };

  const handleDelete = (row) => {
    setDeleteDialog({
      open: true,
      reason: '',
      itemToDelete: row._id,
      isBulk: false
    });
  };

  const handleBulkDelete = () => {
    if (selectionModel.length === 0) {
      toast.warning('Please select at least one provider to delete.');
      return;
    }
    const selectedProviders = selectionModel
      .map((id) => rows.find(r => r.id === id))
      .filter(Boolean);

    setDeleteDialog({
      open: true,
      reason: '',
      itemToDelete: selectedProviders,
      isBulk: true,
    });
  };

  const handleCloseDeleteDialog = () => setDeleteDialog((prev) => ({ ...prev, open: false }));

  const handleConfirmDelete = async () => {
    if (!token) return toast.error('Authentication token missing.');
    if (!deleteDialog.reason.trim()) return toast.error('Please provide a deletion reason');

    setLoading(true);
    try {
      if (deleteDialog.isBulk) {
        await axios.post(
          URLS.BulkDeleteProfessionalProviders,
          { ids: deleteDialog.itemToDelete.map((provider) => provider._id), reason: deleteDialog.reason },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success(`Successfully deleted selected providers.`);
        setSelectionModel([]);
      } else {
        await axios.put(
          `https://api.doorstephub.com/v1/dhubApi/admin/professional-providers/delete-professional-provider/${deleteDialog.itemToDelete}`,
          { reason: deleteDialog.reason },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Provider deleted successfully');
      }
      getData();
      handleCloseDeleteDialog();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Deletion failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusUpdate = () => {
    if (selectionModel.length === 0) return toast.warning('Please select at least one provider.');
    setBulkForm({ status: '', comment: '' });
    setOpenBulkModal(true);
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    const selectedProviders = selectionModel
      .map((id) => filteredData.find(r => r.id === id))
      .filter(Boolean);

    setLoading(true);
    try {
      for (const provider of selectedProviders) {
        await axios.put(
          `https://api.doorstephub.com/v1/dhubApi/admin/professional-providers/update-professional-provider-status/${provider._id}`,
          { status: bulkForm.status, ...(bulkForm.status === 'rejected' && { comment: bulkForm.comment }) },
          { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
        );
      }
      toast.success(`Successfully updated status for selected providers.`);
      setSelectionModel([]);
      setOpenBulkModal(false);
      getData();
    } catch (error) {
      toast.error('Bulk update failed');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTrending = async (row) => {
    const newStatus = row.isTrending === 'active' ? 'inactive' : 'active';
    try {
      await axios.put(
        `https://api.doorstephub.com/v1/dhubApi/admin/professional-providers/toggleTrendingStatus/${row._id}`,
        { isTrending: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Trending status set to ${newStatus}`);
      getData();
    } catch (error) {
      toast.error('Failed to update trending status');
    }
  };

  const handleExport = async () => {
    if (!token) return toast.error('Authentication token missing.');
    setLoading(true);
    try {
      const res = await axios.get(URLS.ExportProfessionalProviders, {
        headers: { Authorization: `Bearer ${token}` },
        params: { type: 'all', searchQuery: search },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `professional-providers-${new Date().toISOString().slice(0, 10)}.xls`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to export professional providers');
    } finally {
      setLoading(false);
    }
  };

  const getData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('page', '1');
      formData.append('limit', '1000');
      formData.append('type', 'active');
      if (selectedService) formData.append('serviceId', selectedService);
      if (selectedCategory) formData.append('categoryId', selectedCategory);
      if (selectedSubcategory) formData.append('subcategoryId', selectedSubcategory);
      if (selectedCity) formData.append('cityId', selectedCity);
      if (search) formData.append('search', search);

      const res = await axios.post(
        `${URLS.Base}v1/dhubApi/admin/professional-providers/get-all-professional-providers`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setData(res.data?.data || []);
    } catch (error) {
      toast.error('Failed to fetch professional providers.');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const [servicesRes, categoriesRes, subcategoriesRes, citiesRes] = await Promise.all([
        axios.get(URLS.GetActiveServices, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetProfessionalCategoriesList, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetProfessionalSubcategoriesList, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetCity, {}, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setServices(servicesRes.data.services || []);
      setCategories(categoriesRes.data.category || []);
      setSubcategories(subcategoriesRes.data.subcategory || []);
      setCities(citiesRes.data.city || []);
    } catch (error) {
      console.error('Failed to fetch options:', error);
    }
  };

  const clearFilters = () => {
    setSelectedService('');
    setSelectedCategory('');
    setSelectedSubcategory('');
    setSelectedCity('');
    setSearch('');
  };

  useEffect(() => {
    getData();
    fetchFilterOptions();
  }, [selectedService, selectedCategory, selectedSubcategory, selectedCity, search]);

  useEffect(() => {
    if (search === '') {
      setFilteredData(data);
    } else {
      const filtered = data.filter((item) =>
        `${item.firstName || ''} ${item.lastName || ''} ${item.business_name || ''} ${item.email || ''} ${item.phone || ''}`
          .toLowerCase().includes(search.toLowerCase())
      );
      setFilteredData(filtered);
    }
  }, [data, search]);

  const handleUpdatePopUp = (data) => {
    setFormEdit({ _id: data._id, status: data.status || '', comment: data.comment || '' });
    setOpenModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        `${URLS.Base}v1/dhubApi/admin/professional-providers/update-professional-provider-status/${formEdit._id}`,
        { status: formEdit.status, ...(formEdit.status === 'rejected' && { comment: formEdit.comment }) },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      toast.success('Status updated successfully');
      getData();
      setOpenModal(false);
    } catch (err) {
      toast.error('Update failed');
    }
  };

  const columns = useMemo(() => [
    {
      field: 'sno', headerName: 'S. No', width: 60,
      renderCell: (params) => params.api.getSortedRowIds().indexOf(params.id) + 1,
    },
    {
      field: 'providerInfo', headerName: 'Provider Info', flex: 1.5, minWidth: 180,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={2}>
          <ImageHoverPreview
            imagePath={params.row.image}
            alt={`${params.row.firstName || ''} ${params.row.lastName || ''}`.trim() || 'Professional provider image'}
            row={params.row}
            fallback={params.row.firstName?.charAt(0)?.toUpperCase()}
            avatarSx={{ width: 40, height: 40 }}
          />
          <Typography variant="body2" fontWeight={600}>{`${params.row.firstName || ''} ${params.row.lastName || ''}`}</Typography>
        </Box>
      ),
    },
    { field: 'phone', headerName: 'Phone', flex: 0.7, minWidth: 100 },
    { field: 'service', headerName: 'Service', flex: 0.8, minWidth: 120, renderCell: (params) => params.row.serviceName || 'N/A' },
    {
      field: 'category', headerName: 'Category', flex: 1, minWidth: 150,
      renderCell: (params) => params.row.professionalCategoryName?.filter(Boolean).join(', ') || params.row.professionalServiceCategoryName?.filter(Boolean).join(', ') || 'N/A'
    },
    { field: 'location', headerName: 'Location', flex: 1, minWidth: 150, renderCell: (params) => `${params.row.cityName || 'N/A'}${params.row.stateName ? `, ${params.row.stateName}` : ''}` },
    {
      field: 'status', headerName: 'Status', width: 110,
      renderCell: (params) => {
        const statusMap = { active: 'success', applied: 'warning', inactive: 'default', blocked: 'error', rejected: 'error' };
        return <Chip label={params.row.status} size="small" color={statusMap[params.row.status] || 'default'} variant="outlined" />;
      }
    },
    {
      field: 'action', headerName: 'Action', width: 120, sortable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton size="small" onClick={() => handleToggleTrending(params.row)}>
            {params.row.isTrending === 'active' ? (
              <IconStarFilled size={18} color="#FFD700" />
            ) : (
              <IconStar size={18} />
            )}
          </IconButton>
          <IconButton size="small" onClick={(e) => handleMenuOpen(e, params.row)}>
            <IconDotsVertical size={18} />
          </IconButton>
        </Box>
      )
    }
  ], [loading, rolesAndPermission, filteredData]);

  const rows = useMemo(() => filteredData?.map((item, index) => ({ id: index, ...item })) || [], [filteredData]);

  return (
    <PageContainer title="Professional Providers" description="Manage professional service providers">
      <Breadcrumb title="Professional Providers Management" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />
      <Paper variant="outlined" sx={{ mt: 3, borderRadius: '8px', boxShadow: theme.shadows[2] }}>
        <Box p={2}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={2}>
            <Box display="flex" alignItems="center" gap={3}>
              <Typography variant="h6">Professional Providers List</Typography>
              <Box display="flex" gap={2}>
                <Paper variant="outlined" sx={{ px: 2, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(0, 200, 83, 0.1)', borderColor: 'success.main' }}>
                  <Typography variant="subtitle2" color="success.main" fontWeight="600">Active:</Typography>
                  <Typography variant="h6" color="success.main">{counts.active}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ px: 2, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(244, 67, 54, 0.1)', borderColor: 'error.main' }}>
                  <Typography variant="subtitle2" color="error.main" fontWeight="600">Inactive:</Typography>
                  <Typography variant="h6" color="error.main">{counts.inactive}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ px: 2, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(33, 150, 243, 0.1)', borderColor: 'primary.main' }}>
                  <Typography variant="subtitle2" color="primary.main" fontWeight="600">Total:</Typography>
                  <Typography variant="h6" color="primary.main">{counts.total}</Typography>
                </Paper>
              </Box>
            </Box>
            <Box display="flex" gap={1} flexWrap="wrap">
              {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
                <Button variant="outlined" color="primary" disabled={selectionModel.length === 0} onClick={handleBulkStatusUpdate} startIcon={<IconAnalyze size={18} />}>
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
                <Button variant="contained" color="primary" onClick={handleAddPopUp} startIcon={<IconPlus size={20} />}>Create Provider</Button>
              )}
            </Box>
          </Box>

          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField fullWidth size="small" placeholder="Search name, phone, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </Grid>
            <Grid item xs={12} md={2}>
              <Select fullWidth size="small" displayEmpty value={selectedService} onChange={(e) => { setSelectedService(e.target.value); setSelectedCategory(''); setSelectedSubcategory(''); }}>
                <MenuItem value="">All Services</MenuItem>
                {services.map(s => <MenuItem key={s._id} value={s._id}>{s.name}</MenuItem>)}
              </Select>
            </Grid>
            <Grid item xs={12} md={2}>
              <Select fullWidth size="small" displayEmpty value={selectedCategory} onChange={(e) => { setSelectedCategory(e.target.value); setSelectedSubcategory(''); }}>
                <MenuItem value="">All Categories</MenuItem>
                {filteredCategories.map(c => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
              </Select>
            </Grid>
            <Grid item xs={12} md={2}>
              <Select fullWidth size="small" displayEmpty value={selectedSubcategory} onChange={(e) => setSelectedSubcategory(e.target.value)}>
                <MenuItem value="">All Subcategories</MenuItem>
                {filteredSubcategories.map(sc => <MenuItem key={sc._id} value={sc._id}>{sc.name}</MenuItem>)}
              </Select>
            </Grid>
            <Grid item xs={12} md={2}>
              <Select fullWidth size="small" displayEmpty value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
                <MenuItem value="">All Cities</MenuItem>
                {cities.map(c => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
              </Select>
            </Grid>
            <Grid item xs={12} md={1}>
              <IconButton onClick={clearFilters}>
                <IconX size={20} />
              </IconButton>
            </Grid>
          </Grid>
        </Box>
        <Divider />
        <CardContent>
          <Box sx={{ height: 600, width: '100%' }}>
            <DataGrid rows={rows} columns={columns} checkboxSelection loading={loading} onRowSelectionModelChange={setSelectionModel} rowSelectionModel={selectionModel} />
          </Box>
        </CardContent>
      </Paper>

      {/* Status Edit Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Provider Status</DialogTitle>
        <form onSubmit={handleEditSubmit}>
          <DialogContent>
            <CustomFormLabel>Status*</CustomFormLabel>
            <Select fullWidth value={formEdit.status} onChange={(e) => setFormEdit(p => ({ ...p, status: e.target.value }))} required>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="applied">Applied</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
              <MenuItem value="blocked">Blocked</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </Select>
            {formEdit.status === 'rejected' && (
              <Box mt={2}>
                <CustomFormLabel>Reason*</CustomFormLabel>
                <CustomTextField fullWidth multiline rows={3} value={formEdit.comment} onChange={(e) => setFormEdit(p => ({ ...p, comment: e.target.value }))} required />
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Bulk Status Update Modal */}
      <Dialog open={openBulkModal} onClose={() => setOpenBulkModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Bulk Status Update ({selectionModel.length})</DialogTitle>
        <form onSubmit={handleBulkSubmit}>
          <DialogContent>
            <CustomFormLabel>Status*</CustomFormLabel>
            <Select fullWidth value={bulkForm.status} onChange={(e) => setBulkForm(p => ({ ...p, status: e.target.value }))} required>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="blocked">Blocked</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </Select>
            {bulkForm.status === 'rejected' && (
              <Box mt={2}>
                <CustomFormLabel>Reason*</CustomFormLabel>
                <CustomTextField fullWidth multiline rows={3} value={bulkForm.comment} onChange={(e) => setBulkForm(p => ({ ...p, comment: e.target.value }))} required />
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={() => setOpenBulkModal(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update All</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Row Action Menu */}
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={handleMenuClose} onClick={handleMenuClose}>
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleUpdatePopUp(menuRow)}>
            <ListItemIcon><IconAnalyze size={16} /></ListItemIcon>
            <ListItemText>Analyze</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleEditPopUp(menuRow)}>
            <ListItemIcon><IconEdit size={16} /></ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleRatePopUp(menuRow)}>
            <ListItemIcon><IconTablePlus size={16} /></ListItemIcon>
            <ListItemText>Rate</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.Near_by_professionals || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleTeamPopUp(menuRow)}>
            <ListItemIcon><IconUsers size={16} /></ListItemIcon>
            <ListItemText>Team</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={() => handleViewPopUp(menuRow)}>
          <ListItemIcon><IconEye size={16} /></ListItemIcon>
          <ListItemText>View</ListItemText>
        </MenuItem>
        {(rolesAndPermission.all_providers_edit || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleMetricsPopUp(menuRow)}>
            <ListItemIcon><IconSettingsAutomation size={16} /></ListItemIcon>
            <ListItemText>Metrics</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.all_providers_delete || rolesAndPermission.accessAll) && (
          <MenuItem onClick={() => handleDelete(menuRow)} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'error.main' }}><IconTrash size={16} /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
        )}
      </Menu>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onClose={handleCloseDeleteDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent>
          <Typography mb={2}>Are you sure? This action cannot be undone.</Typography>
          <CustomTextField fullWidth label="Reason" value={deleteDialog.reason} onChange={(e) => setDeleteDialog(p => ({ ...p, reason: e.target.value }))} required />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={handleCloseDeleteDialog}>Cancel</Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={!deleteDialog.reason.trim()}>Delete</Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default ProfessionalProviders;
