import React, { useState, useEffect, useMemo, useCallback } from 'react';
import CustomTextField from '../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../components/forms/theme-elements/CustomFormLabel';
import { IconPlus, IconEdit, IconTrash, IconEye, IconX, IconDownload } from '@tabler/icons-react';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from '../../components/shared/ParentCard';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import {
  Button, Avatar, Paper, Box, Typography, Grid, Divider, CardContent,
  Select, MenuItem, Chip, Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
  Checkbox, ListItemText, OutlinedInput
} from '@mui/material';
import axios from 'axios';
import { URLS } from '../../Url';
import { downloadExcelBlob } from 'src/utils/downloadExcel';
import ImageHoverPreview from 'src/components/shared/ImageHoverPreview';
import FaqFields from 'src/components/shared/FaqFields';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Admin Professional Service Rates' }];

const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  // Normalize Windows backslash paths (e.g. uploads\service_requests\file.webp)
  const cleanPath = imagePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const base = URLS.FileBase.endsWith('/') ? URLS.FileBase : `${URLS.FileBase}/`;
  return `${base}${cleanPath}`;
};

const formatPrice = (value) => `Rs. ${value ?? 0}`;

const parseFaqs = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const API = {
  CREATE: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/create`,
  GET_ALL: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/getall`,
  GET_ONE: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates`,
  UPDATE: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/update`,
  DELETE: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/delete`,
  BULK_DELETE: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/bulk-delete`,
  EXPORT: `${URLS.Base}v1/dhubApi/admin/admin-professional-service-rates/export`,
  GET_CITIES: URLS.GetCity,
  GET_SERVICES: URLS.GetActiveServices,
  GET_CATEGORIES: `${URLS.Base}v1/dhubApi/admin/professional-services-category/categoryForDropdown`,
  GET_SUBCATEGORIES: `${URLS.Base}v1/dhubApi/admin/professional-services-subcategory/getallsubcategorys`,
};

const StatusChip = ({ status }) => (
  <Chip
    label={status === 'active' ? 'Active' : 'Inactive'}
    size="small"
    color={status === 'active' ? 'success' : 'default'}
    variant="outlined"
  />
);

const ViewDialog = ({ open, onClose, data }) => {
  if (!data) return null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'primary.lighter' }}>
        <Typography variant="h5" fontWeight={700} color="primary.main">Professional Rate Details</Typography>
        <IconButton onClick={onClose} size="small"><IconX /></IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent sx={{ p: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Avatar
              src={getImageUrl(Array.isArray(data.image) ? data.image[0] : data.image)}
              sx={{ width: 120, height: 120, boxShadow: 3 }}
              variant="rounded"
            >
              {data.name?.charAt(0)}
            </Avatar>
          </Grid>
          <Grid item xs={12} md={8}>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Service Name</Typography>
              <Typography variant="h6" fontWeight={600}>{data.name}</Typography>
            </Box>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>City</Typography>
              <Typography variant="body1">
                {Array.isArray(data.cityNames) && data.cityNames.length > 0 
                  ? data.cityNames.join(', ') 
                  : (data.cityName || '-')}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Category</Typography>
              <Typography variant="body1" fontWeight={500}>{data.categoryName}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Subcategory</Typography>
              <Typography variant="body1" fontWeight={500}>
                {Array.isArray(data.subcategoryNames) && data.subcategoryNames.length > 0 
                  ? data.subcategoryNames.join(', ') 
                  : (data.subcategoryName || '-')}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'primary.lighter', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Offer Price</Typography>
              <Typography variant="h5" fontWeight={700} color="primary.main">{formatPrice(data.offerPrice || data.price)}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Default Price</Typography>
              <Typography variant="h5" fontWeight={700}>{formatPrice(data.defaultPrice)}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Duration (days/weeks/months)</Typography>
              <Typography variant="h5" fontWeight={700}>{data.duration || '-'}</Typography>
            </Paper>
          </Grid>
          {data.serviceInfo && (
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ p: 2, bgcolor: 'warning.lighter', borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Service Info</Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>{data.serviceInfo}</Typography>
              </Paper>
            </Grid>
          )}
          {data.reason && (
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Reason</Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>{data.reason}</Typography>
              </Paper>
            </Grid>
          )}
          {data.description && (
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Description</Typography>
              <Typography variant="body2">{data.description}</Typography>
            </Grid>
          )}
          {data.banner_images?.length > 0 && (
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Banner Images</Typography>
              <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                {data.banner_images.map((img, idx) => (
                  <Avatar key={idx} src={getImageUrl(img)} sx={{ width: 100, height: 100, boxShadow: 2 }} variant="rounded" />
                ))}
              </Box>
            </Grid>
          )}
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>Status</Typography>
            <Box mt={0.5}><StatusChip status={data.status} /></Box>
          </Grid>
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>Created At</Typography>
            <Typography variant="body2">{new Date(data.createdAt).toLocaleString('en-IN')}</Typography>
          </Grid>
        </Grid>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
        <Button variant="contained" onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

const ProfessionalRateForm = ({ onClose, onSubmit, loading, initialData, isEdit }) => {
  const theme = useTheme();
  const token = JSON.parse(localStorage.getItem('user'))?.token || localStorage.getItem('token') || '';

  const [cities, setCities] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [form, setForm] = useState({
    cityIds: initialData?.cityIds || (initialData?.cityId ? [initialData.cityId] : []),
    cityNames: initialData?.cityNames || (initialData?.cityName ? [initialData.cityName] : []),
    serviceId: initialData?.serviceId || '',
    serviceName: initialData?.serviceName || '',
    categoryId: '', // legacy field for backward compatibility if needed, but we use categoryIds
    categoryIds: initialData?.categoryId ? [initialData.categoryId] : [],
    categoryNames: initialData?.categoryName ? [initialData.categoryName] : [],
    subcategoryIds: initialData?.subcategoryIds || (initialData?.subcategoryId ? [initialData.subcategoryId] : []),
    subcategoryNames: initialData?.subcategoryNames || (initialData?.subcategoryName ? [initialData.subcategoryName] : []),
    name: initialData?.name || '',
    description: initialData?.description || '',
    defaultPrice: initialData?.defaultPrice || '',
    offerPrice: initialData?.offerPrice || initialData?.price || '',
    duration: initialData?.duration || '',
    warrantyDays: initialData?.warrantyDays || '',
    serviceInfo: initialData?.serviceInfo || '',
    reason: initialData?.reason || '',
    priceUnit: initialData?.priceUnit || 'per service',
    status: initialData?.status || 'active',
  });

  const [images, setImages] = useState({ image: [], banner_images: [] });
  const [previews, setPreviews] = useState({
    image: initialData?.image ? (Array.isArray(initialData.image) ? initialData.image.map(getImageUrl) : [getImageUrl(initialData.image)]) : [],
    banner_images: initialData?.banner_images?.map(getImageUrl) || [],
  });
  const [faqs, setFaqs] = useState(parseFaqs(initialData?.faqs));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await axios.post(API.GET_CITIES, {}, { headers: { Authorization: `Bearer ${token}` } });
        setCities(res.data.city || res.data.data || res.data.citys || []);
      } catch { toast.error('Failed to load cities'); }
    };
    const fetchServices = async () => {
      try {
        const res = await axios.post(API.GET_SERVICES, { searchQuery: '', serviceType: '' }, { headers: { Authorization: `Bearer ${token}` } });
        setServices(res.data.services || res.data.data || []);
      } catch { toast.error('Failed to load services'); }
    };
    fetchCities();
    fetchServices();
  }, [token]);

  useEffect(() => {
    if (!form.serviceId) { setCategories([]); return; }
    const fetchCategories = async () => {
      try {
        const res = await axios.post(API.GET_CATEGORIES, { serviceId: form.serviceId }, { headers: { Authorization: `Bearer ${token}` } });
        setCategories(res.data.data || res.data.category || []);
      } catch { toast.error('Failed to load categories'); }
    };
    fetchCategories();
  }, [form.serviceId, token]);

  useEffect(() => {
    if (!form.categoryIds?.length) { setSubcategories([]); return; }
    const fetchSubs = async () => {
      try {
        const res = await axios.post(API.GET_SUBCATEGORIES, { categoryId: form.categoryIds }, { headers: { Authorization: `Bearer ${token}` } });
        setSubcategories(res.data.subcategory || res.data.data || []);
      } catch { toast.error('Failed to load subcategories'); }
    };
    fetchSubs();
  }, [form.categoryIds, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: false }));
  };

  const handleCityChange = (e) => {
    const selectedIds = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
    const selectedNames = selectedIds.map(id => cities.find(c => c._id === id)?.name || '');
    setForm(prev => ({ ...prev, cityIds: selectedIds, cityNames: selectedNames }));
  };

  const handleServiceChange = (e) => {
    const serviceId = e.target.value;
    const svc = services.find(s => s._id === serviceId);
    setForm(prev => ({ ...prev, serviceId, serviceName: svc?.name || '', categoryIds: [], categoryNames: [], subcategoryIds: [], subcategoryNames: [] }));
  };

  const handleCategoryChange = (e) => {
    const selectedIds = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
    const selectedNames = selectedIds.map(id => categories.find(c => c._id === id)?.name || '');
    setForm(prev => ({ 
      ...prev, 
      categoryIds: selectedIds, 
      categoryNames: selectedNames, 
      subcategoryIds: [], 
      subcategoryNames: [] 
    }));
  };

  const handleSubcategoryChange = (e) => {
    const selectedIds = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
    const selectedNames = selectedIds.map(id => subcategories.find(s => s._id === id)?.name || '');
    setForm(prev => ({ ...prev, subcategoryIds: selectedIds, subcategoryNames: selectedNames }));
  };

  const handleImageChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) { toast.error('Invalid file type'); return; }
    if (type === 'image') {
      if (previews.image.length >= 5) { toast.error('Maximum 5 service images allowed'); return; }
      setImages(prev => ({ ...prev, image: [...prev.image, file] }));
      setPreviews(prev => ({ ...prev, image: [...prev.image, URL.createObjectURL(file)] }));
    } else {
      setImages(prev => ({ ...prev, banner_images: [...prev.banner_images, file] }));
      setPreviews(prev => ({ ...prev, banner_images: [...prev.banner_images, URL.createObjectURL(file)] }));
    }
  };

  const removeImage = (type, idx) => {
    setImages(prev => ({ ...prev, [type]: prev[type].filter((_, i) => i !== idx) }));
    setPreviews(prev => ({ ...prev, [type]: prev[type].filter((_, i) => i !== idx) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!form.cityIds?.length) newErrors.cityIds = true;
    if (!form.categoryIds?.length) newErrors.categoryId = true;
    if (!form.name?.trim()) newErrors.name = true;
    if (!form.offerPrice || parseFloat(form.offerPrice) <= 0) newErrors.offerPrice = true;
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('Please fill all required fields');
      return;
    }
    const formData = new FormData();
    Object.keys(form).forEach(key => {
      if (['cityIds', 'cityNames', 'categoryIds', 'categoryNames', 'subcategoryIds', 'subcategoryNames'].includes(key)) return;
      if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
        formData.append(key, form[key]);
      }
    });
    form.cityIds.forEach(id => formData.append('cityIds[]', id));
    form.cityNames.forEach(n => formData.append('cityNames[]', n));
    form.categoryIds.forEach(id => formData.append('categoryIds[]', id));
    form.categoryNames.forEach(n => formData.append('categoryNames[]', n));
    form.subcategoryIds.forEach(id => formData.append('subcategoryIds[]', id));
    form.subcategoryNames.forEach(n => formData.append('subcategoryNames[]', n));
    
    // For single category compatibility in backend update or older logic
    if (form.categoryIds.length > 0) {
      formData.set('categoryId', form.categoryIds[0]);
      formData.set('categoryName', form.categoryNames[0]);
    }

    formData.set('price', form.offerPrice);
    formData.append('faqs', JSON.stringify(faqs.filter((faq) => faq.question || faq.answer)));
    images.image.forEach(img => formData.append('image', img));
    images.banner_images.forEach(img => formData.append('banner_images', img));
    onSubmit(formData, initialData?._id);
  };

  return (
    <Box sx={{ py: 1 }}>
      <form onSubmit={handleSubmit}>
        <ParentCard title={isEdit ? 'Edit Professional Service Rate' : 'Create Professional Service Rate'}>
          <Grid container spacing={2} sx={{ p: 1.5 }}>
            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>City*</CustomFormLabel>
              <Select
                multiple
                value={form.cityIds}
                onChange={handleCityChange}
                input={<OutlinedInput size="small" />}
                renderValue={(selected) => selected.map(id => cities.find(c => c._id === id)?.name || '').join(', ')}
                fullWidth size="small" error={errors.cityIds}
              >
                {cities.map(c => (
                  <MenuItem key={c._id} value={c._id}>
                    <Checkbox checked={form.cityIds.includes(c._id)} size="small" />
                    <ListItemText primary={c.name} />
                  </MenuItem>
                ))}
              </Select>
              {errors.cityIds && <Typography color="error" variant="caption">City is required</Typography>}
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>Service*</CustomFormLabel>
              <Select name="serviceId" value={form.serviceId} onChange={handleServiceChange} fullWidth size="small" error={errors.serviceId}>
                <MenuItem value="" disabled>Select Service</MenuItem>
                {services.map(s => <MenuItem key={s._id} value={s._id}>{s.name}</MenuItem>)}
              </Select>
              {errors.serviceId && <Typography color="error" variant="caption">Service is required</Typography>}
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>Category*</CustomFormLabel>
              <Select
                multiple
                name="categoryId"
                value={form.categoryIds}
                onChange={handleCategoryChange}
                input={<OutlinedInput size="small" />}
                renderValue={(selected) => selected.map(id => categories.find(c => c._id === id)?.name || '').join(', ')}
                fullWidth size="small" error={errors.categoryId} disabled={!form.serviceId}
              >
                <MenuItem value="" disabled>Select Categories</MenuItem>
                {categories.map(c => (
                  <MenuItem key={c._id} value={c._id}>
                    <Checkbox checked={form.categoryIds.includes(c._id)} size="small" />
                    <ListItemText primary={c.name} />
                  </MenuItem>
                ))}
              </Select>
              {errors.categoryId && <Typography color="error" variant="caption">Category is required</Typography>}
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Subcategory</CustomFormLabel>
              <Select
                multiple
                value={form.subcategoryIds}
                onChange={handleSubcategoryChange}
                input={<OutlinedInput size="small" />}
                renderValue={(selected) => selected.map((id, idx) => subcategories.find(s => s._id === id)?.name || form.subcategoryNames[idx] || '').join(', ')}
                fullWidth size="small" disabled={!form.categoryIds?.length}
              >
                {subcategories.map(s => (
                  <MenuItem key={s._id} value={s._id}>
                    <Checkbox checked={form.subcategoryIds.includes(s._id)} size="small" />
                    <ListItemText primary={s.name} />
                  </MenuItem>
                ))}
              </Select>
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>Service Name*</CustomFormLabel>
              <CustomTextField
                name="name" value={form.name} onChange={handleChange}
                fullWidth size="small" placeholder="Enter service name"
                error={errors.name} helperText={errors.name ? 'Name is required' : ''}
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 1, mb: 0.5 }}>Pricing Details</Typography>
              <Divider />
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Original Price</CustomFormLabel>
              <CustomTextField type="number" name="defaultPrice" value={form.defaultPrice} onChange={handleChange} fullWidth size="small" placeholder="0.00" />
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel required>Customer Price*</CustomFormLabel>
              <CustomTextField
                type="number" name="offerPrice" value={form.offerPrice} onChange={handleChange}
                fullWidth size="small" placeholder="0.00"
                error={errors.offerPrice} helperText={errors.offerPrice ? 'Valid offer price is required' : ''}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Duration (days/weeks/months)</CustomFormLabel>
               <CustomTextField type="text" name="duration" value={form.duration} onChange={handleChange} fullWidth size="small" placeholder="e.g. 2 Days / 1 Week" />
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Status</CustomFormLabel>
              <Select name="status" value={form.status} onChange={handleChange} fullWidth size="small">
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </Grid>

            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Reason / Rate Includes</CustomFormLabel>
              <CustomTextField name="reason" value={form.reason} onChange={handleChange} fullWidth size="small" placeholder="What the rate includes" />
            </Grid>

            <Grid item xs={12}>
              <CustomFormLabel>Description</CustomFormLabel>
              <CustomTextField name="description" value={form.description} onChange={handleChange} fullWidth size="small" multiline rows={3} placeholder="Service description" />
            </Grid>

            <FaqFields faqs={faqs} setFaqs={setFaqs} />

            {/* Service Image */}
            <Grid item xs={12} sm={6}>
              <CustomFormLabel>Service Image</CustomFormLabel>
              {previews.image.length > 0 ? (
                <Box display="flex" flexWrap="wrap" gap={1} mt={1}>
                  {previews.image.map((p, idx) => (
                    <Box key={idx} sx={{ position: 'relative' }}>
                      <Avatar src={p} sx={{ width: 80, height: 80, borderRadius: 2, border: '2px solid', borderColor: 'divider' }} variant="rounded" />
                      <IconButton onClick={() => removeImage('image', idx)} sx={{ position: 'absolute', top: -8, right: -8, bgcolor: 'error.main', color: 'white', width: 22, height: 22, '&:hover': { bgcolor: 'error.dark' } }}>
                        <IconX size={12} />
                      </IconButton>
                    </Box>
                  ))}
                  {previews.image.length < 5 && (
                    <Box component="label" sx={{ width: 80, height: 80, borderRadius: 2, border: '2px dashed', borderColor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', bgcolor: 'primary.lighter' }}>
                      <IconPlus size={22} style={{ color: theme.palette.primary.main }} />
                      <input type="file" hidden accept="image/jpeg,image/png,image/jpg,image/webp" onChange={e => handleImageChange(e, 'image')} />
                    </Box>
                  )}
                </Box>
              ) : (
                <Box mt={1}>
                  <CustomTextField type="file" fullWidth size="small" onChange={e => handleImageChange(e, 'image')} inputProps={{ accept: 'image/jpeg,image/png,image/jpg,image/webp' }} />
                </Box>
              )}
            </Grid>

          </Grid>

          <Divider sx={{ my: 1 }} />
          <Box display="flex" justifyContent="flex-end" gap={2} sx={{ p: 1.5, pt: 0 }}>
            <Button color="error" variant="outlined" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button color="primary" variant="contained" type="submit" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update Rate' : 'Create Rate'}
            </Button>
          </Box>
        </ParentCard>
      </form>
    </Box>
  );
};

const AdminProfessionalServiceRates = () => {
  const theme = useTheme();
  const token = JSON.parse(localStorage.getItem('user'))?.token || localStorage.getItem('token') || '';

  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editData, setEditData] = useState(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewData, setViewData] = useState(null);
  const [selectionModel, setSelectionModel] = useState([]);

  const getData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.post(API.GET_ALL, {}, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load professional service rates');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { getData(); }, [getData]);

  const handleSubmit = async (formData, id) => {
    if (!token) { toast.error('Authentication required'); return; }
    setLoading(true);
    try {
      let res;
      if (id) {
        res = await axios.put(`${API.UPDATE}/${id}`, formData, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        res = await axios.post(API.CREATE, formData, { headers: { Authorization: `Bearer ${token}` } });
      }
      toast.success(res.data.message);
      setShowForm(false);
      setIsEditMode(false);
      setEditData(null);
      getData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (row) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API.GET_ONE}/${row._id}`, { headers: { Authorization: `Bearer ${token}` } });
      setEditData(res.data.data);
      setIsEditMode(true);
      setShowForm(true);
    } catch {
      toast.error('Failed to load service rate details');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this professional service rate?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API.DELETE}/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Professional service rate deleted successfully');
      getData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectionModel.length === 0) {
      toast.warning('Please select at least one professional service rate.');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${selectionModel.length} professional service rate(s)?`)) return;

    setLoading(true);
    try {
      await axios.post(API.BULK_DELETE, { ids: selectionModel }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Selected professional service rates deleted successfully');
      setSelectionModel([]);
      getData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Bulk delete failed');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(API.EXPORT, {
        params: { searchQuery: search },
        responseType: 'blob',
        headers: { Authorization: `Bearer ${token}` },
      });
      downloadExcelBlob(res.data, `admin-professional-service-rates-${new Date().toISOString().slice(0, 10)}.xls`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Export failed');
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() =>
    data.filter(item =>
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.cityName?.toLowerCase().includes(search.toLowerCase()) ||
      item.categoryName?.toLowerCase().includes(search.toLowerCase()) ||
      item.subcategoryName?.toLowerCase().includes(search.toLowerCase()) ||
      (Array.isArray(item.subcategoryNames) && item.subcategoryNames.some(sn => sn.toLowerCase().includes(search.toLowerCase())))
    ), [data, search]);

  const rows = useMemo(() => filteredData.map(item => ({ id: item._id, ...item })), [filteredData]);

  const columns = useMemo(() => [
    {
      field: 'sno', headerName: 'S.No', width: 60, sortable: false,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight={600}>
          {params.api.getSortedRowIds().indexOf(params.id) + 1}
        </Typography>
      )
    },
    {
      field: 'name', headerName: 'Service Info', flex: 1.5, minWidth: 200,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={1.5}>
          <ImageHoverPreview
            imagePath={Array.isArray(params.row.image) ? params.row.image[0] : params.row.image}
            alt={params.row.name}
            row={params.row}
            fallback={params.row.name?.charAt(0)?.toUpperCase()}
            avatarSx={{ width: 40, height: 40, borderRadius: 1 }}
            variant="rounded"
          />
          <Box>
            <Typography variant="body2" fontWeight={600} noWrap>{params.row.name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {Array.isArray(params.row.cityNames) && params.row.cityNames.length > 0 
                ? params.row.cityNames.join(', ') 
                : (params.row.cityName || '-')}
            </Typography>
          </Box>
        </Box>
      )
    },
    { field: 'categoryName', headerName: 'Category', flex: 1, minWidth: 130 },
    {
      field: 'defaultPrice', headerName: 'Purchase Price', width: 140,
      renderCell: (params) => (
        <Typography variant="subtitle2" fontWeight={700}>
          {formatPrice(params.row.defaultPrice)}
        </Typography>
      )
    },
    {
      field: 'offerPrice', headerName: 'Customer Price', width: 140,
      renderCell: (params) => (
        <Typography variant="subtitle2" fontWeight={700} color="primary.main">
          {formatPrice(params.row.offerPrice || params.row.price)}
        </Typography>
      )
    },
    {
      field: 'status', headerName: 'Status', width: 110,
      renderCell: (params) => <StatusChip status={params.row.status} />
    },
    {
      field: 'action', headerName: 'Action', width: 240, sortable: false,
      renderCell: (params) => (
        <Box display="flex" gap={0.5}>
          <Button size="small" variant="outlined" color="primary" onClick={() => handleEdit(params.row)} disabled={loading} startIcon={<IconEdit size={14} />}
            sx={{ minWidth: 60, px: 1, fontSize: '0.7rem', borderRadius: '20px', textTransform: 'none', '&:hover': { borderRadius: '4px', bgcolor: 'primary.main', color: 'white' } }}>
            Edit
          </Button>
          <Button size="small" variant="outlined" color="info" onClick={() => { setViewData(params.row); setViewOpen(true); }} disabled={loading} startIcon={<IconEye size={14} />}
            sx={{ minWidth: 55, px: 1, fontSize: '0.7rem', borderRadius: '20px', textTransform: 'none', '&:hover': { borderRadius: '4px', bgcolor: 'info.main', color: 'white' } }}>
            View
          </Button>
          <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(params.row._id)} disabled={loading} startIcon={<IconTrash size={14} />}
            sx={{ minWidth: 70, px: 1, fontSize: '0.7rem', borderRadius: '20px', textTransform: 'none', '&:hover': { borderRadius: '4px', bgcolor: 'error.main', color: 'white' } }}>
            Delete
          </Button>
        </Box>
      )
    }
  ], [loading]);

  return (
    <PageContainer title="Admin Professional Service Rates" description="Manage admin-defined professional service rates">
      <Breadcrumb title="Admin Professional Service Rates" items={BCrumb} />
      <ToastContainer position="top-right" autoClose={3000} />

      <ViewDialog open={viewOpen} onClose={() => setViewOpen(false)} data={viewData} />

      {showForm && (
        <ProfessionalRateForm
          onClose={() => { setShowForm(false); setIsEditMode(false); setEditData(null); }}
          onSubmit={handleSubmit}
          loading={loading}
          initialData={editData}
          isEdit={isEditMode}
        />
      )}

      <Paper sx={{ mt: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: '12px', boxShadow: theme.shadows[3] }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" p={3} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h5" fontWeight={700} color="primary">Admin Professional Service Rates</Typography>
            <Typography variant="body2" color="text.secondary">Manage professional service rates by city and category</Typography>
          </Box>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <CustomTextField
              size="small" placeholder="Search rates..." value={search}
              onChange={e => setSearch(e.target.value)}
              sx={{ minWidth: { xs: 200, md: 280 }, bgcolor: 'background.paper' }}
            />
            <Button variant="contained"
              onClick={handleExport}
              disabled={loading} startIcon={<IconDownload size={18} />} sx={excelButtonSx}>
              Export
            </Button>
            <Button variant="outlined" color="error"
              onClick={handleBulkDelete}
              disabled={loading || selectionModel.length === 0} startIcon={<IconTrash size={18} />}>
              Delete ({selectionModel.length})
            </Button>
            <Button variant="contained" color="secondary"
              onClick={() => { setShowForm(true); setIsEditMode(false); setEditData(null); }}
              disabled={loading} startIcon={<IconPlus size={20} />}>
              Add Rate
            </Button>
          </Box>
        </Box>
        <Divider />
        <CardContent sx={{ p: [2, 3] }}>
          <Box sx={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={rows} columns={columns} loading={loading}
              pageSizeOptions={[10, 25, 50]}
              initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
              checkboxSelection
              rowSelectionModel={selectionModel}
              onRowSelectionModelChange={setSelectionModel}
              disableRowSelectionOnClick
              autoHeight={false}
              sx={{
                '& .MuiDataGrid-cell': { whiteSpace: 'normal', lineHeight: '1.4' },
                '& .MuiDataGrid-columnHeaders': { bgcolor: 'primary.50', fontWeight: 600 }
              }}
            />
          </Box>
        </CardContent>
      </Paper>
    </PageContainer>
  );
};

export default AdminProfessionalServiceRates;
