import React, { useState, useEffect, useMemo } from 'react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import CustomCheckbox from '../../components/forms/theme-elements/CustomCheckbox';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import { IconPlus, IconEdit, IconTrash } from '@tabler/icons-react';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from '../../components/shared/ParentCard';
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
// Add Category Form Component
const AddCategoryForm = ({ onClose, onSubmit, categoryTypes, Zone }) => {
  const theme = useTheme();
  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    metaTitle: '',
    metaDescription: '',
    zoneId: [],
  });

  const [state, setState] = useState({
    isPublish: false,
  });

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
    formData.append('categoryId', form.categoryId);
    formData.append('isPublish', state.isPublish);
    formData.append('metaTitle', form.metaTitle);
    formData.append('metaDescription', form.metaDescription);
    formData.append('zoneId', JSON.stringify(form.zoneId));
    formData.append('metakeywords', tags.join(','));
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
            {/* Row 1: 4 Fields */}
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
                aria-label="Enter Sub Category name"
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
                aria-label="Select service"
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
                inputProps={{
                  accept: 'image/*',
                  'aria-label': 'Upload category image',
                }}
              />
              {preview && (
                <Box mt={1}>
                  <Typography variant="caption">Preview:</Typography>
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
                  <Typography variant="caption">Icon Preview:</Typography>
                  <Avatar src={iconPreview} sx={{ width: 60, height: 60, mt: 1 }} />
                </Box>
              )}
            </Grid>

            {/* Row 2: Checkbox */}
            <Grid item xs={12} sm={6} md={3}>
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={state.isPublish}
                    onChange={handleChangeCheckBox}
                    name="isPublish"
                    color="primary"
                    inputProps={{ 'aria-label': 'isPublish category' }}
                  />
                }
                label="isPublish"
              />
            </Grid>
          </Grid>
        </ParentCard>

        <ParentCard title="Meta Settings" sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaTitle" required>
                Meta Title
              </CustomFormLabel>
              <CustomTextField
                id="metaTitle"
                name="metaTitle"
                inputProps={{ maxLength: 90 }}
                value={form.metaTitle}
                onChange={handleChange}
                placeholder="Optimized title for search engines"
                fullWidth
              />
            </Grid>

            <Grid item xs={12} sm={12}>
              <CustomFormLabel htmlFor="metakeywords" required>
                Meta keywords
              </CustomFormLabel>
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
                  <Chip
                    key={index}
                    label={tag}
                    onDelete={() => removeTag(index)}
                    sx={{ mr: 0.5 }}
                  />
                ))}
                <CustomTextField
                  variant="standard"
                  value={inputValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.includes(',')) {
                      const newTags = value
                        .split(',')
                        .map((tag) => tag.trim())
                        .filter((tag) => tag !== '');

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
                  onPaste={(e) => {
                    setTimeout(() => {
                      const pastedText = e.clipboardData.getData('text');
                      if (pastedText.includes(',')) {
                        e.preventDefault();
                        const newTags = pastedText
                          .split(',')
                          .map((tag) => tag.trim())
                          .filter((tag) => tag !== '');

                        if (newTags.length > 0) {
                          setTags([...tags, ...newTags]);
                          setInputValue('');
                        }
                      }
                    }, 0);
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

            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaDescription">Meta Description</CustomFormLabel>
              <CustomTextField
                id="metaDescription"
                name="metaDescription"
                inputProps={{ maxLength: 200 }}
                value={form.metaDescription}
                onChange={handleChange}
                placeholder="Meta description for search results"
                multiline
                rows={4}
                fullWidth
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />
          <Box
            display="flex"
            justifyContent="flex-end"
            gap={1}
            sx={{
              position: 'sticky',
              bottom: 0,
              bgcolor: theme.palette.background.paper,
              p: 2,
              zIndex: 1,
            }}
          >
            <Button color="error" variant="outlined" onClick={onClose} aria-label="Close form">
              Close
            </Button>
            <Button
              color="primary"
              variant="contained"
              type="submit"
              aria-label="Create Sub Category"
            >
              Submit
            </Button>
          </Box>
        </ParentCard>
      </form>
    </Box>
  );
};

// Create Sub Category Form Component
const EditCategoryForm = ({ onClose, onSubmit, initialData, categoryTypes, Zone }) => {
  const theme = useTheme();
  const [form, setForm] = useState({
    name: initialData?.name || '',
    categoryId: initialData?.categoryId || '',
    metaTitle: initialData?.metaTitle || '',
    metaDescription: initialData?.metaDescription || '',
    zoneId: initialData?.zoneId || [],
  });

  const [state, setState] = useState({
    isPublish: initialData?.isPublish || false,
  });

  const [iconPreview, setIconPreview] = useState(
  initialData?.subcategoryIcon ? URLS.FileBase + initialData.subcategoryIcon : null
);


const [subcategoryIcon, setSubcategoryIcon] = useState(null);


  const handleZoneChange = (e) => {
    setForm((prev) => ({ ...prev, zoneId: e.target.value }));
  };

  const [tags, setTags] = useState(
    initialData?.metakeywords ? initialData.metakeywords.split(',') : [],
  );

  const [inputValue, setInputValue] = useState('');

  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initialData?.image ? URLS.FileBase + initialData.image : null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };


const handleSubcategoryIconChange = (e) => {
  const file = e.target.files?.[0];

  if (file) {
    const ext = file.name.split('.').pop().toLowerCase();

    // Accept ZIP (no preview)
    if (ext === 'zip') {
      setSubcategoryIcon(file);
      setIconPreview(null);
      return;
    }

    // Accept ALL image formats (gif, svg, webp, heic, tiff, avif, etc.)
    if (file.type.startsWith('image/')) {
      setSubcategoryIcon(file);
      setIconPreview(URL.createObjectURL(file)); // preview ANY image
    } else {
      e.target.value = null;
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

    // Allow ZIP (no preview)
    if (ext === 'zip') {
      setFile(selectedFile);
      setPreview(null);
      return;
    }

    // Allow ALL image formats (gif, svg, webp, heic, avif, etc.)
    if (selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile)); // preview ANY image format
    } else {
      e.target.value = null;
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
  formData.append("zoneId", JSON.stringify(form.zoneId));
  formData.append("categoryId", form.categoryId);
  formData.append("isPublish", state.isPublish);
  formData.append("metaTitle", form.metaTitle);
  formData.append("metaDescription", form.metaDescription);
  formData.append("metakeywords", tags.join(","));

  /** ------------------ CATEGORY IMAGE ------------------ **/
  if (file) {
    // new image uploaded
    formData.append("image", file);
  } else if (initialData?.image) {
    // when image not changed, send old one
    formData.append("existingImage", initialData.image);
  }

  /** ------------------ SUBCATEGORY ICON ------------------ **/
  if (subcategoryIcon) {
    // new icon uploaded
    formData.append("subcategoryIcon", subcategoryIcon);
  } else if (initialData?.subcategoryIcon) {
    // keep existing icon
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
                aria-label="Enter Sub category name"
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
                aria-label="Select service"
              >
                {categoryTypes.map((option) => (
                  <MenuItem key={option._id} value={option._id}>
                    {option.name}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Grid>
      <Grid item xs={12} sm={6} md={3}>
              <CustomFormLabel htmlFor="image">Subcategory Banner Image</CustomFormLabel>
              <CustomTextField
                id="image"
                type="file"
                variant="outlined"
                fullWidth
                onChange={changeHandler}
                inputProps={{
                  accept: "image/*",
                  'aria-label': 'Upload category image',
                }}
              />
              {preview && (
                <Box mt={1}>
                  <Typography variant="caption">Preview:</Typography>
                  <Avatar src={preview} sx={{ width: 60, height: 60, mt: 1 }} />
                </Box>
              )}
            </Grid>


    <Grid item xs={12} sm={6} md={3}>
  <CustomFormLabel htmlFor="subcategoryIcon">Subcategory Icon</CustomFormLabel>

  <CustomTextField
    id="subcategoryIcon"
    type="file"
    variant="outlined"
    fullWidth
    onChange={handleSubcategoryIconChange}
    inputProps={{
      accept: "image/*",
      "aria-label": "Upload subcategory icon",
    }}
  />

  {iconPreview && (
    <Box mt={1}>
      <Typography variant="caption">Icon Preview:</Typography>
      <Avatar
        src={iconPreview}
        sx={{ width: 60, height: 60, mt: 1 }}
        alt="subcategory-icon-preview"
      />
    </Box>
  )}
</Grid>

     
          </Grid>
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={12} sm={3}>
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={state.isPublish}
                    onChange={handleChangeCheckBox}
                    name="isPublish"
                    color="primary"
                    inputProps={{ 'aria-label': 'isPublish category' }}
                  />
                }
                label="isPublish"
              />
            </Grid>
          </Grid>
        </ParentCard>
        <ParentCard title="Meta Settings" sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaTitle" required>
                Meta Title
              </CustomFormLabel>
              <CustomTextField
                id="metaTitle"
                name="metaTitle"
                inputProps={{ maxLength: 90 }}
                value={form.metaTitle}
                onChange={handleChange}
                placeholder="Optimized title for search engines"
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={12}>
              <CustomFormLabel htmlFor="metakeywords" required>
                Meta keywords
              </CustomFormLabel>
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
                  <Chip
                    key={index}
                    label={tag}
                    onDelete={() => removeTag(index)}
                    sx={{ mr: 0.5 }}
                  />
                ))}
                <CustomTextField
                  variant="standard"
                  value={inputValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.includes(',')) {
                      const newTags = value
                        .split(',')
                        .map((tag) => tag.trim())
                        .filter((tag) => tag !== '');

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
                  onPaste={(e) => {
                    setTimeout(() => {
                      const pastedText = e.clipboardData.getData('text');
                      if (pastedText.includes(',')) {
                        e.preventDefault();
                        const newTags = pastedText
                          .split(',')
                          .map((tag) => tag.trim())
                          .filter((tag) => tag !== '');

                        if (newTags.length > 0) {
                          setTags([...tags, ...newTags]);
                          setInputValue('');
                        }
                      }
                    }, 0);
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
            <Grid item xs={12}>
              <CustomFormLabel htmlFor="metaDescription">Meta Description</CustomFormLabel>
              <CustomTextField
                id="metaDescription"
                name="metaDescription"
                inputProps={{ maxLength: 200 }}
                value={form.metaDescription}
                onChange={handleChange}
                placeholder="Meta description for search results"
                multiline
                rows={4}
                fullWidth
              />
            </Grid>
          </Grid>
          <Divider sx={{ my: 2 }} />
          <Box
            display="flex"
            justifyContent="flex-end"
            gap={1}
            sx={{
              position: 'sticky',
              bottom: 0,
              bgcolor: theme.palette.background.paper,
              p: 2,
              zIndex: 1,
            }}
          >
            <Button color="error" variant="outlined" onClick={onClose} aria-label="Close form">
              Close
            </Button>
            <Button color="primary" variant="contained" type="submit" aria-label="Edit Sub Category">
              Submit
            </Button>
          </Box>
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
  const [editData, setEditData] = useState(null);
  const [filteredData, setFilteredData] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [categoryTypes, setcategoryTypes] = useState([]);
  const [showEditForm, setShowEditForm] = useState(false);

  const [Zone, SetZone] = useState([]);

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData.rolesAndPermission[0];

  const getToken = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      return user?.token || '';
    } catch (error) {
      console.error('Error parsing user token:', error);
      return '';
    }
  };

  const getZone = () => {
    setTableLoading(true);
    axios
      .post(URLS.GetZones, {}, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => SetZone(res.data.zones || []))
      .catch(() => toast.error('Failed to fetch Zones'))
      .finally(() => setTableLoading(false));
  };

  useEffect(() => {
    getZone();
  }, []);

  const token = getToken();

  const handleAddPopUp = () => {
    setShowAddForm(true);
    setShowEditForm(false);
    setEditData(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditPopUp = (data) => {
    setShowEditForm(true);
    setShowAddForm(false);
    setEditData(data);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseForm = () => {
    setShowAddForm(false);
    setShowEditForm(false);
    setEditData(null);
  };

  const handleSubmit = async (formData, id) => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }
    setActionLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      let res;
      if (id) {
        res = await axios.put(`${URLS.EditOnDemandSubCategory}/${id}`, formData, config);
      } else {
        res = await axios.post(URLS.AddOnDemandSubCategory, formData, config);
      }
      if (res.status === 200) {
        toast.success(res.data.message);
        handleCloseForm();
        getData();
      }
    } catch (error) {
      const message = error.response?.data?.message || 'An error occurred';
      toast.error(message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (data) => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }
    if (window.confirm('Do you really want to delete this category?')) {
      setActionLoading(true);
      try {
        const res = await axios.delete(`${URLS.DeletOnDemandSubCategory}/${data._id}`, {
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
        setActionLoading(false);
      }
    }
  };

  const getData = async () => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }
    setTableLoading(true);
    try {
      const res = await axios.post(
        URLS.GetOnDemandSubCategory,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setData(res.data.ondemandsubcategorys || []);
    } catch (error) {
      toast.error('Failed to fetch categories.');
      console.error('Failed to fetch categories:', error);
    } finally {
      setTableLoading(false);
    }
  };

  const getCategoryData = async () => {
    if (!token) {
      toast.error('Authentication token missing. Please log in.');
      return;
    }
    try {
      const res = await axios.post(
        URLS.GetDemandCategory,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setcategoryTypes(res.data.ondemandcategorys || []);
    } catch (error) {
      toast.error('Failed to fetch categories.');
      console.error('Failed to fetch categories:', error);
    }
  };

  useEffect(() => {
    getCategoryData();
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
    setSearch(e.target.value);
  };

  const columns = useMemo(
    () => [
      {
        field: 'sno',
        headerName: 'S. No',
        width: 70,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const sortedRows = params.api.getSortedRowIds();
          return sortedRows.indexOf(params.id) + 1;
        },
      },
      {
        field: 'categoryinfo',
        headerName: 'SubCategory',
        flex: 1,
        minWidth: 200,
        renderCell: (params) => (
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar
              src={URLS.FileBase + params.row.image}
              alt={params.row.name}
              sx={{ width: 40, height: 40 }}
            />
            <Typography variant="body2">{params.row.name}</Typography>
          </Box>
        ),
      },
      {
        field: 'categoryName',
        headerName: 'Category Name',
        flex: 1,
        minWidth: 150,
      },
      // { field: 'zoneName', headerName: 'Zone Name', flex: 1 },
      {
        field: 'isPublish',
        headerName: 'isPublish',
        flex: 1,
        minWidth: 150,
        renderCell: (params) => <Typography>{params.row.isPublish ? 'Yes' : 'No'}</Typography>,
      },
      {
        field: 'status',
        headerName: 'Status',
        flex: 1,
        minWidth: 100,
        renderCell: (params) => (
          <Chip
            label={params.row.status ? 'Active' : 'Inactive'}
            size="small"
            color={params.row.status ? 'primary' : 'error'}
            variant="outlined"
          />
        ),
      },
{
  field: 'action',
  headerName: 'Action',
  flex: 1,
  minWidth: 150,
  sortable: false,
  filterable: false,
  renderCell: (params) => (
    <Box display="flex" gap={2}>
      {(rolesAndPermission.on_demand_sub_categories_edit === true ||
        rolesAndPermission.accessAll === true) && (
        <Button
          variant="text"
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            handleEditPopUp(params.row);
          }}
          disabled={actionLoading}
          sx={{
            padding: 0,
            px: 1.2,          // horizontal padding
             py: 0.4,   
            minWidth: 'auto',
            textTransform: 'none',
            fontWeight: 500,
            color: 'primary.main',
            
          }}
        >
          Edit
        </Button>
      )}

      {(rolesAndPermission.on_demand_sub_categories_delete === true ||
        rolesAndPermission.accessAll === true) && (
        <Button
          variant="text"
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            handleDelete(params.row);
          }}
          disabled={actionLoading}
          sx={{
            padding: '15',
            minWidth: 'auto',
            textTransform: 'none',
            fontWeight: 500,
            color: 'error.main',
          
          }}
          startIcon={actionLoading ? <CircularProgress size={14} color="inherit" /> : null}
        >
          Delete
        </Button>
      )}
    </Box>
  ),
}
,
    ],
    [actionLoading],
  );

  const rows = useMemo(
    () =>
      filteredData?.map((item, index) => ({
        id: index,
        ...item,
        categoryName:
          categoryTypes.find((category) => category._id === item.categoryId)?.name || 'N/A',
      })) || [],
    [filteredData, categoryTypes],
  );

  return (
    <PageContainer
      title="On Demand Sub Category"
      description="Manage On Demand Sub Category for your e-commerce platform"
    >
      <Breadcrumb title="On Demand Sub Category" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />
      {showAddForm && (
        <AddCategoryForm
          categoryTypes={categoryTypes}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
          Zone={Zone}
        />
      )}
      {showEditForm && (
        <EditCategoryForm
          categoryTypes={categoryTypes}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
          initialData={editData}
          Zone={Zone}
        />
      )}
      <Paper
        variant="outlined"
        sx={{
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
          <Typography variant="h6">On Demand Sub-Categories List</Typography>
          <Box display="flex" gap={2} alignItems="center">
            <TextField
              size="small"
              placeholder="Search by name"
              value={search}
              onChange={handleSearch}
              sx={{ minWidth: { xs: 150, sm: 200 }, bgcolor: 'background.paper' }}
              aria-label="Search On Demand Sub Category"
            />
            {rolesAndPermission.on_demand_sub_categories_add === true ||
            rolesAndPermission.accessAll === true ? (
              <>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleAddPopUp}
                  disabled={tableLoading || actionLoading}
                  startIcon={<IconPlus size={20} />}
                  aria-label="Create On Demand Sub Category"
                >
                  Create On Demand Sub Category
                </Button>
              </>
            ) : (
              <></>
            )}
          </Box>
        </Box>
        <Divider />
        <CardContent>
          <Box sx={{ height: 'auto', width: '100%' }}>
            <DataGrid
              rows={rows}
              columns={columns}
              loading={tableLoading}
              pageSize={5}
              rowsPerPageOptions={[5, 10, 20]}
              disableRowSelectionOnClick
              autoHeight
            />
          </Box>
        </CardContent>
      </Paper>
    </PageContainer>
  );
};

export default DemandCategory;

