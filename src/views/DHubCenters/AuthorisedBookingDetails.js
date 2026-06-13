import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  IconArrowLeft,
  IconBriefcase,
  IconCalendar,
  IconId,
  IconMapPin,
  IconPhone,
  IconUser,
  IconUsers,
} from '@tabler/icons-react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import { URLS } from 'src/Url';

const BCrumb = [
  { to: '/', title: 'Home' },
  { to: '/dhub-centers/autherised-bookings', title: 'Autherised Bookings' },
  { title: 'Booking Details' },
];

const STATUS_COLORS = {
  pending: 'warning',
  confirmed: 'info',
  assignToProvider: 'primary',
  acceptedByProvider: 'success',
  completed: 'success',
  cancelled: 'error',
};

const statusLabel = (status) => {
  if (status === 'assignToProvider') return 'Assigned';
  if (status === 'acceptedByProvider') return 'Accepted';
  return status || 'Pending';
};

const valueText = (value) => {
  if (value == null || value === '') return 'N/A';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(valueText).join(', ');
  if (typeof value === 'object') {
    return value.name || value.cityName || value.categoryName || value.address || value._id || 'N/A';
  }
  return String(value);
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? valueText(value) : date.toLocaleString('en-IN');
};

const DetailItem = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body1" fontWeight={600} sx={{ wordBreak: 'break-word' }}>
      {valueText(value)}
    </Typography>
  </Box>
);

const SectionCard = ({ icon, title, children }) => (
  <Card sx={{ height: '100%', borderRadius: 2 }}>
    <CardContent>
      <Stack direction="row" spacing={1.25} alignItems="center" mb={2}>
        {icon}
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
      </Stack>
      <Divider sx={{ mb: 2 }} />
      {children}
    </CardContent>
  </Card>
);

const AuthorisedBookingDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBooking = async () => {
      setLoading(true);
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || '';
        const res = await axios.get(`${URLS.GetAutherisedBookingById}${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) {
          setBooking(res.data.data);
        } else {
          toast.error(res.data.message || 'Failed to fetch booking');
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to fetch booking');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchBooking();
  }, [id]);

  if (loading) {
    return (
      <PageContainer title="Autherised Booking Details">
        <Box minHeight={360} display="flex" alignItems="center" justifyContent="center">
          <CircularProgress />
        </Box>
      </PageContainer>
    );
  }

  if (!booking) {
    return (
      <PageContainer title="Autherised Booking Details">
        <ToastContainer />
        <Box p={3}>
          <Button startIcon={<IconArrowLeft />} onClick={() => navigate(-1)} variant="outlined">
            Back
          </Button>
          <Typography mt={3} color="error">
            Booking not found
          </Typography>
        </Box>
      </PageContainer>
    );
  }

  const customerName =
    booking.customerName ||
    booking.userName ||
    `${booking.firstName || ''} ${booking.lastName || ''}`.trim() ||
    booking.name ||
    'N/A';
  const customerPhone = booking.phone || booking.customerPhone || booking.mobile || booking.contactNumber;
  const customerEmail = booking.email || booking.customerEmail;
  const address = booking.address || booking.customerAddress || booking.addressSnapshot || {};
  const assignedProviders = booking.assignedProviderSnapshots || [];

  return (
    <PageContainer title="Autherised Booking Details">
      <ToastContainer />
      <Breadcrumb title="Autherised Booking Details" items={BCrumb} />

      <Button startIcon={<IconArrowLeft />} onClick={() => navigate(-1)} sx={{ mb: 2 }} variant="outlined">
        Back to Bookings
      </Button>

      <Paper sx={{ p: 3, borderRadius: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={2}>
          <Box>
            <Typography variant="h4" fontWeight={800}>
              Booking #{booking.orderId || booking.bookingId || booking._id?.slice(-8).toUpperCase()}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Created on {formatDate(booking.logCreatedDate || booking.createdAt)}
            </Typography>
          </Box>
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
            <Chip
              label={statusLabel(booking.status)}
              color={STATUS_COLORS[booking.status] || 'info'}
              sx={{ textTransform: 'capitalize', fontWeight: 700 }}
            />
            {booking.statusTextMessage && <Chip label={booking.statusTextMessage} variant="outlined" />}
          </Stack>
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <SectionCard icon={<IconId size={22} color="#13deb9" />} title="Booking ID">
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><DetailItem label="Booking ID" value={booking._id} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Order ID" value={booking.orderId || booking.bookingId} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Status" value={statusLabel(booking.status)} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Updated On" value={formatDate(booking.logModifiedDate || booking.updatedAt)} /></Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={6}>
          <SectionCard icon={<IconBriefcase size={22} color="#13deb9" />} title="Booking Details">
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><DetailItem label="City" value={booking.cityName} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Category" value={booking.categoryName} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Brand" value={booking.brandName} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Service Type" value={booking.serviceType} /></Grid>
              <Grid item xs={12}><DetailItem label="Authorised Service" value={booking.authorisedServiceName} /></Grid>
              <Grid item xs={12}><DetailItem label="Description" value={booking.description} /></Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={6}>
          <SectionCard icon={<IconUser size={22} color="#13deb9" />} title="Customer Details">
            <Stack direction="row" spacing={2} alignItems="center" mb={2}>
              <Avatar sx={{ width: 54, height: 54 }}>{customerName.charAt(0) === 'N' ? 'C' : customerName.charAt(0)}</Avatar>
              <Box>
                <Typography variant="subtitle1" fontWeight={800}>{customerName}</Typography>
                <Typography variant="body2" color="text.secondary">{valueText(customerPhone)}</Typography>
              </Box>
            </Stack>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><DetailItem label="Phone" value={customerPhone} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Alternate Phone" value={booking.altPhone || booking.alternatePhone} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Email" value={customerEmail} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Customer ID" value={booking.userId || booking.customerId} /></Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={6}>
          <SectionCard icon={<IconMapPin size={22} color="#13deb9" />} title="Address Details">
            <Grid container spacing={2}>
              <Grid item xs={12}><DetailItem label="Address" value={address.address || booking.address} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Address Line 1" value={address.addressLineOne || booking.addressLineOne} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Address Line 2" value={address.addressLineTwo || booking.addressLineTwo} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Landmark" value={address.landmark || booking.landmark} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Pincode" value={address.pincode || booking.pincode} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="City" value={address.city || booking.cityName} /></Grid>
              <Grid item xs={12} sm={6}><DetailItem label="Location" value={booking.location || address.location} /></Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid item xs={12}>
          <SectionCard icon={<IconUsers size={22} color="#13deb9" />} title="Assigned Partners">
            {assignedProviders.length === 0 ? (
              <Typography color="text.secondary">No partner assigned yet.</Typography>
            ) : (
              <Grid container spacing={2}>
                {assignedProviders.map((provider) => {
                  const name = provider.businessName || `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || 'Partner';
                  return (
                    <Grid item xs={12} md={4} key={provider.providerId || provider._id || name}>
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar src={provider.image ? URLS.FileBase + provider.image : ''}>{name.charAt(0)}</Avatar>
                          <Box minWidth={0}>
                            <Typography fontWeight={800} noWrap>{name}</Typography>
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <IconPhone size={14} />
                              <Typography variant="body2" color="text.secondary" noWrap>{valueText(provider.phone)}</Typography>
                            </Stack>
                          </Box>
                        </Stack>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            )}
            <Divider sx={{ my: 2 }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
              <DetailItem label="Assigned Date" value={formatDate(booking.assignedDateTime)} />
              <DetailItem label="Assigned By" value={booking.assignedBy} />
            </Stack>
          </SectionCard>
        </Grid>

        <Grid item xs={12}>
          <SectionCard icon={<IconCalendar size={22} color="#13deb9" />} title="Timeline">
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
              <DetailItem label="Created" value={formatDate(booking.logCreatedDate || booking.createdAt)} />
              <DetailItem label="Modified" value={formatDate(booking.logModifiedDate || booking.updatedAt)} />
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>
    </PageContainer>
  );
};

export default AuthorisedBookingDetails;
