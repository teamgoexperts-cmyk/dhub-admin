import React, { useState, useEffect, useMemo } from 'react';
import {
  TextField,
  Paper,
  Box,
  Typography,
  Divider,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Button,
  CircularProgress,
  Toolbar,
  Stack,
} from '@mui/material';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconEye,
  IconTablePlus,
  IconStar,
  IconDotsVertical,
  IconDownload,
} from '@tabler/icons-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate } from 'react-router';
import { URLS } from '../../Url';
import axios from 'axios';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import SharedImageHoverPreview from 'src/components/shared/ImageHoverPreview';

// Breadcrumb configuration
const BCrumb = [{ to: '/', title: 'Home' }, { title: 'On Demand Service' }];

// Action Menu Component
const RowActions = ({
  row,
  rolesAndPermission,
  handleEditPopUp,
  handleRatePopUp,
  handleServiceReviews,
  handleViewPopUp,
  handleDelete,
  loading,
}) => {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <>
      <IconButton
        aria-label="more"
        id="long-button"
        aria-controls={open ? 'long-menu' : undefined}
        aria-expanded={open ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <IconDotsVertical size={18} />
      </IconButton>
      <Menu
        id="long-menu"
        MenuListProps={{
          'aria-labelledby': 'long-button',
        }}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
      >
        {(rolesAndPermission.on_demand_service_edit || rolesAndPermission.accessAll) && (
          <MenuItem
            onClick={() => {
              handleClose();
              handleEditPopUp(row);
            }}
            sx={{ color: '#1976d2' }}
          >
            <ListItemIcon>
              <IconEdit size={18} style={{ color: '#1976d2' }} />
            </ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MenuItem>
        )}
        {(rolesAndPermission.on_demand_service_edit || rolesAndPermission.accessAll) && (
          <MenuItem
            onClick={() => {
              handleClose();
              handleRatePopUp(row);
            }}
            sx={{ color: '#2e7d32' }}
          >
            <ListItemIcon>
              <IconTablePlus size={18} style={{ color: '#2e7d32' }} />
            </ListItemIcon>
            <ListItemText>Rate</ListItemText>
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            handleClose();
            handleServiceReviews(row);
          }}
          sx={{ color: '#ffa000' }}
        >
          <ListItemIcon>
            <IconStar size={18} style={{ color: '#ffa000' }} />
          </ListItemIcon>
          <ListItemText>Reviews</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            handleViewPopUp(row);
          }}
          sx={{ color: '#7b1fa2' }}
        >
          <ListItemIcon>
            <IconEye size={18} style={{ color: '#7b1fa2' }} />
          </ListItemIcon>
          <ListItemText>View</ListItemText>
        </MenuItem>
        {(rolesAndPermission.on_demand_service_delete || rolesAndPermission.accessAll) && (
          <MenuItem
            onClick={() => {
              handleClose();
              handleDelete(row);
            }}
            sx={{ color: '#d32f2f' }}
          >
            <ListItemIcon>
              <IconTrash size={18} style={{ color: '#d32f2f' }} />
            </ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

// Main On Demand Service
const OnDemandService = () => {
  const theme = useTheme();

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData.rolesAndPermission[0];

  const navigate = useNavigate();

  const [data, setData] = useState([]);

  // Persist search filter in sessionStorage so it survives navigation to Edit/View and back
  const [search, setSearch] = useState(() => sessionStorage.getItem('onDemandServices_search') || '');
  const [filteredData, setFilteredData] = useState([]);
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const [openBulkDeleteModal, setOpenBulkDeleteModal] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewModalTitle, setReviewModalTitle] = useState('');
  const [serviceReviews, setServiceReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewSummary, setReviewSummary] = useState({ totalReviews: 0, averageRating: 0 });

  // Persist DataGrid column filter model in sessionStorage
  const [filterModel, setFilterModel] = useState(() => {
    try {
      const saved = sessionStorage.getItem('onDemandServices_filterModel');
      return saved ? JSON.parse(saved) : { items: [] };
    } catch {
      return { items: [] };
    }
  });

  const handleFilterModelChange = (model) => {
    setFilterModel(model);
    sessionStorage.setItem('onDemandServices_filterModel', JSON.stringify(model));
  };

  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const canDeleteServices =
    rolesAndPermission.on_demand_service_delete === true || rolesAndPermission.accessAll === true;

  const handleAddPopUp = () => {
    navigate('/ondemandservice/addondemandservice');
  };

  const handleEditPopUp = (data) => {
    localStorage.setItem('DemandServicesId', data._id);
    navigate('/ondemandservice/editondemandservice');
  };

  const handleRatePopUp = (data) => {
    localStorage.setItem('DemandServicesId', data._id);
    navigate('/ondemandservice/ondemandservicerates');
  };

  const handleViewPopUp = (data) => {
    localStorage.setItem('DemandServicesId', data._id);
    navigate('/ondemandservice/viewondemandservice');
  };

  const handleServiceReviews = async (row) => {
    if (!token) return;
    setReviewModalTitle(row?.name || 'Service');
    setReviewModalOpen(true);
    setReviewsLoading(true);
    try {
      const res = await axios.get(URLS.GetServiceReviews, {
        params: { serviceId: row?._id, channel: 'verified-partner' },
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = res?.data?.data || {};
      setServiceReviews(Array.isArray(payload.reviews) ? payload.reviews : []);
      setReviewSummary(payload.summary || { totalReviews: 0, averageRating: 0 });
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to fetch service reviews');
      setServiceReviews([]);
      setReviewSummary({ totalReviews: 0, averageRating: 0 });
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleDelete = async (data) => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }

    if (window.confirm('Do you really want to delete this On Demand Sevice?')) {
      setLoading(true);
      try {
        const res = await axios.delete(`${URLS.DeletOnDemandSevice}/${data._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 200) {
          toast.success(res.data.message);
          getData();
        }
      } catch (error) {
        const message = error.response?.data?.message || 'An error occurred';
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkDeleteClick = () => {
    if (selectedRowIds.length === 0) {
      toast.warning('Please select at least one service');
      return;
    }

    setOpenBulkDeleteModal(true);
  };

  const handleBulkDeleteModalClose = () => {
    setOpenBulkDeleteModal(false);
  };

  const handleRowSelectionChange = (newSelection) => {
    setSelectedRowIds(newSelection);
  };

  const handleExportExcel = async () => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }

    setExporting(true);
    try {
      const res = await axios.get(URLS.ExportOnDemandSevice, {
        headers: { Authorization: `Bearer ${token}` },
        params: { searchQuery: search },
        responseType: 'blob',
      });

      const blob = new Blob([res.data], { type: 'application/vnd.ms-excel' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `on-demand-services-${new Date().toISOString().slice(0, 10)}.xls`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to export services');
    } finally {
      setExporting(false);
    }
  };

  const handleBulkDeleteSubmit = async () => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }

    if (selectedRowIds.length === 0) {
      toast.error('No services selected for deletion');
      setOpenBulkDeleteModal(false);
      return;
    }

    setBulkDeleteLoading(true);

    try {
      const deletePromises = selectedRowIds.map((serviceId) =>
        axios.delete(`${URLS.DeletOnDemandSevice}/${serviceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );

      const responses = await Promise.allSettled(deletePromises);
      const successCount = responses.filter(
        (res) => res.status === 'fulfilled' && res.value?.status === 200,
      ).length;
      const failureCount = selectedRowIds.length - successCount;

      if (successCount > 0) {
        toast.success(`${successCount} service(s) deleted successfully`);
      }
      if (failureCount > 0) {
        toast.error(`${failureCount} service(s) failed to delete`);
      }

      setOpenBulkDeleteModal(false);
      setSelectedRowIds([]);
      getData();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete selected services';
      toast.error(message);
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const getData = async () => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        URLS.GetOnDemandSevice,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setData(res.data.ondemandservices || []);
    } catch (error) {
      toast.error('Failed to fetch On Demand services.');
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  useEffect(() => {
    if (search === '') {
      setFilteredData(data);
    } else {
      const filtered = data.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase()),
      );
      setFilteredData(filtered);
    }
  }, [data, search]);

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearch(value);
    sessionStorage.setItem('onDemandServices_search', value);
  };

  const columns = useMemo(
    () => [
      {
        field: 'sno',
        headerName: 'S. No',
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const sortedRows = params.api.getSortedRowIds();
          return sortedRows.indexOf(params.id) + 1;
        },
      },
      {
        field: 'sectionInfo',
        headerName: 'Name',
        flex: 2,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" gap={1}>
            <SharedImageHoverPreview
              imagePath={params.row.mainImage}
              alt={params.row.name}
              row={params.row}
              fallback={params.row.name?.charAt(0)?.toUpperCase()}
            />
            <Typography variant="body2">{params.row.name}</Typography>
          </Box>
        ),
      },
      {
        field: 'categoryName',
        headerName: 'Category',
        flex: 2,
      },
      // {
      //   field: 'subcategoryName',
      //   headerName: 'Sub Category',
      //   flex: 1,
      // },
      // {
      //   field: 'childcategoryName',
      //   headerName: 'Child Category',
      //   flex: 1,
      // },
      {
        field: 'action',
        headerName: 'Action',
        flex: 0.5,
        sortable: false,
        filterable: false,
        renderCell: (params) => (
          <RowActions
            row={params.row}
            rolesAndPermission={rolesAndPermission}
            handleEditPopUp={handleEditPopUp}
            handleRatePopUp={handleRatePopUp}
            handleServiceReviews={handleServiceReviews}
            handleViewPopUp={handleViewPopUp}
            handleDelete={handleDelete}
            loading={loading}
          />
        ),
      },
,
    ],
    [loading],
  );

  const rows = useMemo(() => filteredData || [], [filteredData]);

  return (
    <PageContainer
      title="Store Page"
      description="Manage On Demand Service for your e-commerce platform"
    >
      <Breadcrumb title="On Demand Service" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />

      <Paper
        variant="outlined"
        sx={{
          mt: 3,
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: '8px',
          boxShadow: theme.shadows[2],
        }}
      >
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          p={2}
          flexWrap="wrap"
          gap={2}
        >
          <Typography variant="h6">On Demand Service List</Typography>
          <Box display="flex" gap={2} alignItems="center">
            <TextField
              size="small"
              placeholder="Search by name"
              value={search}
              onChange={handleSearch}
              sx={{ minWidth: { xs: 150, sm: 200 }, bgcolor: 'background.paper' }}
              aria-label="Search On Demand Service"
            />{' '}
            <Button
              variant="contained"
              startIcon={<IconDownload size={18} />}
              onClick={handleExportExcel}
              disabled={exporting || loading}
              sx={{ ...excelButtonSx, whiteSpace: 'nowrap' }}
            >
              {exporting ? 'Exporting...' : 'Export Excel'}
            </Button>
            {rolesAndPermission.on_demand_service_add === true ||
            rolesAndPermission.accessAll === true ? (
              <>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleAddPopUp}
                  disabled={loading}
                  startIcon={<IconPlus size={20} />}
                  aria-label="Create New On Demand Service"
                >
                  Create On Demand Service
                </Button>{' '}
              </>
            ) : (
              <></>
            )}
          </Box>
        </Box>

        {selectedRowIds.length > 0 && (
          <Box sx={{ px: 2, pb: 2 }}>
            <Toolbar
              sx={{
                bgcolor: theme.palette.primary.light,
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2,
                px: 2,
                flexWrap: 'wrap',
              }}
            >
              <Typography variant="subtitle1" fontWeight="bold">
                {selectedRowIds.length} service(s) selected
              </Typography>
              <Stack direction="row" spacing={1}>
                {canDeleteServices && (
                  <Button
                    size="small"
                    variant="contained"
                    color="error"
                    startIcon={<IconTrash size={18} />}
                    onClick={handleBulkDeleteClick}
                    disabled={bulkDeleteLoading}
                  >
                    Delete Selected
                  </Button>
                )}
              </Stack>
            </Toolbar>
          </Box>
        )}

        <Divider />
        <CardContent>
          <Box sx={{ height: 'auto', width: '100%' }}>
            <DataGrid
              rows={rows}
              columns={columns}
              loading={loading}
              pageSize={5}
              rowHeight={38}
              rowsPerPageOptions={[5, 10, 20]}
              checkboxSelection={canDeleteServices}
              rowSelectionModel={selectedRowIds}
              onRowSelectionModelChange={handleRowSelectionChange}
              disableRowSelectionOnClick
              getRowId={(row) => row._id}
              filterModel={filterModel}
              onFilterModelChange={handleFilterModelChange}
            />
          </Box>
        </CardContent>
      </Paper>

      <Dialog
        open={openBulkDeleteModal}
        onClose={handleBulkDeleteModalClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <IconTrash color={theme.palette.error.main} />
            Delete Selected Services
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mt: 2 }}>
            Are you sure you want to delete <strong>{selectedRowIds.length} service(s)</strong>?
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            This action will delete all selected on demand services.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={handleBulkDeleteModalClose}
            variant="outlined"
            disabled={bulkDeleteLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleBulkDeleteSubmit}
            variant="contained"
            color="error"
            disabled={bulkDeleteLoading}
            startIcon={
              bulkDeleteLoading ? <CircularProgress size={16} /> : <IconTrash size={16} />
            }
          >
            {bulkDeleteLoading ? 'Deleting...' : `Delete ${selectedRowIds.length} Service(s)`}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>{`Verified Partner Reviews - ${reviewModalTitle}`}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Total Reviews: <strong>{reviewSummary.totalReviews || 0}</strong> | Average Rating:{' '}
            <strong>{Number(reviewSummary.averageRating || 0).toFixed(2)}</strong>
          </Typography>
          {reviewsLoading ? (
            <Typography variant="body2">Loading reviews...</Typography>
          ) : serviceReviews.length === 0 ? (
            <Typography variant="body2">No reviews found for this service.</Typography>
          ) : (
            <Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
              {serviceReviews.map((item) => (
                <Paper key={item._id} variant="outlined" sx={{ p: 1.5, mb: 1 }}>
                  <Typography variant="subtitle2">{item.customerName || 'Customer'}</Typography>
                  <Typography variant="caption">Rating: {Number(item.rating || 0).toFixed(1)} / 5</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {item.description || 'No comment'}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default OnDemandService;
