import React, { useEffect, useState, useCallback } from 'react';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Avatar,
  Stack,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Button,
  Divider,
  LinearProgress,
  Paper,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
} from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';
import Chart from 'react-apexcharts';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  IconUsers,
  IconCalendar,
  IconWallet,
  IconHeadset,
  IconBuildingStore,
  IconArrowUpRight,
  IconArrowDownRight,
  IconRefresh,
  IconEye,
  IconCurrencyRupee,
  IconActivity,
  IconAlertCircle,
  IconClock,
  IconCheck,
  IconTrendingUp,
  IconShield,
  IconSearch,
} from '@tabler/icons-react';
import { URLS } from '../../Url';
import TopCards from '../../components/dashboards/modern/TopCards';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const getToken = () => {
  try {
    return JSON.parse(localStorage.getItem('user'))?.token || '';
  } catch {
    return '';
  }
};
const authHdr = () => ({ Authorization: `Bearer ${getToken()}` });
const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const fmtRupee = (n) => `₹${fmt(n)}`;
const fmtTime = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

// ─── KPI Gradient Card ────────────────────────────────────────────────────────
const KpiCard = ({ title, value, sub, icon, gradient, badge, onClick }) => (
  <Card
    onClick={onClick}
    sx={{
      background: gradient,
      color: '#fff',
      cursor: onClick ? 'pointer' : 'default',
      borderRadius: 3,
      boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
      transition: 'transform 0.25s, box-shadow 0.25s',
      '&:hover': onClick
        ? { transform: 'translateY(-5px)', boxShadow: '0 20px 48px rgba(0,0,0,0.22)' }
        : {},
      height: '100%',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    {/* decorative circle */}
    <Box
      sx={{
        position: 'absolute',
        right: -24,
        top: -24,
        width: 96,
        height: 96,
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.08)',
      }}
    />
    <CardContent sx={{ p: 2.5, pb: '20px !important' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box flex={1} pr={1}>
          <Typography variant="caption" sx={{ opacity: 0.82, fontWeight: 600, letterSpacing: 0.5 }}>
            {title.toUpperCase()}
          </Typography>
          <Typography variant="h3" fontWeight={800} sx={{ fontSize: '1.75rem', lineHeight: 1.2, mt: 0.5 }}>
            {value}
          </Typography>
          {sub && (
            <Typography variant="caption" sx={{ opacity: 0.75, mt: 0.4, display: 'block' }}>
              {sub}
            </Typography>
          )}
        </Box>
        <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.22)', width: 48, height: 48, mt: 0.5 }}>
          {icon}
        </Avatar>
      </Stack>
      {badge !== undefined && (
        <Stack direction="row" alignItems="center" spacing={0.5} mt={1.5}>
          {badge >= 0 ? (
            <IconArrowUpRight size={15} />
          ) : (
            <IconArrowDownRight size={15} />
          )}
          <Typography variant="caption" fontWeight={700}>
            {Math.abs(badge)}% vs last month
          </Typography>
        </Stack>
      )}
    </CardContent>
  </Card>
);

// ─── Section Header ────────────────────────────────────────────────────────────
const SectionHead = ({ title, sub, action }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
    <Box>
      <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
        {title}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary">
          {sub}
        </Typography>
      )}
    </Box>
    {action && action}
  </Stack>
);

// ─── Status Chip ──────────────────────────────────────────────────────────────
const StatusChip = ({ status }) => {
  const map = {
    pending: { label: 'Pending', color: 'warning' },
    payment_pending: { label: 'Pay Pending', color: 'warning' },
    completed: { label: 'Completed', color: 'success' },
    cancelled: { label: 'Cancelled', color: 'error' },
    inprogress: { label: 'In Progress', color: 'info' },
    in_progress: { label: 'In Progress', color: 'info' },
    rescheduled: { label: 'Rescheduled', color: 'secondary' },
    missed: { label: 'Missed', color: 'error' },
    accepted: { label: 'Accepted', color: 'info' },
    confirmed: { label: 'Confirmed', color: 'success' },
  };
  const cfg = map[(status || '').toLowerCase()] || {
    label: status || 'Unknown',
    color: 'default',
  };
  return (
    <Chip
      label={cfg.label}
      color={cfg.color}
      size="small"
      sx={{ fontWeight: 700, fontSize: '0.68rem', height: 22 }}
    />
  );
};

// ─── Spinner Placeholder ───────────────────────────────────────────────────────
const Loading = ({ h = 160 }) => (
  <Box display="flex" justifyContent="center" alignItems="center" height={h}>
    <CircularProgress size={28} />
  </Box>
);

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Modern = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [range, setRange] = useState('daily');

  // ── State ──────────────────────────────────────────────────────────────────
  const [dashStats, setDashStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [finance, setFinance] = useState(null);
  const [support, setSupport] = useState(null);
  const [countries, setCountries] = useState([]);
  const [countrySearch, setCountrySearch] = useState('');

  const [loadingMain, setLoadingMain] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  const authData = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  }, []);

  const perm = authData?.rolesAndPermission?.[0];

  // ── Data Fetch ─────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    const headers = authHdr();
    setLoadingMain(true);
    setLoadingAnalytics(true);

    // Main stats + finance + support in parallel
    const [statsRes, financeRes, supportRes, countriesRes] = await Promise.allSettled([
      axios.get(URLS.Getdashboardcard),
      axios.get(URLS.GetFinanceOverview, { headers }),
      axios.get(URLS.SupportTicketsSummary, { headers }),
      axios.post(URLS.GetCountry, {}, { headers, params: { searchQuery: '' } }),
    ]);
    if (statsRes.status === 'fulfilled') {
      setDashStats(statsRes.value.data?.dashboardData || null);
    }
    if (financeRes.status === 'fulfilled') {
      setFinance(financeRes.value.data?.data || null);
    }
    if (supportRes.status === 'fulfilled') {
      setSupport(supportRes.value.data?.data || null);
    }
    if (countriesRes.status === 'fulfilled') {
      setCountries(countriesRes.value.data?.country || countriesRes.value.data?.data?.country || []);
    }
    setLoadingMain(false);

    // Analytics (bookings trend + top services + recent bookings)
    try {
      const res = await axios.get(URLS.GetBookingsAnalytics, {
        headers,
        params: { range },
      });
      if (res.data?.success) {
        setAnalytics(res.data.data || null);
      } else {
        setAnalytics(null);
      }
    } catch {
      setAnalytics(null);
    }
    setLoadingAnalytics(false);
    setLastUpdated(new Date());
  }, [range]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 90000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  // ── Derived Values ─────────────────────────────────────────────────────────
  const s1 = dashStats?.section1 || {};
  const s2 = dashStats?.section2 || {};
  const totalCustomers = s1.usersCount?.totalUsers || 0;
  const activeCustomers = s1.usersCount?.activeUsers || 0;
  const blockedCustomers = s1.usersCount?.blockedUsers || 0;

  const todayBookings = analytics?.overview?.todayBookings || 0;
  const totalBookings = analytics?.overview?.totalBookings || 0;
  const vpBookings = analytics?.overview?.verifiedPartner || 0;
  const proBookings = analytics?.overview?.professional || 0;
  const growthRate = analytics?.overview?.growthRate || 0;

  const totalRevenue = analytics?.overview?.revenue || 0;
  const bookingCollections = finance?.overview?.bookingCollections || 0;
  const bookingCollectionCount = finance?.overview?.bookingCollectionCount || 0;
  const monthRevenue = bookingCollections || totalRevenue;
  const todayRevenue = finance?.overview?.walletTopupAmount || 0;
  const allTimeRevenue = monthRevenue || totalRevenue;
  const walletBalance = (finance?.walletBalances || []).reduce(
    (sum, item) => sum + Number(item?.totalBalance || 0),
    0,
  );
  const adminWallet = finance?.walletBalances?.find?.((item) => item?._id === 'admin')?.totalBalance || 0;
  const pendingPayouts = finance?.overview?.pendingProviderWithdrawals || 0;

  const openTickets = support?.open || support?.stats?.open || 0;
  const inProgressTickets = support?.inProgress || support?.stats?.inProgress || 0;
  const resolvedTickets = support?.resolved || support?.stats?.resolved || 0;

  const activeVP = s2.activeVerifiedPartnerCount || 0;
  const inactiveVP = s2.inactiveVerifiedPartnerCount || 0;
  const blockedVP = s2.blockedVerifiedPartnerCount || 0;
  const activeSC = s2.activeNearByShopCount || 0;
  const inactiveSC = s2.inactiveNearByShopCount || 0;
  const blockedSC = s2.blockedNearByShopCount || 0;
  const activeSP = s2.activeServiceProviderCount || 0;
  const inactiveSP = s2.inactiveServiceProviderCount || 0;

  const totalVP = activeVP + inactiveVP + blockedVP;
  const totalSC = activeSC + inactiveSC + blockedSC;
  const totalSP = s2.serviceproviderCount || 0;
  const totalProviders = totalSP;

  // Chart data
  const statusCounts = analytics?.statusCounts || {};
  const trendData = analytics?.chartData?.bookingsTrend || [];
  const revenueData = analytics?.chartData?.revenueData || [];
  const statusDistrib = analytics?.chartData?.statusDistribution || [];

  const trendLabels =
    range === 'daily'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : range === 'weekly'
      ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const paddedTrend = trendLabels.map((_, i) => trendData[i] || 0);
  const paddedRevenue = trendLabels.map((_, i) => revenueData[i] || 0);
  const filteredCountries = countries.filter((c) => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return true;
    return [c?.name, c?.countryCode, c?.currencyName, c?.status]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const countryColumns = [
    { key: 'countryCode', label: 'Country Code' },
    { key: 'name', label: 'Country Name' },
    { key: 'currencyName', label: 'Currency Name' },
    { key: 'status', label: 'Status' },
  ].filter((col) => countries.some((row) => row?.[col.key] !== undefined && row?.[col.key] !== null && String(row[col.key]).trim() !== ''));

  const donutSeries = [vpBookings || 1, proBookings || 0, totalSC || 0];
  const hasDonut = vpBookings > 0 || proBookings > 0 || totalSC > 0;

  const statusBars = [
    { label: 'Pending', value: statusCounts.pending || 0, color: theme.palette.warning.main },
    { label: 'In Progress', value: statusCounts.inProgress || 0, color: theme.palette.info.main },
    { label: 'Completed', value: statusCounts.completed || 0, color: theme.palette.success.main },
    { label: 'Cancelled', value: statusCounts.cancelled || 0, color: theme.palette.error.main },
    { label: 'Rescheduled', value: statusCounts.rescheduled || 0, color: theme.palette.secondary.main },
  ];
  const statusTotal = statusBars.reduce((a, b) => a + b.value, 0) || 1;

  // ── Gradients — primary for most, warning only when tickets need attention ──
  const pd = theme.palette.primary.dark;
  const pm = theme.palette.primary.main;
  const BASE = `linear-gradient(135deg, ${pd} 0%, ${pm} 100%)`;
  const WARN = `linear-gradient(135deg, ${theme.palette.warning.dark} 0%, ${theme.palette.warning.main} 100%)`;
  const G = {
    customers: BASE,
    bookings:  BASE,
    revenue:   BASE,
    providers: BASE,
    tickets:   openTickets > 15 ? WARN : BASE,
    wallet:    BASE,
  };

  // Permission guard
  if (!(perm?.state_edit === true || perm?.accessAll === true)) {
    return null;
  }

  return (
    <Box>
      {/* ── Welcome Banner ──────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
          borderRadius: 3,
          p: { xs: 2.5, md: 3.5 },
          mb: 3,
          color: '#fff',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* bg blobs */}
        {[
          { right: -50, top: -50, size: 200 },
          { right: 100, bottom: -60, size: 150 },
          { left: -30, bottom: -40, size: 120 },
        ].map((b, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              right: b.right,
              top: b.top,
              left: b.left,
              bottom: b.bottom,
              width: b.size,
              height: b.size,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.06)',
            }}
          />
        ))}

        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2} position="relative">
          <Box>
            <Typography variant="h4" fontWeight={800} lineHeight={1.2}>
              Welcome back, {authData?.name || authData?.email?.split('@')[0] || 'Admin'} 👋
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.82, mt: 0.5 }}>
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.6 }}>
              Last synced: {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {/* Quick action chips */}
            {[
              { label: 'Bookings', path: '/bookings/dashboard' },
              { label: 'Payments', path: '/payments/overview' },
              { label: 'Support', path: '/support-management/dashboard' },
            ].map((q) => (
              <Chip
                key={q.label}
                label={q.label}
                onClick={() => navigate(q.path)}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.18)',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.3)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
                  display: { xs: 'none', md: 'flex' },
                }}
                size="small"
              />
            ))}
            <Tooltip title="Refresh Dashboard">
              <IconButton
                onClick={fetchAll}
                size="small"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.18)',
                  color: '#fff',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
                  border: '1px solid rgba(255,255,255,0.3)',
                }}
              >
                <IconRefresh size={18} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      {/* ── TopCards (platform-wide counts) ───────────────────────────────── */}
      <Box mb={3}>
        <TopCards />
      </Box>

      {/* ── KPI Summary Row ────────────────────────────────────────────────── */}
      {loadingMain ? (
        <Loading h={140} />
      ) : (
        <Grid container spacing={2.5} mb={3}>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KpiCard
              title="Total Customers"
              value={fmt(totalCustomers)}
              sub={`Active: ${fmt(activeCustomers)}  •  Blocked: ${fmt(blockedCustomers)}`}
              icon={<IconUsers size={24} color="#fff" />}
              gradient={G.customers}
              badge={growthRate}
              onClick={() => navigate('/users')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KpiCard
              title="Today's Bookings"
              value={fmt(todayBookings)}
              sub={`Total: ${fmt(totalBookings)}`}
              icon={<IconCalendar size={24} color="#fff" />}
              gradient={G.bookings}
              onClick={() => navigate('/bookings/dashboard')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KpiCard
              title="Total Providers"
              value={fmt(totalProviders)}
              sub={`VP: ${fmt(activeVP)}  •  SC: ${fmt(activeSC)}`}
              icon={<IconBuildingStore size={24} color="#fff" />}
              gradient={G.providers}
              onClick={() => navigate('/providers')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KpiCard
              title="Open Tickets"
              value={fmt(openTickets)}
              sub={`In Progress: ${fmt(inProgressTickets)}`}
              icon={<IconHeadset size={24} color="#fff" />}
              gradient={G.tickets}
              onClick={() => navigate('/support-management/dashboard')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <KpiCard
              title="Wallet Balance"
              value={fmtRupee(walletBalance)}
              sub={`Pending Payouts: ${fmtRupee(pendingPayouts)}`}
              icon={<IconWallet size={24} color="#fff" />}
              gradient={G.wallet}
              onClick={() => navigate('/payments/wallet-ledger')}
            />
          </Grid>
        </Grid>
      )}

      {/* ── Bookings Trend + Distribution ──────────────────────────────────── */}
      <Grid container spacing={2.5} mb={3}>
        {/* Trend Chart */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Bookings Trend"
                sub="Verified Partner & Professional orders over time"
                action={
                  <Stack direction="row" spacing={0.5}>
                    {[
                      { key: 'daily', label: '7D' },
                      { key: 'weekly', label: '4W' },
                      { key: 'monthly', label: '12M' },
                    ].map((r) => (
                      <Button
                        key={r.key}
                        size="small"
                        variant={range === r.key ? 'contained' : 'outlined'}
                        onClick={() => setRange(r.key)}
                        sx={{ minWidth: 42, px: 1.2, fontSize: '0.72rem', py: 0.4 }}
                      >
                        {r.label}
                      </Button>
                    ))}
                  </Stack>
                }
              />
              {loadingAnalytics ? (
                <Loading h={280} />
              ) : (
                <Chart
                  options={{
                    chart: {
                      type: 'area',
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      foreColor: theme.palette.mode === 'dark' ? '#9e9e9e' : '#555',
                      toolbar: { show: false },
                      animations: { enabled: true, speed: 350 },
                      sparkline: { enabled: false },
                    },
                    colors: [theme.palette.primary.main, theme.palette.secondary.main],
                    fill: {
                      type: 'gradient',
                      gradient: {
                        shadeIntensity: 1,
                        opacityFrom: 0.38,
                        opacityTo: 0.04,
                        stops: [0, 100],
                      },
                    },
                    stroke: { curve: 'smooth', width: 2.5 },
                    xaxis: {
                      categories: trendLabels,
                      axisBorder: { show: false },
                      axisTicks: { show: false },
                      labels: { style: { fontSize: '11px' } },
                    },
                    yaxis: {
                      labels: { formatter: (v) => fmt(v) },
                      min: 0,
                    },
                    grid: {
                      borderColor: alpha(theme.palette.divider, 0.6),
                      strokeDashArray: 4,
                      xaxis: { lines: { show: false } },
                    },
                    legend: {
                      show: true,
                      position: 'top',
                      horizontalAlign: 'right',
                    },
                    tooltip: {
                      theme: theme.palette.mode,
                      y: { formatter: (v) => `${fmt(v)} bookings` },
                    },
                    dataLabels: { enabled: false },
                    markers: { size: 0, hover: { size: 5 } },
                  }}
                  series={[
                    { name: 'Verified Partner', data: paddedTrend },
                    { name: 'Professional', data: paddedRevenue },
                  ]}
                  type="area"
                  height={285}
                />
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Booking Type Donut */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead title="Booking Split" sub="By provider category" />
              {loadingAnalytics ? (
                <Loading h={260} />
              ) : !hasDonut ? (
                <Box display="flex" justifyContent="center" alignItems="center" height={240}>
                  <Typography variant="body2" color="text.secondary">
                    No booking data yet
                  </Typography>
                </Box>
              ) : (
                <>
                  <Chart
                    options={{
                      chart: {
                        type: 'donut',
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                        animations: { enabled: true },
                      },
                      labels: ['Verified Partner', 'Professional', 'Service Center'],
                      colors: [
                        theme.palette.primary.main,
                        theme.palette.secondary.main,
                        theme.palette.success.main,
                      ],
                      legend: { show: false },
                      dataLabels: { enabled: false },
                      stroke: { show: false },
                      plotOptions: {
                        pie: {
                          donut: {
                            size: '72%',
                            labels: {
                              show: true,
                              total: {
                                show: true,
                                label: 'Total',
                                fontSize: '15px',
                                fontWeight: 700,
                                color: theme.palette.text.primary,
                                formatter: () =>
                                  fmt(donutSeries.reduce((a, b) => a + b, 0)),
                              },
                              value: {
                                fontSize: '22px',
                                fontWeight: 800,
                                color: theme.palette.text.primary,
                              },
                            },
                          },
                        },
                      },
                      tooltip: { y: { formatter: (v) => `${fmt(v)} bookings` } },
                    }}
                    series={donutSeries}
                    type="donut"
                    height={200}
                  />
                  <Stack spacing={1.2} mt={2}>
                    {[
                      {
                        label: 'Verified Partner',
                        value: vpBookings,
                        color: theme.palette.primary.main,
                      },
                      {
                        label: 'Professional',
                        value: proBookings,
                        color: theme.palette.secondary.main,
                      },
                      {
                        label: 'Service Center',
                        value: totalSC,
                        color: theme.palette.success.main,
                      },
                    ].map((item, i) => (
                      <Stack
                        key={i}
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: item.color,
                              flexShrink: 0,
                            }}
                          />
                          <Typography variant="body2" color="text.secondary">
                            {item.label}
                          </Typography>
                        </Stack>
                        <Typography variant="body2" fontWeight={700}>
                          {fmt(item.value)}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Finance + Support + Wallet Row ─────────────────────────────────── */}
      <Grid container spacing={2.5} mb={3}>
        {/* Revenue Overview */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Revenue Overview"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/payments/overview')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    View
                  </Button>
                }
              />
              {loadingMain ? (
                <Loading h={130} />
              ) : (
                <Stack spacing={2.5}>
                  {[
                    {
                      label: 'Wallet Top-ups',
                      value: fmtRupee(todayRevenue),
                      color: theme.palette.success.main,
                      icon: <IconActivity size={17} />,
                    },
                    {
                      label: 'Booking Collections',
                      value: fmtRupee(monthRevenue),
                      color: theme.palette.primary.main,
                      icon: <IconCalendar size={17} />,
                    },
                    {
                      label: 'Range Revenue',
                      value: fmtRupee(allTimeRevenue),
                      color: theme.palette.secondary.main,
                      icon: <IconTrendingUp size={17} />,
                    },
                  ].map((item, i) => (
                    <React.Fragment key={i}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Stack direction="row" alignItems="center" spacing={1.2}>
                          <Avatar
                            sx={{
                              bgcolor: alpha(item.color, 0.1),
                              color: item.color,
                              width: 34,
                              height: 34,
                            }}
                          >
                            {item.icon}
                          </Avatar>
                          <Typography variant="body2" color="text.secondary">
                            {item.label}
                          </Typography>
                        </Stack>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          color={item.color}
                        >
                          {item.value}
                        </Typography>
                      </Stack>
                      {i < 2 && <Divider />}
                    </React.Fragment>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Support Tickets */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Support Tickets"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/support-management/dashboard')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    View
                  </Button>
                }
              />
              {loadingMain ? (
                <Loading h={130} />
              ) : (
                <Stack spacing={2}>
                  {[
                    {
                      label: 'Open',
                      value: openTickets,
                      color: theme.palette.error.main,
                      icon: <IconAlertCircle size={17} />,
                      desc: 'Needs attention',
                    },
                    {
                      label: 'In Progress',
                      value: inProgressTickets,
                      color: theme.palette.warning.main,
                      icon: <IconClock size={17} />,
                      desc: 'Being resolved',
                    },
                    {
                      label: 'Resolved',
                      value: resolvedTickets,
                      color: theme.palette.success.main,
                      icon: <IconCheck size={17} />,
                      desc: 'Closed tickets',
                    },
                  ].map((item, i) => (
                    <Stack
                      key={i}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Avatar
                          sx={{
                            bgcolor: alpha(item.color, 0.1),
                            color: item.color,
                            width: 36,
                            height: 36,
                          }}
                        >
                          {item.icon}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {item.label}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {item.desc}
                          </Typography>
                        </Box>
                      </Stack>
                      <Chip
                        label={fmt(item.value)}
                        size="small"
                        sx={{
                          bgcolor: alpha(item.color, 0.1),
                          color: item.color,
                          fontWeight: 800,
                          minWidth: 44,
                          fontSize: '0.78rem',
                        }}
                      />
                    </Stack>
                  ))}
                  {support === null && (
                    <Alert severity="info" sx={{ py: 0.5, fontSize: '0.72rem', mt: 1 }}>
                      Support API not responding
                    </Alert>
                  )}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Wallet Overview */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Wallet Overview"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/payments/wallet-ledger')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    View
                  </Button>
                }
              />
              {loadingMain ? (
                <Loading h={130} />
              ) : (
                <Stack spacing={2.5}>
                  {[
                    {
                      label: 'User Wallets Total',
                      value: fmtRupee(walletBalance),
                      color: theme.palette.primary.main,
                      icon: <IconUsers size={17} />,
                    },
                    {
                      label: 'Admin Earnings',
                      value: fmtRupee(adminWallet),
                      color: theme.palette.success.main,
                      icon: <IconShield size={17} />,
                    },
                    {
                      label: 'Pending Payouts',
                      value: fmtRupee(pendingPayouts),
                      color: theme.palette.warning.main,
                      icon: <IconClock size={17} />,
                    },
                  ].map((item, i) => (
                    <React.Fragment key={i}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Stack direction="row" alignItems="center" spacing={1.2}>
                          <Avatar
                            sx={{
                              bgcolor: alpha(item.color, 0.1),
                              color: item.color,
                              width: 34,
                              height: 34,
                            }}
                          >
                            {item.icon}
                          </Avatar>
                          <Typography variant="body2" color="text.secondary">
                            {item.label}
                          </Typography>
                        </Stack>
                        <Typography variant="subtitle2" fontWeight={700} color={item.color}>
                          {item.value}
                        </Typography>
                      </Stack>
                      {i < 2 && <Divider />}
                    </React.Fragment>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Booking Status Bars + Provider Network ─────────────────────────── */}
      <Grid container spacing={2.5} mb={3}>
        {/* Overall Status Distribution */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Booking Status Distribution"
                sub="All orders combined"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/bookings/dashboard')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    Details
                  </Button>
                }
              />
              {loadingAnalytics ? (
                <Loading h={180} />
              ) : (
                <Stack spacing={1.8}>
                  {statusBars.map((item, i) => {
                    const pct = Math.round((item.value / statusTotal) * 100);
                    return (
                      <Box key={i}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          mb={0.5}
                        >
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: item.color,
                              }}
                            />
                            <Typography variant="body2" color="text.secondary">
                              {item.label}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2" fontWeight={700}>
                              {fmt(item.value)}
                            </Typography>
                            <Typography variant="caption" color="text.disabled">
                              {pct}%
                            </Typography>
                          </Stack>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            bgcolor: alpha(item.color, 0.12),
                            '& .MuiLinearProgress-bar': {
                              bgcolor: item.color,
                              borderRadius: 4,
                            },
                          }}
                        />
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Provider Network Card */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Provider Network"
                sub="Platform partner breakdown"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/providers')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    View All
                  </Button>
                }
              />
              {loadingMain ? (
                <Loading h={180} />
              ) : (
                <Stack spacing={2.2}>
                  {[
                    {
                      label: 'Service Providers',
                      total: totalSP,
                      active: activeSP,
                      inactive: inactiveSP,
                      color: theme.palette.primary.main,
                      path: '/all-providers',
                    },
                    {
                      label: 'Verified Partners',
                      total: totalVP,
                      active: activeVP,
                      inactive: inactiveVP + blockedVP,
                      color: theme.palette.success.main,
                      path: '/providers',
                    },
                    {
                      label: 'Service Centers',
                      total: totalSC,
                      active: activeSC,
                      inactive: inactiveSC + blockedSC,
                      color: theme.palette.info.main,
                      path: '/providers',
                    },
                  ].map((item, i) => (
                    <Box key={i}>
                      <Stack direction="row" justifyContent="space-between" mb={0.6}>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{ cursor: 'pointer', '&:hover': { color: item.color } }}
                          onClick={() => navigate(item.path)}
                        >
                          {item.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {fmt(item.total)} total
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.8} mb={0.7}>
                        <Chip
                          label={`${fmt(item.active)} active`}
                          size="small"
                          sx={{
                            bgcolor: alpha(theme.palette.success.main, 0.1),
                            color: theme.palette.success.dark,
                            fontSize: '0.68rem',
                            height: 20,
                            fontWeight: 600,
                          }}
                        />
                        <Chip
                          label={`${fmt(item.inactive)} inactive`}
                          size="small"
                          sx={{
                            bgcolor: alpha(theme.palette.warning.main, 0.1),
                            color: theme.palette.warning.dark,
                            fontSize: '0.68rem',
                            height: 20,
                            fontWeight: 600,
                          }}
                        />
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={item.total > 0 ? (item.active / item.total) * 100 : 0}
                        sx={{
                          height: 7,
                          borderRadius: 4,
                          bgcolor: alpha(item.color, 0.12),
                          '& .MuiLinearProgress-bar': {
                            bgcolor: item.color,
                            borderRadius: 4,
                          },
                        }}
                      />
                      {i < 2 && <Divider sx={{ mt: 1.6 }} />}
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ── Platform Revenue Bar Chart ──────────────────────────────────────── */}
      <Grid container spacing={2.5} mb={2}>
        <Grid size={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
            <CardContent sx={{ p: 3 }}>
              <SectionHead
                title="Revenue Trend"
                sub="Platform earnings over the selected period"
                action={
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => navigate('/payments/overview')}
                    endIcon={<IconEye size={14} />}
                    sx={{ fontSize: '0.72rem' }}
                  >
                    Finance Details
                  </Button>
                }
              />
              {loadingAnalytics ? (
                <Loading h={180} />
              ) : (
                <Chart
                  options={{
                    chart: {
                      type: 'bar',
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      foreColor: theme.palette.mode === 'dark' ? '#9e9e9e' : '#555',
                      toolbar: { show: false },
                      animations: { enabled: true, speed: 350 },
                    },
                    colors: [theme.palette.primary.main],
                    plotOptions: {
                      bar: {
                        borderRadius: 6,
                        columnWidth: '45%',
                        distributed: false,
                      },
                    },
                    xaxis: {
                      categories: trendLabels,
                      axisBorder: { show: false },
                      axisTicks: { show: false },
                      labels: { style: { fontSize: '11px' } },
                    },
                    yaxis: {
                      labels: { formatter: (v) => fmtRupee(v) },
                    },
                    grid: {
                      borderColor: alpha(theme.palette.divider, 0.6),
                      strokeDashArray: 4,
                      xaxis: { lines: { show: false } },
                    },
                    dataLabels: { enabled: false },
                    tooltip: {
                      theme: theme.palette.mode,
                      y: { formatter: (v) => fmtRupee(v) },
                    },
                    fill: {
                      type: 'gradient',
                      gradient: {
                        shade: 'light',
                        type: 'vertical',
                        opacityFrom: 0.95,
                        opacityTo: 0.6,
                        stops: [0, 100],
                      },
                    },
                  }}
                  series={[{ name: 'Revenue', data: paddedRevenue }]}
                  type="bar"
                  height={180}
                />
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card
        sx={{
          borderRadius: 3,
          boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
          mb: 2,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
            mb={2}
          >
            <Box>
              <Typography variant="overline" color="primary.main" sx={{ letterSpacing: 1.5 }}>
                Locations Management
              </Typography>
              <Typography variant="h5" fontWeight={800} lineHeight={1.15}>
                Country List
              </Typography>
            </Box>

            <TextField
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Search by country, code, currency"
              size="small"
              sx={{ minWidth: { xs: '100%', md: 280 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={16} />
                  </InputAdornment>
                ),
              }}
            />
          </Stack>

          <Box sx={{ borderTop: `1px solid ${alpha(theme.palette.divider, 0.7)}`, pt: 2 }}>
            {filteredCountries.length === 0 ? (
              <Box display="flex" alignItems="center" justifyContent="center" minHeight={120}>
                <Typography variant="body2" color="text.secondary">
                  No country data available
                </Typography>
              </Box>
            ) : (
              <TableContainer sx={{ borderRadius: 3, border: `1px solid ${alpha(theme.palette.divider, 0.5)}` }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, color: 'text.secondary' }}>S. No</TableCell>
                      {countryColumns.map((col) => (
                        <TableCell key={col.key} sx={{ fontWeight: 800, color: 'text.secondary' }}>
                          {col.label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredCountries.map((row, index) => (
                      <TableRow key={row._id || index} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{index + 1}</TableCell>
                        {countryColumns.map((col) => (
                          <TableCell key={col.key}>
                            {col.key === 'status' ? (
                              <Chip
                                label={String(row?.[col.key] || '—').charAt(0).toUpperCase() + String(row?.[col.key] || '—').slice(1)}
                                size="small"
                                color={String(row?.[col.key] || '').toLowerCase() === 'active' ? 'success' : 'default'}
                                sx={{ fontWeight: 700 }}
                              />
                            ) : (
                              row?.[col.key] || '—'
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Modern;


