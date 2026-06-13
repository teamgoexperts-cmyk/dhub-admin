import React, { useState, useEffect } from 'react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import { IconPlus, IconEdit, IconTrash, IconDownload } from '@tabler/icons-react';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from '../../components/shared/ParentCard';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Button, styled, Box, Grid, Avatar, Typography, Divider, Paper, IconButton, Menu, MenuItem, Tooltip, Select, Chip, FormHelperText } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { URLS } from '../../Url';
import axios from 'axios';
import { IconDotsVertical } from '@tabler/icons-react';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import { excelButtonSx } from 'src/utils/excelButtonStyle';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';
import FaqFields from 'src/components/shared/FaqFields';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Brands' }];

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
      <IconButton
        aria-label="more"
        id="long-button"
        aria-controls={open ? 'long-menu' : undefined}
        aria-expanded={open ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <IconDotsVertical size="20" />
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
        <MenuItem
          onClick={() => {
            onEdit(row);
            handleClose();
          }}
          sx={{ color: '#1976d2' }}
        >
          <Box display="flex" alignItems="center">
            <IconEdit size="18" style={{ marginRight: '8px' }} />
            Edit
          </Box>
        </MenuItem>
        <MenuItem
          onClick={() => {
            onDelete(row._id);
            handleClose();
          }}
          sx={{ color: '#d32f2f' }}
        >
          <Box display="flex" alignItems="center">
            <IconTrash size="18" style={{ marginRight: '8px' }} />
            Delete
          </Box>
        </MenuItem>
      </Menu>
    </>
  );
};

const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

const MetaKeywordsField = ({ tags, inputValue, setTags, setInputValue }) => {
  const addTags = (value) => {
    const newTags = value
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');

    if (newTags.length > 0) {
      setTags([...tags, ...newTags]);
      setInputValue('');
    }
  };

  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  return (
    <Grid item xs={12} sm={12}>
      <CustomFormLabel htmlFor="metakeywords">Meta keywords</CustomFormLabel>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          alignItems: 'center',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          p: 1,
          '&:hover': {
            borderColor: 'text.primary',
          },
          '&:focus-within': {
            borderColor: 'primary.main',
            borderWidth: 2,
          },
        }}
      >
        {tags.map((tag, index) => (
          <Chip key={index} label={tag} onDelete={() => removeTag(index)} sx={{ mr: 0.5 }} />
        ))}
        <CustomTextField
          id="metakeywords"
          variant="standard"
          value={inputValue}
          onChange={(e) => {
            const value = e.target.value;
            if (value.includes(',')) {
              addTags(value);
            } else {
              setInputValue(value);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (inputValue.trim() !== '') {
                setTags([...tags, inputValue.trim()]);
                setInputValue('');
              }
            }
          }}
          onPaste={(e) => {
            const pastedText = e.clipboardData.getData('text');
            if (pastedText.includes(',')) {
              e.preventDefault();
              addTags(pastedText);
            }
          }}
          placeholder="Type keywords separated by commas or press Enter"
          InputProps={{
            disableUnderline: true,
            style: { minWidth: '150px' },
          }}
          sx={{ flexGrow: 1 }}
        />
      </Box>
      <FormHelperText>Type comma to separate or press Enter to add keywords</FormHelperText>
    </Grid>
  );
};

const AddBrandForm = ({ onClose, onSubmit }) => {
  const theme = useTheme();
  const [form, setForm] = useState({ name: '', slug: '', title: '', description: '', metaTitle: '', metaDescription: '' });
  const [faqs, setFaqs] = useState([]);
  const [tags, setTags] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name') {
      const generatedSlug = value.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
      setForm({ ...form, name: value, slug: generatedSlug });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('Brand name is required');
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('slug', form.slug);
    formData.append('title', form.title);
    formData.append('description', form.description);
    formData.append('metaTitle', form.metaTitle);
    formData.append('metaDescription', form.metaDescription);
    formData.append('metakeywords', tags.join(','));
    formData.append('faqs', JSON.stringify(faqs.filter((faq) => faq.question || faq.answer)));
    if (file) formData.append('image', file);
    onSubmit(formData);
  };

  return (
    <Box sx={{ py: 1 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard title="Create Brand">
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="name" required>Brand Name</CustomFormLabel>
              <CustomTextField
                id="name"
                name="name"
                fullWidth
                placeholder="Enter Brand Name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="slug" required>Slug</CustomFormLabel>
              <CustomTextField
                id="slug"
                name="slug"
                fullWidth
                placeholder="brand-slug"
                value={form.slug}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="title">Title</CustomFormLabel>
              <CustomTextField
                id="title"
                name="title"
                fullWidth
                placeholder="Enter Title"
                value={form.title}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="description">Description</CustomFormLabel>
              <CustomTextField
                id="description"
                name="description"
                fullWidth
                multiline
                rows={2}
                placeholder="Enter Description"
                value={form.description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaTitle">Meta Title</CustomFormLabel>
              <CustomTextField
                id="metaTitle"
                name="metaTitle"
                inputProps={{ maxLength: 90 }}
                fullWidth
                placeholder="Optimized title for search engines"
                value={form.metaTitle}
                onChange={handleChange}
              />
            </Grid>
            <MetaKeywordsField
              tags={tags}
              inputValue={inputValue}
              setTags={setTags}
              setInputValue={setInputValue}
            />
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaDescription">Meta Description</CustomFormLabel>
              <CustomTextField
                id="metaDescription"
                name="metaDescription"
                fullWidth
                multiline
                rows={4}
                placeholder="Meta description for search results"
                value={form.metaDescription}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="image">Brand Logo</CustomFormLabel>
              <CustomTextField
                id="image"
                type="file"
                fullWidth
                onChange={handleFileChange}
                inputProps={{ accept: 'image/*' }}
              />
              {preview && (
                <Box mt={1}>
                  <Avatar src={preview} sx={{ width: 60, height: 60 }} />
                </Box>
              )}
            </Grid>
            <FaqFields faqs={faqs} setFaqs={setFaqs} />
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

const EditBrandForm = ({ onClose, onSubmit, initialData }) => {
  const theme = useTheme();
  const [form, setForm] = useState({ 
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    title: initialData?.title || '',
    description: initialData?.description || '',
    metaTitle: initialData?.metaTitle || '',
    metaDescription: initialData?.metaDescription || '',
  });
  const [faqs, setFaqs] = useState(Array.isArray(initialData?.faqs) ? initialData.faqs : []);
  const [tags, setTags] = useState(
    initialData?.metakeywords ? initialData.metakeywords.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
  );
  const [inputValue, setInputValue] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initialData?.image ? URLS.FileBase + initialData.image : null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name') {
      const generatedSlug = value.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
      setForm({ ...form, name: value, slug: generatedSlug });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('Brand name is required');
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('slug', form.slug);
    formData.append('title', form.title);
    formData.append('description', form.description);
    formData.append('metaTitle', form.metaTitle);
    formData.append('metaDescription', form.metaDescription);
    formData.append('metakeywords', tags.join(','));
    formData.append('faqs', JSON.stringify(faqs.filter((faq) => faq.question || faq.answer)));
    if (file) formData.append('image', file);
    onSubmit(formData, initialData._id);
  };

  return (
    <Box sx={{ py: 1 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard title="Edit Brand">
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="name" required>Brand Name</CustomFormLabel>
              <CustomTextField
                id="name"
                name="name"
                fullWidth
                placeholder="Enter Brand Name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="slug" required>Slug</CustomFormLabel>
              <CustomTextField
                id="slug"
                name="slug"
                fullWidth
                placeholder="brand-slug"
                value={form.slug}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="title">Title</CustomFormLabel>
              <CustomTextField
                id="title"
                name="title"
                fullWidth
                placeholder="Enter Title"
                value={form.title}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="description">Description</CustomFormLabel>
              <CustomTextField
                id="description"
                name="description"
                fullWidth
                multiline
                rows={2}
                placeholder="Enter Description"
                value={form.description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaTitle">Meta Title</CustomFormLabel>
              <CustomTextField
                id="metaTitle"
                name="metaTitle"
                inputProps={{ maxLength: 90 }}
                fullWidth
                placeholder="Optimized title for search engines"
                value={form.metaTitle}
                onChange={handleChange}
              />
            </Grid>
            <MetaKeywordsField
              tags={tags}
              inputValue={inputValue}
              setTags={setTags}
              setInputValue={setInputValue}
            />
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaDescription">Meta Description</CustomFormLabel>
              <CustomTextField
                id="metaDescription"
                name="metaDescription"
                fullWidth
                multiline
                rows={4}
                placeholder="Meta description for search results"
                value={form.metaDescription}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel htmlFor="image">Brand Logo</CustomFormLabel>
              <CustomTextField
                id="image"
                type="file"
                fullWidth
                onChange={handleFileChange}
                inputProps={{ accept: 'image/*' }}
              />
              {preview && (
                <Box mt={1}>
                  <Avatar src={preview} sx={{ width: 60, height: 60 }} />
                </Box>
              )}
            </Grid>
            <FaqFields faqs={faqs} setFaqs={setFaqs} />
          </Grid>
          <Box display="flex" justifyContent="flex-end" gap={1} p={2}>
            <Button color="error" variant="outlined" onClick={onClose}>Close</Button>
            <Button color="primary" variant="contained" type="submit">Update</Button>
          </Box>
        </ParentCard>
      </form>
    </Box>
  );
};

const Brands = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editData, setEditData] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectionModel, setSelectionModel] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.post(URLS.GetBrands, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data.brands || []);
    } catch (err) {
      toast.error('Failed to fetch brands');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => { 
    fetchData(); 
  }, []);

  const handleAddSubmit = async (formData) => {
    try {
      const res = await axios.post(URLS.AddBrand, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setShowAddForm(false);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add brand');
    }
  };

  const handleEditSubmit = async (formData, id) => {
    try {
      const res = await axios.put(`${URLS.EditBrand}${id}`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setShowEditForm(false);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update brand');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this brand?')) return;
    try {
      const res = await axios.delete(`${URLS.DeleteBrand}${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to delete brand');
    }
  };

  const handleBulkDelete = async () => {
    if (selectionModel.length === 0) return toast.error('Please select brands to delete');
    if (!window.confirm(`Delete ${selectionModel.length} selected brand(s)?`)) return;

    setBulkDeleting(true);
    try {
      const res = await axios.post(URLS.BulkDeleteBrands, { ids: selectionModel }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setSelectionModel([]);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete selected brands');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await axios.get(URLS.ExportBrands, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      downloadExcelBlob(res.data, `dhub-brands-${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success('Excel download started');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export brands');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      field: 'image',
      headerName: 'Logo',
      flex: 0.5,
      renderCell: (params) => (
        <ImageHoverPreview
          imagePath={params.value}
          alt={params.row?.name || 'Brand logo'}
          row={params.row}
          fallback={params.row?.name?.charAt(0)}
          variant="rounded"
          avatarSx={{ width: 40, height: 40 }}
        />
      ),
    },
    { field: 'name', headerName: 'Brand Name', flex: 1 },
    { field: 'slug', headerName: 'Slug', flex: 1 },
    {
      field: 'actions',
      headerName: 'Actions',
      flex: 0.5,
      sortable: false,
      renderCell: (params) => (
        <RowActions
          row={params.row}
          onEdit={(row) => {
            setEditData(row);
            setShowEditForm(true);
            setShowAddForm(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDelete}
        />
      ),
    },
  ];

  return (
    <PageContainer title="Brands" description="Manage D-Hub Brands">
      <Breadcrumb title="Brands" items={BCrumb} />
      <ToastContainer />
      
      {showAddForm && <AddBrandForm onClose={() => setShowAddForm(false)} onSubmit={handleAddSubmit} />}
      {showEditForm && <EditBrandForm initialData={editData} onClose={() => setShowEditForm(false)} onSubmit={handleEditSubmit} />}

      {!showAddForm && !showEditForm && (
        <ParentCard
          title="Brands List"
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
              <Button
                variant="contained"
                color="primary"
                startIcon={<IconPlus size="18" />}
                onClick={() => {
                  setShowAddForm(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Add Brand
              </Button>
            </Box>
          }
        >
          <Box sx={{ height: 500, width: '100%', mt: 2 }}>
            <DataGrid
              rows={data}
              columns={columns}
              getRowId={(row) => row._id}
              pageSize={10}
              rowsPerPageOptions={[10]}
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

export default Brands;
