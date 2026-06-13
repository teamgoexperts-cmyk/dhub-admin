import React, { useState, useEffect, useCallback } from 'react';
import { IconArrowBackUp, IconMinus, IconPlus, IconX, IconEdit, IconTrash, IconDotsVertical, IconDownload } from '@tabler/icons-react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import CustomCKEditor from '../../components/theme-elements/CustomCKEditor';
import ParentCard from '../../components/shared/ParentCard';
import { toast, ToastContainer } from 'react-toastify';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import 'react-toastify/dist/ReactToastify.css';
import { styled } from '@mui/material/styles';
import { URLS } from '../../Url';
import axios from 'axios';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';
import {
  Button,
  Select,
  MenuItem,
  Avatar,
  Box,
  Grid,
  CircularProgress,
  Typography,
  Paper,
  IconButton,
  Menu,
  Tooltip,
  Chip,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Authorized Services' }];

const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

const RowActions = ({ row, onEdit, onDelete }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <>
      <IconButton onClick={handleClick}>
        <IconDotsVertical size="20" />
      </IconButton>
      <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
        <MenuItem
          onClick={() => {
            onEdit(row);
            handleClose();
          }}
          sx={{ color: '#1976d2' }}
        >
          <IconEdit size="18" style={{ marginRight: '8px' }} />
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            onDelete(row._id);
            handleClose();
          }}
          sx={{ color: '#d32f2f' }}
        >
          <IconTrash size="18" style={{ marginRight: '8px' }} />
          Delete
        </MenuItem>
      </Menu>
    </>
  );
};

const toSlug = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const AuthorizedServiceForm = ({ initialData, onClose, onSubmit, brands, categories, cities }) => {
  const [form, setForm] = useState({
    brandId: initialData?.brandId?._id || initialData?.brandId || '',
    categoryId: initialData?.categoryId ? (Array.isArray(initialData.categoryId) ? initialData.categoryId.map(c => c._id || c) : [initialData.categoryId?._id || initialData.categoryId]) : [],
    name: initialData?.name || '',
    cityId: initialData?.cityId?.map(c => c._id || c) || [],
    slug: initialData?.slug || '',
    seoTitle: initialData?.seoTitle || '',
    seoDescription: initialData?.seoDescription || '',
    seoTags: initialData?.seoTags || '',
  });

  const [htmlDescription, setHtmlDescription] = useState(initialData?.description || initialData?.description_html || '');
  const [mainImage, setMainImage] = useState(null);
  const [mainImagePreview, setMainImagePreview] = useState(initialData?.mainImage ? URLS.FileBase + initialData.mainImage : null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState(initialData?.workingImages?.map(img => URLS.FileBase + img) || []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...form, [name]: value };
    
    if (name === 'name' || name === 'brandId') {
      const brandName = brands.find(b => b._id === (name === 'brandId' ? value : form.brandId))?.name || '';
      const serviceName = name === 'name' ? value : form.name;
      if (serviceName || brandName) {
        updated.slug = toSlug(`${serviceName}-${brandName}`);
      }
    }
    setForm(updated);
  };

  const handleMainImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMainImage(file);
      setMainImagePreview(URL.createObjectURL(file));
    }
  };

  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files);
    setGalleryFiles([...galleryFiles, ...files]);
    setGalleryPreviews([...galleryPreviews, ...files.map(f => URL.createObjectURL(f))]);
  };

  const removeGalleryImage = (index) => {
    setGalleryFiles(galleryFiles.filter((_, i) => i !== index));
    setGalleryPreviews(galleryPreviews.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.keys(form).forEach(key => {
      if (Array.isArray(form[key])) {
        formData.append(key, JSON.stringify(form[key]));
      } else {
        formData.append(key, form[key]);
      }
    });
    formData.append('description_html', htmlDescription);
    if (mainImage) formData.append('mainImage', mainImage);
    galleryFiles.forEach(file => formData.append('workingImages', file));
    
    onSubmit(formData, initialData?._id);
  };

  return (
    <Box sx={{ py: 2 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard title={initialData ? "Edit Authorized Service" : "Add Authorized Service"}>
          <Grid container spacing={2} p={2}>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel required>Brand</CustomFormLabel>
              <CustomSelect name="brandId" value={form.brandId} onChange={handleChange} fullWidth required displayEmpty>
                <MenuItem value="">Select Brand</MenuItem>
                {brands.map(b => <MenuItem key={b._id} value={b._id}>{b.name}</MenuItem>)}
              </CustomSelect>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel required>Category</CustomFormLabel>
              <CustomSelect
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                fullWidth
                multiple
                required
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map(id => {
                      const cat = categories.find(c => c._id === id);
                      return cat ? <Chip key={id} label={cat.name} size="small" /> : null;
                    })}
                  </Box>
                )}
              >
                {categories.map(c => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
              </CustomSelect>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel required>Service Name</CustomFormLabel>
              <CustomTextField name="name" value={form.name} onChange={handleChange} fullWidth required placeholder="Enter service name" />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel required>Cities</CustomFormLabel>
              <CustomSelect
                name="cityId"
                value={form.cityId}
                onChange={handleChange}
                fullWidth
                multiple
                required
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map(id => {
                      const city = cities.find(c => c._id === id);
                      return city ? <Chip key={id} label={city.name} size="small" /> : null;
                    })}
                  </Box>
                )}
              >
                {cities.map(c => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
              </CustomSelect>
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>Slug</CustomFormLabel>
              <CustomTextField name="slug" value={form.slug} onChange={handleChange} fullWidth required placeholder="auto-generated from name + brand" />
            </Grid>
            <Grid item xs={12}>
              <CustomFormLabel>Description</CustomFormLabel>
              <CKEditor
                editor={CustomCKEditor}
                data={htmlDescription}
                onChange={(_, editor) => setHtmlDescription(editor.getData())}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Main Image</CustomFormLabel>
              <CustomTextField type="file" onChange={handleMainImageChange} fullWidth inputProps={{ accept: 'image/*' }} />
              {mainImagePreview && <Avatar src={mainImagePreview} variant="rounded" sx={{ width: 100, height: 100, mt: 1 }} />}
            </Grid>
            <Grid item xs={12}>
              <CustomFormLabel>Gallery Images</CustomFormLabel>
              <Box display="flex" flexWrap="wrap" gap={1}>
                {galleryPreviews.map((url, i) => (
                  <Box key={i} position="relative">
                    <Avatar src={url} variant="rounded" sx={{ width: 80, height: 80 }} />
                    <IconButton size="small" onClick={() => removeGalleryImage(i)} sx={{ position: 'absolute', top: -5, right: -5, bgcolor: 'error.main', color: 'white' }}>
                      <IconX size={12} />
                    </IconButton>
                  </Box>
                ))}
                <Button component="label" variant="outlined" sx={{ width: 80, height: 80, borderStyle: 'dashed' }}>
                  <IconPlus />
                  <input type="file" hidden multiple onChange={handleGalleryChange} accept="image/*" />
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} sm={4}>
              <CustomFormLabel>Meta Title</CustomFormLabel>
              <CustomTextField name="seoTitle" value={form.seoTitle} onChange={handleChange} fullWidth placeholder="Enter meta title" />
            </Grid>
            <Grid item xs={12} sm={4}>
              <CustomFormLabel>Meta Description</CustomFormLabel>
              <CustomTextField name="seoDescription" value={form.seoDescription} onChange={handleChange} fullWidth placeholder="Enter meta description" multiline rows={2} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <CustomFormLabel>Meta Keywords</CustomFormLabel>
              <CustomTextField name="seoTags" value={form.seoTags} onChange={handleChange} fullWidth placeholder="keyword1, keyword2, keyword3" multiline rows={2} />
            </Grid>
          </Grid>
          <Box display="flex" justifyContent="flex-end" gap={1} p={2}>
            <Button color="error" variant="outlined" onClick={onClose}>Close</Button>
            <Button color="primary" variant="contained" type="submit">Submit</Button>
          </Box>
        </ParentCard>
      </form>
    </Box>
  );
};

const AuthorizedServices = () => {
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectionModel, setSelectionModel] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.post(URLS.GetAuthorizedServices, {}, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data.services || []);
    } catch (err) {
      toast.error('Failed to fetch services');
    } finally {
      setLoading(false);
    }
  };

  const fetchLookups = async () => {
    try {
      const [brandRes, catRes, cityRes] = await Promise.all([
        axios.post(URLS.GetBrands, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetDemandCategory, {}, { headers: { Authorization: `Bearer ${token}` } }),
        axios.post(URLS.GetCity, {}, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setBrands(brandRes.data.brands || []);
      setCategories(catRes.data.ondemandcategorys || []);
      setCities(cityRes.data.city || []);
    } catch (err) {
      toast.error('Failed to fetch lookup data');
    }
  };

  useEffect(() => {
    fetchData();
    fetchLookups();
  }, []);

  const handleSubmit = async (formData, id) => {
    try {
      const url = id ? `${URLS.EditAuthorizedService}${id}` : URLS.AddAuthorizedService;
      const method = id ? 'put' : 'post';
      const res = await axios[method](url, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setShowForm(false);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    try {
      const res = await axios.delete(`${URLS.DeleteAuthorizedService}${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const handleBulkDelete = async () => {
    if (selectionModel.length === 0) return toast.error('Please select services to delete');
    if (!window.confirm(`Delete ${selectionModel.length} selected authorized service(s)?`)) return;

    setBulkDeleting(true);
    try {
      const res = await axios.post(URLS.BulkDeleteAuthorizedServices, { ids: selectionModel }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setSelectionModel([]);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete selected services');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await axios.get(URLS.ExportAuthorizedServices, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `dhub-authorized-services-${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success('Excel download started');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export authorized services');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { field: 'sno', headerName: 'S.No', width: 70, renderCell: (params) => params.api.getRowIndexRelativeToVisibleRows(params.id) + 1 },
    {
      field: 'mainImage',
      headerName: 'Image',
      flex: 0.5,
      renderCell: (params) => (
        <ImageHoverPreview
          imagePath={params.value}
          alt={params.row?.name || 'Authorized service image'}
          row={params.row}
          fallback={params.row?.name?.charAt(0)}
          variant="rounded"
          avatarSx={{ width: 40, height: 40 }}
        />
      ),
    },
    { field: 'name', headerName: 'Service Name', flex: 1 },
    { field: 'brandName', headerName: 'Brand', flex: 1, renderCell: (params) => params.row?.brandName || 'N/A' },
    { field: 'categoryName', headerName: 'Category', flex: 1, renderCell: (params) => Array.isArray(params.row?.categoryName) ? params.row.categoryName.join(', ') : (params.row?.categoryName || 'N/A') },
    {
      field: 'actions',
      headerName: 'Actions',
      flex: 0.5,
      renderCell: (params) => (
        <RowActions
          row={params.row}
          onEdit={(row) => {
            setEditData(row);
            setShowForm(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDelete}
        />
      ),
    },
  ];

  return (
    <PageContainer title="Authorized Services">
      <Breadcrumb title="Authorized Services" items={BCrumb} />
      <ToastContainer />

      {showForm ? (
        <AuthorizedServiceForm
          initialData={editData}
          onClose={() => setShowForm(false)}
          onSubmit={handleSubmit}
          brands={brands}
          categories={categories}
          cities={cities}
        />
      ) : (
        <ParentCard
          title="Authorized Services List"
          codeModel={
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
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
              <Button variant="contained" color="primary" startIcon={<IconPlus size="18" />} onClick={() => { setEditData(null); setShowForm(true); }}>
                Add Service
              </Button>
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
      )}
    </PageContainer>
  );
};

export default AuthorizedServices;
