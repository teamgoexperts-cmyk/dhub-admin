import React, { useState, useEffect, useMemo } from 'react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import CustomCheckbox from '../../components/forms/theme-elements/CustomCheckbox';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import { IconPlus, IconEdit, IconTrash, IconDownload, IconStar, IconStarFilled } from '@tabler/icons-react';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from '../../components/shared/ParentCard';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';
import FaqFields from 'src/components/shared/FaqFields';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Button, CircularProgress, styled } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { URLS } from '../../Url';
import axios from 'axios';
import {
  FormControlLabel,
  Select,
  MenuItem,
  TextField,
  Avatar,
  Paper,
  Box,
  Typography,
  Grid,
  Divider,
  CardContent,
  Chip,
  FormHelperText,
  IconButton,
} from '@mui/material';

// Breadcrumb configuration
const BCrumb = [{ to: '/', title: 'Home' }, { title: 'On Demand Sub Category' }];

// Styled Select component
const CustomSelect = styled(Select)({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
  },
});

// Add Category Form Component
const AddCategoryForm = ({ onClose, onSubmit, categoryTypes, Zone }) => {
  const theme = useTheme();
  const [form, setForm] = useState({
    name: '',
    slug: '',
    title: '',
    description: '',
    categoryId: '',
    metaTitle: '',
    metaDescription: '',
    zoneId: [],
  });

  const [state, setState] = useState({
    isPublish: false,
  });
  const [faqs, setFaqs] = useState([]);

  const [tags, setTags] = useState([]);
  const [inputValue, setInputValue] = useState('');

  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleZoneChange = (e) => {
    setForm((prev) => ({ ...prev, zoneId: e.target.value }));
  };

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [subcategoryIcon, setSubcategoryIcon] = useState(null);
  const [iconPreview, setIconPreview] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleChangeCheckBox = (event) => {
    setState({ ...state, [event.target.name]: event.target.checked });
  };

  const changeHandler = (e) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();

      if (ext === 'zip') {
        setFile(selectedFile);
        setPreview(null);
        return;
      }

      if (selectedFile.type.startsWith('image/')) {
        setFile(selectedFile);
        setPreview(URL.createObjectURL(selectedFile));
      } else {
        e.target.value = null;
        toast.error('Please upload a valid image file or ZIP.');
      }
    }
  };

  const handleSubcategoryIconChange = (e) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();

      if (ext === 'zip') {
        setSubcategoryIcon(selectedFile);
        setIconPreview(null);
        return;
      }

      if (selectedFile.type.startsWith('image/')) {
        setSubcategoryIcon(selectedFile);
        setIconPreview(URL.createObjectURL(selectedFile));
      } else {
        e.target.value = null;
        toast.error('Please upload a valid image file or ZIP.');
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name) {
      toast.error('Category name is required.');
      return;
    }
    if (!file) {
      toast.error('Image is required for new categories.');
      return;
    }
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('slug', form.slug);
    formData.append('title', form.title);
    formData.append('description', form.description);
    formData.append('categoryId', form.categoryId);
    formData.append('isPublish', state.isPublish);
    formData.append('metaTitle', form.metaTitle);
    formData.append('metaDescription', form.metaDescription);
    formData.append('zoneId', JSON.stringify(form.zoneId));
    formData.append('metakeywords', tags.join(','));
    formData.append('faqs', JSON.stringify(faqs.filter((faq) => faq.question || faq.answer)));
    formData.append('image', file);
    if (subcategoryIcon) {
      formData.append('subcategoryIcon', subcategoryIcon);
    }

    onSubmit(formData);
  };

  return (
    <Box sx={{ py: 1 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard
          title="Create Sub Category"
          sx={{ boxShadow: theme.shadows[4], borderRadius: '8px' }}
        >
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="name" required>
                Sub Category Name
              </CustomFormLabel>
              <CustomTextField
                id="name"
                variant="outlined"
                fullWidth
                placeholder="Enter Sub Category Name"
                name="name"
                value={form.name}
                required
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="slug">Slug</CustomFormLabel>
              <CustomTextField
                id="slug"
                variant="outlined"
                fullWidth
                placeholder="Enter Slug"
                name="slug"
                value={form.slug}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="title">Title</CustomFormLabel>
              <CustomTextField
                id="title"
                fullWidth
                placeholder="Enter Title"
                name="title"
                value={form.title}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="description">Description</CustomFormLabel>
              <CustomTextField
                id="description"
                fullWidth
                multiline
                rows={2}
                placeholder="Enter Description"
                name="description"
                value={form.description}
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="categoryId" required>
                On Demand Category Name
              </CustomFormLabel>
              <CustomSelect
                id="categoryId"
                value={form.categoryId}
                name="categoryId"
                required
                onChange={handleChange}
                fullWidth
                variant="outlined"
              >
                {categoryTypes.map((option) => (
                  <MenuItem key={option._id} value={option._id}>
                    {option.name}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="image" required>
                Sub Category Banner Image
              </CustomFormLabel>
              <CustomTextField
                id="image"
                type="file"
                variant="outlined"
                fullWidth
                onChange={changeHandler}
                inputProps={{ accept: 'image/*' }}
              />
              {preview && (
                <Box mt={1}>
                  <Avatar src={preview} sx={{ width: 60, height: 60, mt: 1 }} />
                </Box>
              )}
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="subcategoryIcon">Subcategory Icon</CustomFormLabel>
              <CustomTextField
                id="subcategoryIcon"
                type="file"
                fullWidth
                onChange={handleSubcategoryIconChange}
                inputProps={{ accept: 'image/*' }}
              />
              {iconPreview && (
                <Box mt={1}>
                  <Avatar src={iconPreview} sx={{ width: 60, height: 60, mt: 1 }} />
                </Box>
              )}
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={state.isPublish}
                    onChange={handleChangeCheckBox}
                    name="isPublish"
                    color="primary"
                  />
                }
                label="isPublish"
              />
            </Grid>
            <FaqFields faqs={faqs} setFaqs={setFaqs} />
          </Grid>
        </ParentCard>

        <ParentCard title="Meta Settings" sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaTitle" required>Meta Title</CustomFormLabel>
              <CustomTextField
                id="metaTitle"
                name="metaTitle"
                inputProps={{ maxLength: 90 }}
                value={form.metaTitle}
                onChange={handleChange}
                fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metakeywords" required>Meta keywords</CustomFormLabel>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1 }}>
                {tags.map((tag, index) => (
                  <Chip key={index} label={tag} onDelete={() => removeTag(index)} sx={{ mr: 0.5 }} />
                ))}
                <CustomTextField
                  variant="standard"
                  value={inputValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.includes(',')) {
                      const newTags = value.split(',').map(tag => tag.trim()).filter(tag => tag !== '');
                      if (newTags.length > 0) {
                        setTags([...tags, ...newTags]);
                        setInputValue('');
                      }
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
                  placeholder="Type keywords separated by commas"
                  InputProps={{ disableUnderline: true, style: { minWidth: '150px' } }}
                  sx={{ flexGrow: 1 }}
                />
              </Box>
            </Grid>

            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaDescription">Meta Description</CustomFormLabel>
              <CustomTextField
                id="metaDescription"
                name="metaDescription"
                value={form.metaDescription}
                onChange={handleChange}
                multiline
                rows={4}
                fullWidth
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />
          <Box display="flex" justifyContent="flex-end" gap={1}>
            <Button color="error" variant="outlined" onClick={onClose}>Close</Button>
            <Button color="primary" variant="contained" type="submit">Submit</Button>
          </Box>
        </ParentCard>
      </form>
    </Box>
  );
};

// Edit Category Form Component
const EditCategoryForm = ({ onClose, onSubmit, initialData, categoryTypes, Zone }) => {
  const theme = useTheme();
  const [form, setForm] = useState({
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    title: initialData?.title || '',
    description: initialData?.description || '',
    categoryId: initialData?.categoryId || '',
    metaTitle: initialData?.metaTitle || '',
    metaDescription: initialData?.metaDescription || '',
    zoneId: initialData?.zoneId || [],
  });

  const [state, setState] = useState({
    isPublish: initialData?.isPublish || false,
  });
  const [faqs, setFaqs] = useState(Array.isArray(initialData?.faqs) ? initialData.faqs : []);

  const [iconPreview, setIconPreview] = useState(initialData?.subcategoryIcon ? URLS.FileBase + initialData.subcategoryIcon : null);
  const [subcategoryIcon, setSubcategoryIcon] = useState(null);
  const [tags, setTags] = useState(initialData?.metakeywords ? initialData.metakeywords.split(',') : []);
  const [inputValue, setInputValue] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initialData?.image ? URLS.FileBase + initialData.image : null);

  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubcategoryIconChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'zip') {
        setSubcategoryIcon(file);
        setIconPreview(null);
        return;
      }
      if (file.type.startsWith('image/')) {
        setSubcategoryIcon(file);
        setIconPreview(URL.createObjectURL(file));
      } else {
        toast.error("Please upload a valid image file or ZIP archive.");
      }
    }
  };

  const handleChangeCheckBox = (event) => {
    setState({ ...state, [event.target.name]: event.target.checked });
  };

  const changeHandler = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();
      if (ext === 'zip') {
        setFile(selectedFile);
        setPreview(null);
        return;
      }
      if (selectedFile.type.startsWith('image/')) {
        setFile(selectedFile);
        setPreview(URL.createObjectURL(selectedFile));
      } else {
        toast.error('Please upload a valid image file or ZIP archive.');
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name) {
      toast.error("Category name is required.");
      return;
    }
    const formData = new FormData();
    formData.append("name", form.name);
    formData.append("slug", form.slug);
    formData.append("title", form.title);
    formData.append("description", form.description);
    formData.append("zoneId", JSON.stringify(form.zoneId));
    formData.append("categoryId", form.categoryId);
    formData.append("isPublish", state.isPublish);
    formData.append("metaTitle", form.metaTitle);
    formData.append("metaDescription", form.metaDescription);
    formData.append("metakeywords", tags.join(","));
    formData.append("faqs", JSON.stringify(faqs.filter((faq) => faq.question || faq.answer)));

    if (file) {
      formData.append("image", file);
    } else if (initialData?.image) {
      formData.append("existingImage", initialData.image);
    }

    if (subcategoryIcon) {
      formData.append("subcategoryIcon", subcategoryIcon);
    } else if (initialData?.subcategoryIcon) {
      formData.append("existingSubcategoryIcon", initialData.subcategoryIcon);
    }

    onSubmit(formData, initialData._id);
  };

  return (
    <Box sx={{ py: 2 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard title="Edit Sub Category" sx={{ boxShadow: theme.shadows[4], borderRadius: '8px' }}>
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="name" required>Sub Category Name</CustomFormLabel>
              <CustomTextField id="name" fullWidth name="name" value={form.name} required onChange={handleChange} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="slug">Slug</CustomFormLabel>
              <CustomTextField id="slug" fullWidth name="slug" value={form.slug} onChange={handleChange} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="title">Title</CustomFormLabel>
              <CustomTextField
                id="title"
                fullWidth
                name="title"
                value={form.title}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="description">Description</CustomFormLabel>
              <CustomTextField
                id="description"
                fullWidth
                multiline
                rows={2}
                name="description"
                value={form.description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="categoryId" required>Category</CustomFormLabel>
              <CustomSelect id="categoryId" value={form.categoryId} name="categoryId" required onChange={handleChange} fullWidth>
                {categoryTypes.map((option) => (
                  <MenuItem key={option._id} value={option._id}>{option.name}</MenuItem>
                ))}
              </CustomSelect>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="image">Banner Image</CustomFormLabel>
              <CustomTextField id="image" type="file" fullWidth onChange={changeHandler} inputProps={{ accept: "image/*" }} />
              {preview && <Avatar src={preview} sx={{ width: 60, height: 60, mt: 1 }} />}
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="subcategoryIcon">Icon</CustomFormLabel>
              <CustomTextField id="subcategoryIcon" type="file" fullWidth onChange={handleSubcategoryIconChange} inputProps={{ accept: "image/*" }} />
              {iconPreview && <Avatar src={iconPreview} sx={{ width: 60, height: 60, mt: 1 }} />}
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControlLabel control={<CustomCheckbox checked={state.isPublish} onChange={handleChangeCheckBox} name="isPublish" color="primary" />} label="isPublish" />
            </Grid>
            <FaqFields faqs={faqs} setFaqs={setFaqs} />
          </Grid>
        </ParentCard>
        <ParentCard title="Meta Settings" sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}><CustomFormLabel required>Meta Title</CustomFormLabel><CustomTextField name="metaTitle" value={form.metaTitle} onChange={handleChange} fullWidth /></Grid>
            <Grid item xs={12}><CustomFormLabel required>Meta Keywords</CustomFormLabel>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1 }}>
                {tags.map((tag, index) => (<Chip key={index} label={tag} onDelete={() => removeTag(index)} />))}
                <CustomTextField variant="standard" value={inputValue} onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes(',')) {
                    const newTags = val.split(',').map(t => t.trim()).filter(t => t !== '');
                    if (newTags.length > 0) { setTags([...tags, ...newTags]); setInputValue(''); }
                  } else { setInputValue(val); }
                }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (inputValue.trim() !== '') { setTags([...tags, inputValue.trim()]); setInputValue(''); } } }} sx={{ flexGrow: 1 }} />
              </Box>
            </Grid>
            <Grid item xs={12}><CustomFormLabel>Meta Description</CustomFormLabel><CustomTextField name="metaDescription" value={form.metaDescription} onChange={handleChange} multiline rows={4} fullWidth /></Grid>
          </Grid>
          <Divider sx={{ my: 2 }} /><Box display="flex" justifyContent="flex-end" gap={1}><Button color="error" variant="outlined" onClick={onClose}>Close</Button><Button color="primary" variant="contained" type="submit">Submit</Button></Box>
        </ParentCard>
      </form>
    </Box>
  );
};

// Main DemandCategory Component
const DemandCategory = () => {
  const theme = useTheme();
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [tableLoading, setTableLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedSubCategoryIds, setSelectedSubCategoryIds] = useState([]);
  const [editData, setEditData] = useState(null);
  const [filteredData, setFilteredData] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [categoryTypes, setcategoryTypes] = useState([]);
  const [showEditForm, setShowEditForm] = useState(false);
  const [Zone, SetZone] = useState([]);

  const user = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = user?.rolesAndPermission?.[0] || {};
  const token = user?.token || '';

  const getZone = () => {
    setTableLoading(true);
    axios.post(URLS.GetZones, {}, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => SetZone(res.data.zones || []))
      .catch(() => toast.error('Failed to fetch Zones'))
      .finally(() => setTableLoading(false));
  };

  useEffect(() => { if (token) getZone(); }, [token]);

  const handleAddPopUp = () => { setShowAddForm(true); setShowEditForm(false); setEditData(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleEditPopUp = (data) => { setShowEditForm(true); setShowAddForm(false); setEditData(data); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleCloseForm = () => { setShowAddForm(false); setShowEditForm(false); setEditData(null); };

  const handleSubmit = async (formData, id) => {
    if (!token) return toast.error('Token missing');
    setActionLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      let res = id ? await axios.put(`${URLS.EditOnDemandSubCategory}/${id}`, formData, config) : await axios.post(URLS.AddOnDemandSubCategory, formData, config);
      if (res.status === 200) { toast.success(res.data.message); handleCloseForm(); getData(); }
    } catch (error) { toast.error(error.response?.data?.message || 'Error'); }
    finally { setActionLoading(false); }
  };

  const handleToggleTrending = async (row) => {
    if (!token) return toast.error('Token missing');
    setActionLoading(true);
    try {
      const res = await axios.put(`${URLS.ToggleTrendingSubCategory}${row._id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 200) { toast.success(res.data.message); getData(); }
    } catch (error) { toast.error('Failed to toggle trending'); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async (data) => {
    if (!token) return;
    if (window.confirm('Delete this?')) {
      setActionLoading(true);
      try {
        const res = await axios.delete(`${URLS.DeletOnDemandSubCategory}/${data._id}`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 200) { toast.success(res.data.message); getData(); }
      } catch (error) { toast.error('Error'); }
      finally { setActionLoading(false); }
    }
  };

  const getData = async () => {
    if (!token) return;
    setTableLoading(true);
    try {
      const res = await axios.post(URLS.GetOnDemandSubCategory, {}, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data.ondemandsubcategorys || []);
    } catch (error) { toast.error('Failed to fetch'); }
    finally { setTableLoading(false); }
  };

  const getCategoryData = async () => {
    if (!token) return;
    try {
      const res = await axios.post(URLS.GetDemandCategory, {}, { headers: { Authorization: `Bearer ${token}` } });
      setcategoryTypes(res.data.ondemandcategorys || []);
    } catch (error) { toast.error('Error fetching categories'); }
  };

  useEffect(() => { if (token) { getCategoryData(); getData(); } }, [token]);

  useEffect(() => {
    const filtered = data.filter(item => item.name.toLowerCase().includes(search.toLowerCase()));
    setFilteredData(filtered);
  }, [data, search]);

  const columns = useMemo(() => [
    { field: 'sno', headerName: 'S. No', width: 70, renderCell: (params) => params.api.getSortedRowIds().indexOf(params.id) + 1 },
    {
      field: 'name', headerName: 'SubCategory', flex: 3, renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={2}>
          <ImageHoverPreview imagePath={params.row.image} alt={params.row.name} row={params.row} />
          <Typography>{params.row.name}</Typography>
        </Box>
      )
    },
    { field: 'categoryName', headerName: 'Category Name', flex: 2, valueGetter: (params) => categoryTypes?.find(c => c._id === params?.row?.categoryId)?.name || 'N/A' },
    { field: 'status', headerName: 'Status', width: 110, renderCell: (params) => <Chip label={params?.row?.status ? 'Active' : 'Inactive'} color={params?.row?.status ? 'primary' : 'error'} variant="outlined" size="small" /> },
    {
      field: 'action', headerName: 'Action', width: 220, renderCell: (params) => (
        <Box display="flex" gap={1} alignItems="center">
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleToggleTrending(params?.row); }} disabled={actionLoading}>
            {params?.row?.isTrending === 'active' ? <IconStarFilled size={20} color={theme.palette.warning.main} /> : <IconStar size={20} color={theme.palette.text.secondary} />}
          </IconButton>
          {(rolesAndPermission.on_demand_sub_categories_edit || rolesAndPermission.accessAll) && <Button variant="outlined" size="small" onClick={() => handleEditPopUp(params?.row)} startIcon={<IconEdit size={14} />}>Edit</Button>}
          {(rolesAndPermission.on_demand_sub_categories_delete || rolesAndPermission.accessAll) && <Button variant="outlined" size="small" color="error" onClick={() => handleDelete(params?.row)} startIcon={<IconTrash size={14} />}>Delete</Button>}
        </Box>
      )
    }
  ], [data, categoryTypes, actionLoading, rolesAndPermission]);

  return (
    <PageContainer title="On Demand Sub Category">
      <Breadcrumb title="On Demand Sub Category" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />
      {showAddForm && <AddCategoryForm categoryTypes={categoryTypes} onClose={handleCloseForm} onSubmit={handleSubmit} Zone={Zone} />}
      {showEditForm && editData && <EditCategoryForm key={editData._id} categoryTypes={categoryTypes} onClose={handleCloseForm} onSubmit={handleSubmit} initialData={editData} Zone={Zone} />}
      <Paper variant="outlined" sx={{ mt: 3 }}>
        <Box p={2} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Sub-Categories List</Typography>
          <Box display="flex" gap={2}>
            <TextField size="small" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
            {(rolesAndPermission.on_demand_sub_categories_add || rolesAndPermission.accessAll) && <Button variant="contained" startIcon={<IconPlus />} onClick={handleAddPopUp}>Create</Button>}
          </Box>
        </Box>
        <Divider />
        <CardContent><DataGrid rows={filteredData} columns={columns} getRowId={(row) => row._id} autoHeight loading={tableLoading} pageSize={10} /></CardContent>
      </Paper>
    </PageContainer>
  );
};

export default DemandCategory;
