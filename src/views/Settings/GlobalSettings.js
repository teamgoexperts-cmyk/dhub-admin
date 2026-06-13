import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Button,
  Box,
  Grid,
  Typography,
  CircularProgress,
  Divider,
  CardHeader,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  Chip,
} from '@mui/material';
import axios from 'axios';
import CustomFormLabel from 'src/components/forms/theme-elements/CustomFormLabel';
import CustomTextField from 'src/components/forms/theme-elements/CustomTextField';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from 'src/components/shared/ParentCard';
import { toast, ToastContainer } from 'react-toastify';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import CustomCKEditor from '../../components/theme-elements/CustomCKEditor';
import { URLS } from 'src/Url';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Global Settings' }];

const NOTIFICATION_SOUNDS = [
  { value: 'default',        label: '🔔 Default (System Tone)',  description: "Uses the phone's own notification sound" },
  { value: 'sound_chime',    label: '🎵 Chime',                  description: 'Soft melodic chime' },
  { value: 'sound_alert',    label: '⚡ Alert',                  description: 'Sharp alert tone' },
  { value: 'sound_doorbell', label: '🚪 Doorbell',               description: 'Classic doorbell ding-dong' },
  { value: 'sound_ping',     label: '📣 Ping',                   description: 'Quick attention ping' },
  { value: 'sound_success',  label: '✅ Success',                description: 'Pleasant success chime' },
];

const ALLOWED_FILE_TYPES = ['jpg', 'jpeg', 'png'];
const MAX_IMAGE_HEIGHT = 200;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const getAuthToken = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  return user?.token || '';
};

const AppBanners = () => {
  const [form, setForm] = useState({
    applicationName: '',
    customerReferedAmount: '',
    vendorReferredAmount: '',
    buysellProductLimit: '',
    phone: '',
    email: '',
    address: '',
    applicaionLogo: '',
    menuPlaceHolderImage: '',
    providerLogo: '',
    workerLogo: '',
    map: '',
    googleMapapi: '',
    address2: '',
    email2: '',
    phone2: '',
    facebook: '',
    twitter: '',
    instagram: '',
    linkedin: '',
    youtube: '',
    aboutus: '',
    customerAndroidAppLink: '',
    customerIosAppLink: '',
    vendorAndroidAppLink: '',
    vendorIosAppLink: '',
    playstoreButtonImage: '',
    iosButtonImage: '',
    customerAppUpdateMandatory: false,
    locationTrackingInterval: 5,
    locationTrackingDuration: 15,
    isLocationTrackingEnabled: true,
    customerWelcomeBonusAmount: '',
    providerWelcomeBonusAmount: '',
    customerMinWithdrawalAmount: '',
    customerNotificationSound: 'default',
    providerNotificationSound: 'default',
  });
  const [loading, setLoading] = useState(false);
  const [availableSounds, setAvailableSounds] = useState(NOTIFICATION_SOUNDS);
  const [soundFile, setSoundFile] = useState(null);
  const [soundUploading, setSoundUploading] = useState(false);
  const soundInputRef = useRef(null);
  const [files, setFiles] = useState({
    applicaionLogo: null,
    menuPlaceHolderImage: null,
    providerLogo: null,
    workerLogo: null,
    playstoreButtonImage: null,
    iosButtonImage: null,
    websiteMobileImage: null,
  });
  const [previews, setPreviews] = useState({
    applicaionLogo: null,
    menuPlaceHolderImage: null,
    providerLogo: null,
    workerLogo: null,
    playstoreButtonImage: null,
    iosButtonImage: null,
    websiteMobileImage: null,
  });

  const fileInputRefs = {
    applicaionLogo: useRef(null),
    menuPlaceHolderImage: useRef(null),
    providerLogo: useRef(null),
    workerLogo: useRef(null),
    playstoreButtonImage: useRef(null),
    iosButtonImage: useRef(null),
    websiteMobileImage: useRef(null),
  };

  const token = getAuthToken();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSoundUpload = async () => {
    if (!soundFile) {
      toast.error("Please select a sound file first.");
      return;
    }
    
    const ext = soundFile.name.split('.').pop().toLowerCase();
    if (ext !== 'mp3') {
      toast.error("Only .mp3 files are allowed.");
      return;
    }
    
    if (soundFile.size > 10 * 1024 * 1024) {
      toast.error("Sound file size exceeds 10MB.");
      return;
    }
    
    const formData = new FormData();
    formData.append("soundFile", soundFile);
    
    try {
      setSoundUploading(true);
      const res = await axios.post(URLS.UploadNotificationSound, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      toast.success("Sound uploaded successfully! Run the sync script and rebuild the APK for it to play.");
      setSoundFile(null);
      if (soundInputRef.current) soundInputRef.current.value = "";
      fetchBanner();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload notification sound.");
    } finally {
      setSoundUploading(false);
    }
  };

  const fetchBanner = useCallback(async () => {
    if (!token) {
      toast.error('Please log in to continue.');
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        URLS.GetGobalSettings,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = response.data?.policy || {};
      if (response.data?.availableSounds) {
        setAvailableSounds(response.data.availableSounds);
      }
      setForm({
        applicationName: data.applicationName || '',
        customerReferedAmount: data.customerReferedAmount || '',
        vendorReferredAmount: data.vendorReferredAmount || '',
        phone: data.phone || '',
        email: data.email || '',
        buysellProductLimit: data.buysellProductLimit || '',
        address: data.address || '',
        map: data.map || '',
        googleMapapi: data.googleMapapi || ' ',
        address2: data.address2 || '',
        email2: data.email2 || '',
        phone2: data.phone2 || '',
        facebook: data.facebook || '',
        twitter: data.twitter || '',
        instagram: data.instagram || '',
        linkedin: data.linkedin || '',
        youtube: data.youtube || '',
        aboutus: data.aboutus || '',
        customerAndroidAppLink: data.customerAndroidAppLink || '',
        customerIosAppLink: data.customerIosAppLink || '',
        vendorAndroidAppLink: data.vendorAndroidAppLink || '',
        vendorIosAppLink: data.vendorIosAppLink || '',
        playstoreButtonImage: (data.playstoreButtonImage === 'undefined' || !data.playstoreButtonImage) ? '' : data.playstoreButtonImage,
        iosButtonImage: (data.iosButtonImage === 'undefined' || !data.iosButtonImage) ? '' : data.iosButtonImage,
        websiteMobileImage: (data.websiteMobileImage === 'undefined' || !data.websiteMobileImage) ? '' : data.websiteMobileImage,
        applicaionLogo: (data.applicaionLogo === 'undefined' || !data.applicaionLogo) ? '' : data.applicaionLogo,
        menuPlaceHolderImage: (data.menuPlaceHolderImage === 'undefined' || !data.menuPlaceHolderImage) ? '' : data.menuPlaceHolderImage,
        providerLogo: (data.providerLogo === 'undefined' || !data.providerLogo) ? '' : data.providerLogo,
        workerLogo: (data.workerLogo === 'undefined' || !data.workerLogo) ? '' : data.workerLogo,
        partnerAppVersion: data.partnerAppVersion || '1.0.0',
        partnerAppUpdateMandatory: data.partnerAppUpdateMandatory || false,
        customerAppVersion: data.customerAppVersion || '1.0.0',
        customerAppUpdateMandatory: data.customerAppUpdateMandatory || false,
        locationTrackingInterval: data.locationTrackingInterval || 5,
        locationTrackingDuration: data.locationTrackingDuration || 15,
        isLocationTrackingEnabled: data.isLocationTrackingEnabled ?? true,
        customerWelcomeBonusAmount: data.customerWelcomeBonusAmount || '',
        providerWelcomeBonusAmount: data.providerWelcomeBonusAmount || '',
        customerMinWithdrawalAmount: data.customerMinWithdrawalAmount !== undefined ? data.customerMinWithdrawalAmount : '',
        customerNotificationSound: data.customerNotificationSound || 'default',
        providerNotificationSound: data.providerNotificationSound || 'default',
      });
      setPreviews({
        applicaionLogo: data.applicaionLogo ? URLS.FileBase + data.applicaionLogo : null,
        menuPlaceHolderImage: data.menuPlaceHolderImage
          ? URLS.FileBase + data.menuPlaceHolderImage
          : null,
        providerLogo: data.providerLogo ? URLS.FileBase + data.providerLogo : null,
        workerLogo: data.workerLogo ? URLS.FileBase + data.workerLogo : null,
        playstoreButtonImage: data.playstoreButtonImage ? URLS.FileBase + data.playstoreButtonImage : null,
        iosButtonImage: data.iosButtonImage ? URLS.FileBase + data.iosButtonImage : null,
        websiteMobileImage: data.websiteMobileImage ? URLS.FileBase + data.websiteMobileImage : null,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load global settings.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const authData = JSON.parse(localStorage.getItem('user'));
  const rolesAndPermission = authData.rolesAndPermission[0];

  const handleFileChange = (field) => (event) => {
    const selectedFile = event.target.files[0];
    if (!selectedFile) return;

    const isVideoField = field === 'websiteMobileImage';
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    const allowedExtensions = isVideoField ? [...ALLOWED_FILE_TYPES, 'mp4', 'mov', 'avi', 'webm'] : ALLOWED_FILE_TYPES;

    if (!allowedExtensions.includes(ext)) {
      event.target.value = null;
      toast.error(`Please select a ${allowedExtensions.join(', ')} file.`);
      return;
    }

    if (selectedFile.size > (isVideoField ? 50 * 1024 * 1024 : MAX_FILE_SIZE)) {
      event.target.value = null;
      toast.error(isVideoField ? 'Video size exceeds 50MB.' : 'File size exceeds 5MB.');
      return;
    }

    setFiles((prev) => ({ ...prev, [field]: selectedFile }));
    setPreviews((prev) => ({
      ...prev,
      [field]: URL.createObjectURL(selectedFile),
    }));
  };

  const updateBanner = async () => {
    if (!token) {
      toast.error('Please log in to continue.');
      return;
    }

    const formData = new FormData();
    formData.append('applicationName', form.applicationName);
    formData.append('customerReferedAmount', form.customerReferedAmount);
    formData.append('vendorReferredAmount', form.vendorReferredAmount);
    formData.append('googleMapapi', form.googleMapapi);
    formData.append('phone', form.phone);
    formData.append('email', form.email);
    formData.append('customerWelcomeBonusAmount', form.customerWelcomeBonusAmount);
    formData.append('providerWelcomeBonusAmount', form.providerWelcomeBonusAmount);
    formData.append('customerMinWithdrawalAmount', form.customerMinWithdrawalAmount);
    formData.append('buysellProductLimit', form.buysellProductLimit);
    formData.append('address', form.address);
    formData.append('map', form.map);
    formData.append('address2', form.address2);
    formData.append('email2', form.email2);
    formData.append('phone2', form.phone2);
    formData.append('facebook', form.facebook);
    formData.append('twitter', form.twitter);
    formData.append('instagram', form.instagram);
    formData.append('linkedin', form.linkedin);
    formData.append('youtube', form.youtube);
    formData.append('aboutus', form.aboutus);
    formData.append('customerAndroidAppLink', form.customerAndroidAppLink);
    formData.append('customerIosAppLink', form.customerIosAppLink);
    formData.append('vendorAndroidAppLink', form.vendorAndroidAppLink);
    formData.append('vendorIosAppLink', form.vendorIosAppLink);
    formData.append('playstoreButtonImage', form.playstoreButtonImage || '');
    formData.append('iosButtonImage', form.iosButtonImage || '');
    formData.append('websiteMobileImage', form.websiteMobileImage || '');
    formData.append('applicaionLogo', form.applicaionLogo || '');
    formData.append('menuPlaceHolderImage', form.menuPlaceHolderImage || '');
    formData.append('providerLogo', form.providerLogo || '');
    formData.append('workerLogo', form.workerLogo || '');
    formData.append('partnerAppVersion', form.partnerAppVersion || '1.0.0');
    formData.append('partnerAppUpdateMandatory', form.partnerAppUpdateMandatory);
    formData.append('customerAppVersion', form.customerAppVersion || '1.0.0');
    formData.append('customerAppUpdateMandatory', form.customerAppUpdateMandatory);
    formData.append('locationTrackingInterval', form.locationTrackingInterval);
    formData.append('locationTrackingDuration', form.locationTrackingDuration);
    formData.append('isLocationTrackingEnabled', form.isLocationTrackingEnabled);
    formData.append('customerNotificationSound', form.customerNotificationSound || 'default');
    formData.append('providerNotificationSound', form.providerNotificationSound || 'default');

    if (files.applicaionLogo) formData.append('applicaionLogo', files.applicaionLogo);
    if (files.menuPlaceHolderImage)
      formData.append('menuPlaceHolderImage', files.menuPlaceHolderImage);
    if (files.providerLogo) formData.append('providerLogo', files.providerLogo);
    if (files.workerLogo) formData.append('workerLogo', files.workerLogo);
    if (files.playstoreButtonImage) formData.append('playstoreButtonImage', files.playstoreButtonImage);
    if (files.iosButtonImage) formData.append('iosButtonImage', files.iosButtonImage);
    if (files.websiteMobileImage) formData.append('websiteMobileImage', files.websiteMobileImage);

    try {
      setLoading(true);
      await axios.put(URLS.EditGobalSettings, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      toast.success('Global settings updated successfully!');

      setFiles({
        applicaionLogo: null,
        menuPlaceHolderImage: null,
        providerLogo: null,
        workerLogo: null,
        playstoreButtonImage: null,
        iosButtonImage: null,
        websiteMobileImage: null,
      });

      Object.values(fileInputRefs).forEach((ref) => {
        if (ref.current) ref.current.value = null;
      });
      fetchBanner();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update global settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanner();
  }, [fetchBanner]);

  const renderFileInput = (field, label) => {
    const isVideo = previews[field] && (previews[field].includes('data:video') || previews[field].endsWith('.mp4') || previews[field].endsWith('.webm') || previews[field].endsWith('.mov'));

    return (
      <Grid item xs={12} sm={6}>
        <CustomFormLabel htmlFor={`${field}-image`}>{label}</CustomFormLabel>
        <CustomTextField
          id={`${field}-image`}
          type="file"
          variant="outlined"
          fullWidth
          onChange={handleFileChange(field)}
          inputProps={{
            accept: field === 'websiteMobileImage' ? 'image/*,video/*' : 'image/jpeg,image/png',
            'aria-label': `Upload ${label}`,
          }}
          inputRef={fileInputRefs[field]}
          disabled={loading}
        />
        {previews[field] && (
          <Box mt={2}>
            <Typography variant="caption" component="p">
              Preview:
            </Typography>
            {isVideo ? (
              <Box
                component="video"
                src={previews[field]}
                controls
                sx={{
                  maxHeight: MAX_IMAGE_HEIGHT,
                  width: '200px',
                  borderRadius: 1,
                }}
              />
            ) : (
              <Box
                component="img"
                src={previews[field]}
                alt={`${label} preview`}
                sx={{
                  maxHeight: MAX_IMAGE_HEIGHT,
                  width: '200px',
                  objectFit: 'contain',
                  borderRadius: 1,
                }}
              />
            )}
          </Box>
        )}
      </Grid>
    );
  };

  return (
    <PageContainer title="Global Settings" description="Manage Global Settings">
      <Breadcrumb title="Global Settings" items={BCrumb} />
      <ParentCard title="Global Settings">
        {loading && (
          <Box display="flex" justifyContent="center" my={2}>
            <CircularProgress />
          </Box>
        )}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="applicationName" required>
              Application Name
            </CustomFormLabel>
            <CustomTextField
              id="applicationName"
              variant="outlined"
              fullWidth
              placeholder="Enter Application Name"
              name="applicationName"
              value={form.applicationName}
              required
              onChange={handleChange}
              aria-label="Application Name"
              type="text"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="customerWelcomeBonusAmount" required>
              Customer Welcome Bonus Amount (₹)
            </CustomFormLabel>
            <CustomTextField
              id="customerWelcomeBonusAmount"
              variant="outlined"
              fullWidth
              placeholder="Enter Customer Welcome Bonus"
              name="customerWelcomeBonusAmount"
              value={form.customerWelcomeBonusAmount}
              required
              onChange={handleChange}
              aria-label="Customer Welcome Bonus Amount"
              type="number"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="providerWelcomeBonusAmount" required>
              Provider Welcome Bonus Amount (₹)
            </CustomFormLabel>
            <CustomTextField
              id="providerWelcomeBonusAmount"
              variant="outlined"
              fullWidth
              placeholder="Enter Provider Welcome Bonus"
              name="providerWelcomeBonusAmount"
              value={form.providerWelcomeBonusAmount}
              required
              onChange={handleChange}
              aria-label="Provider Welcome Bonus Amount"
              type="number"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="customerMinWithdrawalAmount" required>
              Customer Min Withdrawal Amount (₹)
            </CustomFormLabel>
            <CustomTextField
              id="customerMinWithdrawalAmount"
              variant="outlined"
              fullWidth
              placeholder="e.g. 499"
              name="customerMinWithdrawalAmount"
              value={form.customerMinWithdrawalAmount}
              required
              onChange={handleChange}
              aria-label="Customer Minimum Withdrawal Amount"
              type="number"
              disabled={loading}
            />
          </Grid>
          {/* Customer Referred Amount - hidden
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="customerReferedAmount" required>
              Customer Referred Amount
            </CustomFormLabel>
            <CustomTextField
              id="customerReferedAmount"
              variant="outlined"
              fullWidth
              placeholder="Enter Customer Referred Amount"
              name="customerReferedAmount"
              value={form.customerReferedAmount}
              required
              onChange={handleChange}
              aria-label="Customer Referred Amount"
              type="text"
              disabled={loading}
            />
          </Grid>
          */}
          {/* Vendor Referred Amount - hidden
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="vendorReferredAmount" required>
              Vendor Referred Amount
            </CustomFormLabel>
            <CustomTextField
              id="vendorReferredAmount"
              variant="outlined"
              fullWidth
              placeholder="Enter Vendor Referred Amount"
              name="vendorReferredAmount"
              value={form.vendorReferredAmount}
              required
              onChange={handleChange}
              aria-label="Vendor Referred Amount"
              type="text"
              disabled={loading}
            />
          </Grid>
          */}
          {/* Buy Sell Product Limit - hidden
          <Grid item xs={4}>
            <CustomFormLabel htmlFor="buysellProductLimit" required>
              Buy Sell Product Limit
            </CustomFormLabel>
            <CustomTextField
              id="buysellProductLimit"
              variant="outlined"
              fullWidth
              placeholder="Enter Buy Sell Product Limit"
              name="buysellProductLimit"
              value={form.buysellProductLimit}
              required
              onChange={handleChange}
              aria-label="Buy Sell Product Limit"
              type="number"
              disabled={loading}
            />
          </Grid>
          */}
          {renderFileInput('applicaionLogo', 'Website Header Logo ')}
          {renderFileInput('menuPlaceHolderImage', 'Website Footer Logo')}
          {renderFileInput('providerLogo', 'Become a partner Page Logo')}
          {renderFileInput('workerLogo', 'App Download Image')}
        </Grid>
        <Divider />
        <CardHeader title="Contact Us" sx={{ backgroundColor: 'primary.light', color: 'primary.main', py: 1 }} />
        <Divider />
        <Grid container spacing={2} sx={{ mt: 2 }}>


          <Grid item xs={12} sm={12}>
            <CustomFormLabel htmlFor="googleMapapi" required>
              Google Map Api Key
            </CustomFormLabel>
            <CustomTextField
              id="googleMapapi"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              placeholder="Enter Google Map Api"
              name="googleMapapi"
              value={form.googleMapapi}
              required
              onChange={handleChange}
              aria-label="Enter Google Map Api Key"
              type="text"
              disabled={loading}
            />
          </Grid>



          <Grid item xs={12} sm={12}>
            <CustomFormLabel htmlFor="map" required>
              Map for contact us page
            </CustomFormLabel>
            <CustomTextField
              id="map"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              placeholder="Enter Map"
              name="map"
              value={form.map}
              required
              onChange={handleChange}
              aria-label="Enter Map"
              type="text"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="address" required>
              Registered Address
            </CustomFormLabel>
            <CustomTextField
              id="address"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              placeholder="Enter Address 1"
              name="address"
              value={form.address}
              required
              onChange={handleChange}
              aria-label="Enter Address 1"
              type="text"
              disabled={loading}
            />
          </Grid>
          {/* <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="address2" required>
              Address 2
            </CustomFormLabel>
            <CustomTextField
              id="address2"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              placeholder="Enter Address 2"
              name="address2"
              value={form.address2}
              required
              onChange={handleChange}
              aria-label="Enter Address 2"
              type="text"
              disabled={loading}
            />
          </Grid> */}
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="email" required>
              Vendor Support Email
            </CustomFormLabel>
            <CustomTextField
              id="email"
              variant="outlined"
              fullWidth
              placeholder="Enter Email 1"
              name="email"
              value={form.email}
              required
              onChange={handleChange}
              aria-label="Enter Email 1"
              type="email"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="email2" required>
              Customer Support Email
            </CustomFormLabel>
            <CustomTextField
              id="email2"
              variant="outlined"
              fullWidth
              placeholder="Enter Email 2"
              name="email2"
              value={form.email2}
              required
              onChange={handleChange}
              aria-label="Enter Email 2"
              type="email"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="phone" required>
              Customer Support
            </CustomFormLabel>
            <CustomTextField
              id="phone"
              variant="outlined"
              fullWidth
              placeholder="Enter Phone 1"
              name="phone"
              value={form.phone}
              required
              onChange={handleChange}
              aria-label="Enter Phone 1"
              type="tel"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="phone2" required>
              Vendor Support
            </CustomFormLabel>
            <CustomTextField
              id="phone2"
              variant="outlined"
              fullWidth
              placeholder="Enter Phone 2"
              name="phone2"
              value={form.phone2}
              required
              onChange={handleChange}
              aria-label="Enter Phone 2"
              type="tel"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="facebook" required>
              Facebook
            </CustomFormLabel>
            <CustomTextField
              id="facebook"
              variant="outlined"
              fullWidth
              placeholder="Enter Facebook"
              name="facebook"
              value={form.facebook}
              required
              onChange={handleChange}
              aria-label="Enter Facebook"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="twitter" required>
              Twitter
            </CustomFormLabel>
            <CustomTextField
              id="twitter"
              variant="outlined"
              fullWidth
              placeholder="Enter Twitter"
              name="twitter"
              value={form.twitter}
              required
              onChange={handleChange}
              aria-label="Enter Twitter"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="instagram" required>
              Instagram
            </CustomFormLabel>
            <CustomTextField
              id="instagram"
              variant="outlined"
              fullWidth
              placeholder="Enter Instagram"
              name="instagram"
              value={form.instagram}
              required
              onChange={handleChange}
              aria-label="Enter Instagram"
              type="tel"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="linkedin" required>
              Linkedin
            </CustomFormLabel>
            <CustomTextField
              id="linkedin"
              variant="outlined"
              fullWidth
              placeholder="Enter Linkedin"
              name="linkedin"
              value={form.linkedin}
              required
              onChange={handleChange}
              aria-label="Enter Linkedin"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="youtube" required>
              Youtube
            </CustomFormLabel>
            <CustomTextField
              id="youtube"
              variant="outlined"
              fullWidth
              placeholder="Enter Youtube"
              name="youtube"
              value={form.youtube}
              required
              onChange={handleChange}
              aria-label="Enter Youtube"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12}>
            <CustomFormLabel htmlFor="aboutus" required>
              About Us
            </CustomFormLabel>
            <CKEditor
              editor={CustomCKEditor}
              data={form.aboutus}
              onChange={(event, editor) => {
                const data = editor.getData();
                setForm((prev) => ({ ...prev, aboutus: data }));
              }}
              config={{
                placeholder: 'Enter About Us content here...',
              }}
              disabled={loading}
            />
          </Grid>
        </Grid>
        <Divider />
        <CardHeader title="Mobile App Download Links" sx={{ backgroundColor: 'primary.light', color: 'primary.main', py: 1 }} />
        <Divider />
        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="customerAndroidAppLink" required>
              Customer Android App
            </CustomFormLabel>
            <CustomTextField
              id="customerAndroidAppLink"
              variant="outlined"
              fullWidth
              placeholder="Enter Customer Android App Link"
              name="customerAndroidAppLink"
              value={form.customerAndroidAppLink}
              required
              onChange={handleChange}
              aria-label="Enter Customer Android App Link"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="customerIosAppLink" required>
              Customer iOS App
            </CustomFormLabel>
            <CustomTextField
              id="customerIosAppLink"
              variant="outlined"
              fullWidth
              placeholder="Enter Customer iOS App Link"
              name="customerIosAppLink"
              value={form.customerIosAppLink}
              required
              onChange={handleChange}
              aria-label="Enter Customer iOS App Link"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="vendorAndroidAppLink" required>
              Vendor Android App
            </CustomFormLabel>
            <CustomTextField
              id="vendorAndroidAppLink"
              variant="outlined"
              fullWidth
              placeholder="Enter Vendor Android App Link"
              name="vendorAndroidAppLink"
              value={form.vendorAndroidAppLink}
              required
              onChange={handleChange}
              aria-label="Enter Vendor Android App Link"
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomFormLabel htmlFor="vendorIosAppLink" required>
              Vendor iOS App
            </CustomFormLabel>
            <CustomTextField
              id="vendorIosAppLink"
              variant="outlined"
              fullWidth
              placeholder="Enter Vendor iOS App Link"
              name="vendorIosAppLink"
              value={form.vendorIosAppLink}
              required
              onChange={handleChange}
              aria-label="Enter Vendor iOS App Link"
              disabled={loading}
            />
          </Grid>
          {/* {renderFileInput('playstoreButtonImage', 'Playstore Button Image')} */}
          {/* {renderFileInput('iosButtonImage', 'iOS Button Image')} */}
          {renderFileInput('websiteMobileImage', 'Website Mobile Image / Video')}
        </Grid>
        <Divider />
        <CardHeader title="App Support & Updates" sx={{ backgroundColor: 'primary.light', color: 'primary.main', py: 1 }} />
        <Divider />
        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={12} sm={3}>
            <CustomFormLabel htmlFor="partnerAppVersion">Partner App Version</CustomFormLabel>
            <CustomTextField
              id="partnerAppVersion"
              name="partnerAppVersion"
              value={form.partnerAppVersion}
              onChange={handleChange}
              fullWidth
              placeholder="e.g. 12.0.17"
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <CustomFormLabel htmlFor="partnerAppUpdateMandatory">Mandatory Update (Partner)</CustomFormLabel>
            <Box mt={1}>
              <select
                id="partnerAppUpdateMandatory"
                name="partnerAppUpdateMandatory"
                value={form.partnerAppUpdateMandatory}
                onChange={(e) => setForm({ ...form, partnerAppUpdateMandatory: e.target.value === 'true' })}
                style={{ width: '100%', height: '40px', borderRadius: '4px', border: '1px solid #ced4da', padding: '0 10px' }}
              >
                <option value={false}>Optional</option>
                <option value={true}>Mandatory</option>
              </select>
            </Box>
          </Grid>
          <Grid item xs={12} sm={3}>
            <CustomFormLabel htmlFor="customerAppVersion">Customer App Version</CustomFormLabel>
            <CustomTextField
              id="customerAppVersion"
              name="customerAppVersion"
              value={form.customerAppVersion}
              onChange={handleChange}
              fullWidth
              placeholder="e.g. 1.0.0"
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <CustomFormLabel htmlFor="customerAppUpdateMandatory">Mandatory Update (Customer)</CustomFormLabel>
            <Box mt={1}>
              <select
                id="customerAppUpdateMandatory"
                name="customerAppUpdateMandatory"
                value={form.customerAppUpdateMandatory}
                onChange={(e) => setForm({ ...form, customerAppUpdateMandatory: e.target.value === 'true' })}
                style={{ width: '100%', height: '40px', borderRadius: '4px', border: '1px solid #ced4da', padding: '0 10px' }}
              >
                <option value={true}>Yes</option>
                <option value={false}>No</option>
              </select>
            </Box>
          </Grid>
        </Grid>
        <Divider />
        <CardHeader title="Partner Live Tracking Configuration" sx={{ backgroundColor: 'primary.light', color: 'primary.main', py: 1 }} />
        <Divider />
        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={12} sm={4}>
            <CustomFormLabel htmlFor="locationTrackingInterval">Tracking Interval (Minutes)</CustomFormLabel>
            <CustomTextField
              id="locationTrackingInterval"
              name="locationTrackingInterval"
              type="number"
              value={form.locationTrackingInterval}
              onChange={handleChange}
              fullWidth
              placeholder="e.g. 5"
            />
            <Typography variant="caption" color="textSecondary">How often the app reports location.</Typography>
          </Grid>
          <Grid item xs={12} sm={4}>
            <CustomFormLabel htmlFor="locationTrackingDuration">Tracking Window (Minutes)</CustomFormLabel>
            <CustomTextField
              id="locationTrackingDuration"
              name="locationTrackingDuration"
              type="number"
              value={form.locationTrackingDuration}
              onChange={handleChange}
              fullWidth
              placeholder="e.g. 15"
            />
            <Typography variant="caption" color="textSecondary">Max duration to track after journey starts.</Typography>
          </Grid>
          <Grid item xs={12} sm={4}>
            <CustomFormLabel htmlFor="isLocationTrackingEnabled">Live Tracking Status</CustomFormLabel>
            <Box mt={1}>
              <select
                id="isLocationTrackingEnabled"
                name="isLocationTrackingEnabled"
                value={form.isLocationTrackingEnabled}
                onChange={(e) => setForm({ ...form, isLocationTrackingEnabled: e.target.value === 'true' })}
                style={{ width: '100%', height: '40px', borderRadius: '4px', border: '1px solid #ced4da', padding: '0 10px' }}
              >
                <option value={true}>Enabled</option>
                <option value={false}>Disabled</option>
              </select>
            </Box>
          </Grid>
        </Grid>

        {/* ── Notification Sounds Section ── */}
        <Divider sx={{ my: 4 }} />
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#0d5959', display: 'flex', alignItems: 'center', gap: 1 }}>
          🔔 Notification Sounds
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Select the default notification tone for each app. These tones are pre-bundled in the app and will play even when the phone is locked.
        </Typography>
        <Grid container spacing={3} sx={{ mb: 2 }}>
          {/* Customer App Sound */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 2, border: '1px solid #0d595940' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: '#0d5959' }}>
                  📱 Customer App Sound
                </Typography>
                <FormControl fullWidth>
                  <InputLabel>Customer Notification Sound</InputLabel>
                  <Select
                    label="Customer Notification Sound"
                    value={form.customerNotificationSound}
                    onChange={(e) => setForm({ ...form, customerNotificationSound: e.target.value })}
                  >
                    {availableSounds.map(s => (
                      <MenuItem key={s.value} value={s.value}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.label}</Typography>
                          <Typography variant="caption" color="text.secondary">{s.description}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Box mt={2}>
                  <Chip
                    label={`Current: ${availableSounds.find(s => s.value === form.customerNotificationSound)?.label || 'Default'}`}
                    sx={{ backgroundColor: '#e8f5f5', color: '#0d5959', fontWeight: 600 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Provider/Partner App Sound */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 2, border: '1px solid #0d595940' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: '#0d5959' }}>
                  🤝 Partner App Sound
                </Typography>
                <FormControl fullWidth>
                  <InputLabel>Partner Notification Sound</InputLabel>
                  <Select
                    label="Partner Notification Sound"
                    value={form.providerNotificationSound}
                    onChange={(e) => setForm({ ...form, providerNotificationSound: e.target.value })}
                  >
                    {availableSounds.map(s => (
                      <MenuItem key={s.value} value={s.value}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.label}</Typography>
                          <Typography variant="caption" color="text.secondary">{s.description}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Box mt={2}>
                  <Chip
                    label={`Current: ${availableSounds.find(s => s.value === form.providerNotificationSound)?.label || 'Default'}`}
                    sx={{ backgroundColor: '#e8f5f5', color: '#0d5959', fontWeight: 600 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Upload Custom Sound Card */}
          <Grid item xs={12}>
            <Card variant="outlined" sx={{ borderRadius: 2, border: '1px solid #0d595940' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: '#0d5959' }}>
                  🎵 Upload Custom Notification Sound (.mp3)
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Filename will be automatically sanitized (lowercase, alphanumeric, underscores, prefixed with "sound_").
                </Typography>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={8}>
                    <input
                      type="file"
                      accept=".mp3"
                      ref={soundInputRef}
                      disabled={soundUploading}
                      onChange={(e) => setSoundFile(e.target.files[0])}
                      style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Button
                      variant="contained"
                      color="secondary"
                      onClick={handleSoundUpload}
                      disabled={soundUploading || !soundFile}
                      fullWidth
                      startIcon={soundUploading ? <CircularProgress size={20} color="inherit" /> : null}
                    >
                      {soundUploading ? 'Uploading...' : 'Upload Sound'}
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={{ textAlign: 'right', p: 2, mt: 2 }}>
          {rolesAndPermission.global_settings_edit === true ||
            rolesAndPermission.accessAll === true ? (
            <>
              <Button
                variant="contained"
                color="primary"
                onClick={updateBanner}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          ) : (
            <></>
          )}
        </Box>
      </ParentCard>
      <ToastContainer />
    </PageContainer>
  );
};

export default AppBanners;
