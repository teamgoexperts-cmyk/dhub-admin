import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Card, CardContent, Typography, CircularProgress, Alert,
  Stack, LinearProgress, Collapse, IconButton, Tooltip, Chip,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { useTheme, alpha } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  IconChevronDown, IconChevronUp, IconX,
  IconCalendar, IconClock, IconCheck, IconBan,
  IconRefresh, IconBriefcase, IconUsers, IconStar,
  IconListDetails, IconCategory, IconMapPin, IconHierarchy,
  IconUserExclamation, IconDiscountCheck, IconBuildingStore,
  IconTicket, IconLifebuoy,
} from '@tabler/icons-react';
import { URLS } from '../../../Url';

import iconServices from '../../../assets/images/svgs/icon-briefcase.svg';
import iconProducts from '../../../assets/images/svgs/categories.png';
import iconProviders from '../../../assets/images/svgs/employee.png';
import iconStores from '../../../assets/images/svgs/online-store.png';
import iconlocation from '../../../assets/images/svgs/location.png';
import accesscontrol from '../../../assets/images/svgs/access-control.png';
import customer from '../../../assets/images/svgs/customer.png';
import customerreview from '../../../assets/images/svgs/customer-review.png';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const fmtRupee = (n) => `₹${fmt(n)}`;
const getToken = () => { try { return JSON.parse(localStorage.getItem('user'))?.token || ''; } catch { return ''; } };
const authHdr = () => ({ Authorization: `Bearer ${getToken()}` });

const DOT = { active: '#22c55e', inactive: '#f59e0b', blocked: '#ef4444', neutral: '#94a3b8' };
const dotFor = (l) => {
  const s = l.toLowerCase();
  if (s === 'active') return DOT.active;
  if (s === 'inactive') return DOT.inactive;
  if (s === 'blocked') return DOT.blocked;
  return DOT.neutral;
};

// ─── Section Header ───────────────────────────────────────────────────────────
const SectionHeader = ({ label }) => (
  <Stack direction="row" alignItems="center" spacing={1.2} mb={2}>
    <Box sx={{ width: 4, height: 18, borderRadius: 1, bgcolor: 'primary.main' }} />
    <Typography variant="subtitle1" fontWeight={700} color="text.primary">{label}</Typography>
  </Stack>
);

// ─── Mini Sub-Stat Card ───────────────────────────────────────────────────────
const MiniCard = ({ label, value, icon, color, onClick }) => {
  const theme = useTheme();
  const c = color || theme.palette.primary.main;
  return (
    <Card
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: 2,
        border: `1px solid ${alpha(c, 0.25)}`,
        bgcolor: alpha(c, 0.06),
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.18s, box-shadow 0.18s',
        height: '100%',
        '&:hover': onClick ? { transform: 'translateY(-2px)', boxShadow: `0 6px 18px ${alpha(c, 0.18)}` } : {},
      }}
    >
      <CardContent sx={{ p: 1.75, pb: '14px !important', height: '100%' }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={0.4}>
          <Box sx={{ color: c, display: 'flex', alignItems: 'center' }}>{icon}</Box>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>
            {label}
          </Typography>
        </Stack>
        <Typography variant="h6" fontWeight={800} sx={{ color: c, fontSize: '1.15rem', lineHeight: 1 }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
};

// ─── Expanded Panel ───────────────────────────────────────────────────────────
const ExpandedPanel = ({ title, subStats, loading, onClose, navigate }) => {
  const theme = useTheme();
  const accent = theme.palette.primary.main;

  if (loading) {
    return (
      <Box display="flex" alignItems="center" gap={1.5} py={2.5} px={2}>
        <CircularProgress size={20} />
        <Typography variant="body2" color="text.secondary">Loading details…</Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        border: `1px solid ${alpha(accent, 0.22)}`,
        borderRadius: 2.5,
        bgcolor: theme.palette.mode === 'dark' ? alpha(accent, 0.05) : alpha(accent, 0.03),
        p: 2,
        position: 'relative',
      }}
    >
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.8}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Box sx={{ width: 3, height: 16, borderRadius: 1, bgcolor: accent }} />
          <Typography variant="subtitle2" fontWeight={700} color="text.primary">
            {title} — Detailed Breakdown
          </Typography>
        </Stack>
        <Tooltip title="Collapse">
          <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
            <IconX size={16} />
          </IconButton>
        </Tooltip>
      </Stack>

      {/* Responsive mini-cards grid */}
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        {subStats.map((s, i) => (
          <MiniCard
            key={i}
            label={s.label}
            value={s.value}
            icon={s.icon}
            color={s.color}
            onClick={s.path ? () => navigate(s.path) : undefined}
          />
        ))}
      </Box>
    </Box>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ card, stats, onClick, isActive, expandable }) => {
  const theme = useTheme();
  const accent = theme.palette.primary.main;

  const displayValue = card.getValue ? card.getValue(stats) : stats?.[card.key] ?? 0;

  const getVal = (key) =>
    stats?.section1?.totalLocations?.[key] ||
    stats?.section1?.usersCount?.[key] ||
    stats?.section2?.[key] ||
    stats?.section3?.[key] ||
    stats?.section1?.[key] ||
    stats?.support?.[key] ||
    0;

  const activeBreakdown = card.statusBreakdown?.find((s) => s.label === 'Active');
  const activeVal = activeBreakdown ? getVal(activeBreakdown.key) : null;
  const activePct = activeVal !== null && displayValue > 0 ? Math.round((activeVal / displayValue) * 100) : null;

  return (
    <Card
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: 2.5,
        border: `1px solid ${isActive ? alpha(accent, 0.7) : alpha(accent, 0.32)}`,
        borderTop: `3px solid ${accent}`,
        bgcolor: isActive
          ? alpha(accent, 0.13)
          : theme.palette.mode === 'dark' ? alpha(accent, 0.09) : theme.palette.background.paper,
        boxShadow: isActive
          ? `0 0 0 2px ${alpha(accent, 0.25)}, 0 4px 20px ${alpha(accent, 0.2)}`
          : `0 2px 12px ${alpha(accent, 0.12)}`,
        transition: 'all 0.2s',
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': onClick ? { transform: 'translateY(-3px)', boxShadow: `0 10px 28px ${alpha(accent, 0.22)}` } : {},
        height: '100%',
        minHeight: 210,
      }}
    >
      <CardContent
        sx={{
          p: 2,
          pb: '18px !important',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {card.layout === 'featured' ? (
          <>
            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1.5}>
              <Box
                sx={{
                  width: 50,
                  height: 50,
                  borderRadius: 2.5,
                  flexShrink: 0,
                  background: `linear-gradient(135deg, ${accent} 0%, ${alpha(accent, 0.65)} 100%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 4px 12px ${alpha(accent, 0.4)}`,
                }}
              >
                {card.iconNode ? (
                  card.iconNode
                ) : (
                  <img src={card.icon} alt={card.title} width={24} height={24} style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                )}
              </Box>
              <Stack alignItems="flex-end" spacing={0.5}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {card.title}
                </Typography>
                {expandable && (
                  <Box sx={{ color: accent, display: 'flex', alignItems: 'center' }}>
                    {isActive ? <IconChevronUp size={15} /> : <IconChevronDown size={15} />}
                  </Box>
                )}
              </Stack>
            </Stack>

            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                py: 2,
              }}
            >
              <Typography variant="overline" sx={{ color: 'text.secondary', letterSpacing: 1.2 }}>
                Configured items
              </Typography>
              <Typography variant="h3" fontWeight={900} sx={{ color: accent, lineHeight: 1, mt: 0.75 }}>
                {fmt(displayValue)}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                Ready across the professional services stack
              </Typography>
            </Box>

            <Box
              sx={{
                mt: 'auto',
                p: 1.25,
                borderRadius: 2,
                bgcolor: alpha(accent, 0.07),
                border: `1px solid ${alpha(accent, 0.18)}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Stack spacing={0.1}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.66rem' }}>
                  {card.footerLabel || 'Coverage'}
                </Typography>
                <Typography variant="caption" fontWeight={700} sx={{ color: accent }}>
                  {card.featuredNote || 'Active and ready'}
                </Typography>
              </Stack>
              <Typography variant="caption" fontWeight={800} sx={{ color: accent, alignSelf: 'center' }}>
                {card.footerValue || '100%'}
              </Typography>
            </Box>
          </>
        ) : (
          <>
            <Stack direction="row" alignItems="flex-start" spacing={1.5}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  flexShrink: 0,
                  background: `linear-gradient(135deg, ${accent} 0%, ${alpha(accent, 0.65)} 100%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 4px 12px ${alpha(accent, 0.4)}`,
                }}
              >
                {card.iconNode ? (
                  card.iconNode
                ) : (
                  <img src={card.icon} alt={card.title} width={22} height={22} style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                )}
              </Box>

              <Box flex={1} minWidth={0}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {card.title}
                  </Typography>
                  {expandable && (
                    <Box sx={{ color: accent, display: 'flex', alignItems: 'center' }}>
                      {isActive ? <IconChevronUp size={15} /> : <IconChevronDown size={15} />}
                    </Box>
                  )}
                </Stack>
                <Typography variant="h5" fontWeight={800} sx={{ color: accent, lineHeight: 1.1, mt: 0.2 }}>
                  {fmt(displayValue)}
                </Typography>
              </Box>
            </Stack>

            {activePct !== null && (
              <Box mt={1.5}>
                <Stack direction="row" justifyContent="space-between" mb={0.4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>Active rate</Typography>
                  <Typography variant="caption" fontWeight={700} color={accent}>{activePct}%</Typography>
                </Stack>
                <LinearProgress
                  variant="determinate" value={activePct}
                  sx={{ height: 4, borderRadius: 2, bgcolor: alpha(accent, 0.1), '& .MuiLinearProgress-bar': { bgcolor: accent, borderRadius: 2 } }}
                />
              </Box>
            )}

            {card.statusBreakdown && (
              <Stack direction="row" flexWrap="wrap" gap={0.8} mt={activePct !== null ? 1.2 : 1.5}>
                {card.statusBreakdown.map((s, i) => (
                  <Stack key={i} direction="row" alignItems="center" spacing={0.5}>
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: dotFor(s.label), flexShrink: 0 }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', fontWeight: 600 }}>
                      {s.label}: {fmt(getVal(s.key))}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

// ─── TopCards ─────────────────────────────────────────────────────────────────
const TopCards = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const accent = theme.palette.primary.main;

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedCard, setExpandedCard] = useState(null); // 'vp' | 'sc' | 'ps' | null
  const [vpStats, setVpStats] = useState(null);
  const [scStats, setScStats] = useState(null);
  const [supportStats, setSupportStats] = useState(null);
  const [loadingExpanded, setLoadingExpanded] = useState(false);

  // ── Main card configs ────────────────────────────────────────────────────
  const mainDashboardCards = [
    {
      key: 'servicesCount', title: 'Main Services', iconNode: <IconCategory size={22} color="#fff" />, path: '/services/service',
      statusBreakdown: [{ label: 'Active', key: 'activeServicesCount' }, { label: 'Inactive', key: 'inactiveProviderCount' }],
      getValue: (d) => d?.section1?.servicesCount ?? 0,
    },
    {
      key: 'totalLocations', title: 'Total Locations', iconNode: <IconMapPin size={22} color="#fff" />, path: '/locations/city',
      statusBreakdown: [{ label: 'Countries', key: 'countries' }, { label: 'States', key: 'states' }, { label: 'Cities', key: 'cities' }],
      getValue: (d) => (d?.section1?.totalLocations?.countries || 0) + (d?.section1?.totalLocations?.states || 0) + (d?.section1?.totalLocations?.cities || 0) + (d?.section1?.totalLocations?.zones || 0),
    },
    {
      key: 'usersCount', title: 'Total Users / Customers', iconNode: <IconUsers size={22} color="#fff" />, path: '/users',
      statusBreakdown: [{ label: 'Active', key: 'activeUsers' }, { label: 'Inactive', key: 'inactiveUsers' }, { label: 'Blocked', key: 'blockedUsers' }],
      getValue: (d) => d?.section1?.usersCount?.totalUsers ?? 0,
    },
    {
      key: 'departmentRoles', title: 'Departments / Roles', iconNode: <IconHierarchy size={22} color="#fff" />, path: '/access-control/roles',
      statusBreakdown: [{ label: 'Departments', key: 'departmentsCount' }, { label: 'Roles', key: 'rolesCount' }],
      getValue: (d) => (d?.section1?.departmentsCount || 0) + (d?.section1?.rolesCount || 0),
    },
  ];

  const applianceServicesCards = [
    {
      key: 'serviceproviderCount', title: 'Service Providers', iconNode: <IconUserExclamation size={22} color="#fff" />, path: '/all-providers',
      statusBreakdown: [
        { label: 'Active', key: 'activeServiceProviderCount' },
        { label: 'Inactive', key: 'inactiveServiceProviderCount' },
        { label: 'Blocked', key: 'blockedServiceProviderCount' },
        { label: 'Applied', key: 'appliedServiceProviderCount' },
        { label: 'Rejected', key: 'rejectedServiceProviderCount' },
        { label: 'Cities', key: 'serviceprovideractivecities' }
      ],
      getValue: (d) => d?.section2?.serviceproviderCount ?? 0,
    },
    {
      key: 'verifiedPartnerCount', title: 'Verified Partners', iconNode: <IconDiscountCheck size={22} color="#fff" />, expandKey: 'vp',
      statusBreakdown: [{ label: 'Active', key: 'activeVerifiedPartnerCount' }, { label: 'Inactive', key: 'inactiveVerifiedPartnerCount' }, { label: 'Blocked', key: 'blockedVerifiedPartnerCount' }, { label: 'ActiveCities', key: 'verifiedpartneractivecities' }],
      getValue: (d) => (d?.section2?.activeVerifiedPartnerCount ?? 0) + (d?.section2?.inactiveVerifiedPartnerCount ?? 0) + (d?.section2?.blockedVerifiedPartnerCount ?? 0),
    },
    {
      key: 'nearByShopCount', title: 'Nearby Service Centers', iconNode: <IconBuildingStore size={22} color="#fff" />, expandKey: 'sc',
      statusBreakdown: [{ label: 'Active', key: 'activeNearByShopCount' }, { label: 'Inactive', key: 'inactiveNearByShopCount' }, { label: 'Blocked', key: 'blockedNearByShopCount' }, { label: 'ActiveCities', key: 'nearbyservicecenteractivecities' }],
      getValue: (d) => (d?.section2?.activeNearByShopCount ?? 0) + (d?.section2?.inactiveNearByShopCount ?? 0) + (d?.section2?.blockedNearByShopCount ?? 0),
    },
  ];

  const professionalServicesCards = [
    {
      key: 'professionalCategoriesCount', title: 'Categories', iconNode: <IconCategory size={22} color="#fff" />, path: '/professional-categories', layout: 'featured',
      featuredNote: 'Catalog structure',
      footerLabel: 'Sub-depth',
      footerValue: stats?.section2?.professionalSubcategoriesCount > 0 ? 'Linked' : 'None',
      statusBreakdown: [{ label: 'Subcategories', key: 'professionalSubcategoriesCount' }],
      getValue: (d) => d?.section2?.professionalCategoriesCount ?? 0,
    },
    {
      key: 'professionalSubcategoriesCount', title: 'Subcategories', iconNode: <IconListDetails size={22} color="#fff" />, path: '/professional-subcategories', layout: 'featured',
      featuredNote: 'Linked catalog depth',
      footerLabel: 'Status',
      footerValue: '100%',
      getValue: (d) => d?.section2?.professionalSubcategoriesCount ?? 0,
    },
    {
      key: 'professionalProviders', title: 'Providers',
      iconNode: <IconUsers size={22} color="#fff" />,
      path: '/AllprofessionalProviders',
      layout: 'featured',
      featuredNote: 'Provider pool',
      footerLabel: 'Active rate',
      footerValue: stats?.section2 ? `${Math.round(((stats.section2.activeProfessionalCount || 0) / ((stats.section2.activeProfessionalCount || 0) + (stats.section2.inactiveProfessionalCount || 0) + (stats.section2.blockedProfessionalCount || 0) || 1)) * 100)}%` : '0%',
      statusBreakdown: [{ label: 'Active', key: 'activeProfessionalCount' }, { label: 'Inactive', key: 'inactiveProfessionalCount' }, { label: 'Blocked', key: 'blockedProfessionalCount' }],
      getValue: (d) => d?.section2?.professionalProviderCount ?? (d?.section2?.activeProfessionalCount || 0) + (d?.section2?.inactiveProfessionalCount || 0) + (d?.section2?.blockedProfessionalCount || 0),
    },
    {
      key: 'professionalBookingsCount', title: 'Bookings', iconNode: <IconBriefcase size={22} color="#fff" />, path: '/bookings/professional/all', layout: 'featured',
      featuredNote: 'Booking breakdown',
      footerLabel: 'Success rate',
      footerValue: stats?.section2 ? `${Math.round(((stats.section2.completedProfessionalBookingsCount || 0) / (stats.section2.professionalBookingsCount || 1)) * 100)}%` : '0%',
      statusBreakdown: [
        { label: 'Pending', key: 'pendingProfessionalBookingsCount' },
        { label: 'In Progress', key: 'inProgressProfessionalBookingsCount' },
        { label: 'Completed', key: 'completedProfessionalBookingsCount' },
      ],
      getValue: (d) => d?.section2?.professionalBookingsCount ?? 0,
    },
    {
      key: 'amenitiesCount', title: 'Amenities', iconNode: <IconStar size={22} color="#fff" />, path: '/amenities', layout: 'featured',
      featuredNote: 'Amenities catalog',
      footerLabel: 'Usage',
      footerValue: '100%',
      getValue: (d) => d?.section2?.amenitiesCount ?? 0,
    },
  ];

  const supportCards = [
    {
      key: 'total', title: 'Total Tickets', iconNode: <IconTicket size={22} color="#fff" />, path: '/ondemandservice/provider-complaints',
      statusBreakdown: [
        { label: 'Pending', key: 'pending' },
        { label: 'Resolved', key: 'resolved' },
        { label: 'High Priority', key: 'highPriority' }
      ],
      getValue: (d) => d?.support?.total ?? 0,
    },
    {
      key: 'today', title: "Today's Activity", iconNode: <IconClock size={22} color="#fff" />, path: '/ondemandservice/provider-complaints',
      statusBreakdown: [
        { label: 'Today Pending', key: 'todayPending' },
        { label: 'Today Resolved', key: 'todayResolved' }
      ],
      getValue: (d) => (d?.support?.todayPending || 0) + (d?.support?.todayResolved || 0),
    },
  ];

  // ── Fetch main stats ──────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        setLoading(true); setError(null);
        const [dashRes, catRes, subRes, provRes, statsRes, amenRes] = await Promise.all([
          axios.get(URLS.Getdashboardcard),
          axios.get(URLS.GetProfessionalCategoriesList).catch(() => ({ data: { data: [] } })),
          axios.get(URLS.GetProfessionalSubcategoriesList).catch(() => ({ data: { data: [] } })),
          axios.get(URLS.GetProfessionalProviders).catch(() => ({ data: { data: [] } })),
          axios.get(URLS.GetProfessionalStats, { headers: authHdr() }).catch(() => ({ data: { data: {} } })),
          axios.get(URLS.GetProfessionalAmenitiesList).catch(() => ({ data: { data: [] } })),
        ]);

        if (dashRes?.data?.status === true && dashRes?.data?.dashboardData) {
          const fetchedStats = dashRes.data.dashboardData;
          
          // Strictly use professional services stats from real-time dynamic APIs
          if (!fetchedStats.section2) fetchedStats.section2 = {};
          
          fetchedStats.section2.professionalCategoriesCount = catRes.data?.category?.length || 0;
          fetchedStats.section2.professionalSubcategoriesCount = subRes.data?.subcategory?.length || 0;
          
          // Providers breakdown
          const providers = provRes.data?.data || [];
          fetchedStats.section2.professionalProviderCount = provRes.data?.count || providers.length || 0;
          fetchedStats.section2.activeProfessionalCount = providers.filter(p => p.status === 'active').length || 0;
          fetchedStats.section2.inactiveProfessionalCount = providers.filter(p => p.status === 'inactive').length || 0;
          fetchedStats.section2.blockedProfessionalCount = providers.filter(p => p.status === 'blocked').length || 0;

          // Bookings
          const bookingStats = statsRes.data?.data || {};
          fetchedStats.section2.professionalBookingsCount = bookingStats.all || bookingStats.totalBookings || 0;
          fetchedStats.section2.pendingProfessionalBookingsCount = bookingStats.pending || 0;
          fetchedStats.section2.inProgressProfessionalBookingsCount = bookingStats['in-progress'] || bookingStats.inProgress || 0;
          fetchedStats.section2.completedProfessionalBookingsCount = bookingStats.completed || 0;

          // Amenities
          fetchedStats.section2.amenitiesCount = amenRes.data?.data?.length || amenRes.data?.count || 0;

          // Support Stats
          try {
            const supportRes = await axios.get(URLS.SupportTicketsSummary, { headers: authHdr() });
            if (supportRes.data?.success) {
              fetchedStats.support = supportRes.data.data;
            }
          } catch (e) {
            console.error('Failed to fetch support summary:', e);
          }

          setStats(fetchedStats);
        } else throw new Error('Invalid API response');
      } catch (err) {
        setError(err.response?.status === 404 ? 'Dashboard endpoint not found' : err.message || 'Failed to load statistics');
        setStats(null);
      } finally { setLoading(false); }
    })();
  }, []);

  // ── Toggle expand + lazy-fetch sub stats ──────────────────────────────────
  const handleExpand = useCallback(async (key) => {
    if (expandedCard === key) { setExpandedCard(null); return; }
    setExpandedCard(key);

    if (key === 'vp' && !vpStats) {
      setLoadingExpanded(true);
      try {
        const statsRes = await axios.get(URLS.GetVerifiedPartnerStats, { headers: authHdr() });

        setVpStats(statsRes.data?.data || statsRes.data || null);
      } catch {
        setVpStats({});
      } finally {
        setLoadingExpanded(false);
      }
    }
    if (key === 'sc' && !scStats) {
      setLoadingExpanded(true);
      try {
        const res = await axios.get(URLS.GetProfessionalStats, { headers: authHdr() });
        setScStats(res.data?.data || res.data || null);
      } catch { setScStats({}); }
      setLoadingExpanded(false);
    }
  }, [expandedCard, vpStats, scStats]);

  // ── Build sub-cards arrays ─────────────────────────────────────────────────
  const buildVpSubStats = () => {
    const s2 = stats?.section2 || {};
    const totalBookings = vpStats?.all ?? vpStats?.totalBookings ?? vpStats?.count ?? 0;
    const completedBookings = vpStats?.completed ?? 0;
    return [
      { label: 'Categories', value: fmt(s2.ondemandCategoriesCount ?? 0), icon: <IconCategory size={14} />, color: accent, path: '/ondemandservice/demandcategories' },
      { label: 'Subcategories', value: fmt(s2.ondemandSubcategoriesCount ?? 0), icon: <IconListDetails size={14} />, color: accent, path: '/ondemandservice/ondemandsubcategories' },
      { label: 'Total Bookings', value: fmt(totalBookings), icon: <IconCalendar size={14} />, color: theme.palette.info.main, path: '/bookings/verified-partner/all' },
      { label: 'Completed Bookings', value: fmt(completedBookings), icon: <IconCheck size={14} />, color: theme.palette.success.main, path: '/bookings/verified-partner/completed' },
    ];
  };

  const buildScSubStats = () => {
    const ov = scStats?.overview || scStats?.stats || scStats || {};
    const sc = scStats?.statusCounts || scStats || {};
    const s2 = stats?.section2 || {};
    const totalCenters = (s2.activeNearByShopCount ?? 0) + (s2.inactiveNearByShopCount ?? 0) + (s2.blockedNearByShopCount ?? 0);
    const totalBookings = sc.all ?? ov.totalBookings ?? ov.total ?? 0;
    const completedBookings = sc.completed ?? ov.completed ?? 0;
    return [
      { label: 'Total Centers', value: fmt(totalCenters), icon: <IconCategory size={14} />, color: accent, path: '/all-providers' },
      { label: 'Active Centers', value: fmt(s2.activeNearByShopCount ?? 0), icon: <IconCheck size={14} />, color: theme.palette.success.main, path: '/all-providers' },
      { label: 'Total Bookings', value: fmt(totalBookings), icon: <IconCalendar size={14} />, color: theme.palette.info.main, path: '/bookings/service-center/all' },
      { label: 'Completed Bookings', value: fmt(completedBookings), icon: <IconCheck size={14} />, color: theme.palette.success.main, path: '/bookings/service-center/completed' },
    ];
  };


  // ── Render ────────────────────────────────────────────────────────────────
  if (loading)
    return <Box display="flex" justifyContent="center" alignItems="center" height={180}><CircularProgress /></Box>;
  if (error)
    return <Alert severity="error"><strong>Error:</strong> {error}</Alert>;
  if (!stats)
    return <Alert severity="warning">No dashboard data available.</Alert>;

  return (
    <Box>
      {/* ── Main Dashboard ──────────────────────────────────────────────── */}
      <SectionHeader label="Main Dashboard" />
      <Grid container spacing={2.5} mb={3.5}>
        {mainDashboardCards.map((card, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard card={card} stats={stats} onClick={card.path ? () => navigate(card.path) : undefined} />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ height: '1px', bgcolor: 'divider', mb: 3, opacity: 0.5 }} />

      {/* ── Appliance Repair Services ────────────────────────────────────── */}
      <SectionHeader label="Appliance Repair Services" />
      <Grid container spacing={2.5} mb={1.5}>
        {applianceServicesCards.map((card, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 4, lg: 4 }}>
            <StatCard
              card={card}
              stats={stats}
              expandable={!!card.expandKey}
              isActive={expandedCard === card.expandKey}
              onClick={
                card.expandKey
                  ? () => handleExpand(card.expandKey)
                  : card.path ? () => navigate(card.path) : undefined
              }
            />
          </Grid>
        ))}
      </Grid>

      {/* ── Verified Partners expanded panel ─────────────────────────────── */}
      <Collapse in={expandedCard === 'vp'} timeout={280} unmountOnExit>
        <Box mb={1.5}>
          <ExpandedPanel
            title="Verified Partners"
            subStats={buildVpSubStats()}
            loading={loadingExpanded && expandedCard === 'vp'}
            onClose={() => setExpandedCard(null)}
            navigate={navigate}
          />
        </Box>
      </Collapse>

      {/* ── Service Centers expanded panel ───────────────────────────────── */}
      <Collapse in={expandedCard === 'sc'} timeout={280} unmountOnExit>
        <Box mb={1.5}>
          <ExpandedPanel
            title="Nearby Service Centers"
            subStats={buildScSubStats()}
            loading={loadingExpanded && expandedCard === 'sc'}
            onClose={() => setExpandedCard(null)}
            navigate={navigate}
          />
        </Box>
      </Collapse>

      <Box sx={{ height: '1px', bgcolor: 'divider', mb: 3, opacity: 0.5 }} />

      {/* ── Professional Services ────────────────────────────────────────── */}
      <SectionHeader label="Professional Services" />
      <Grid container spacing={2.5} mb={1.5}>
        {professionalServicesCards.map((card, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <StatCard
              card={card}
              stats={stats}
              expandable={!!card.expandKey}
              isActive={expandedCard === card.expandKey}
              onClick={
                card.expandKey
                  ? () => handleExpand(card.expandKey)
                  : card.path ? () => navigate(card.path) : undefined
              }
            />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ height: '1px', bgcolor: 'divider', mb: 3, opacity: 0.5 }} />

      {/* ── Support & Complaints ─────────────────────────────────────────── */}
      <SectionHeader label="Support & Complaints" />
      <Grid container spacing={2.5} mb={1.5}>
        {supportCards.map((card, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 6, lg: 4 }}>
            <StatCard
              card={card}
              stats={stats}
              onClick={card.path ? () => navigate(card.path) : undefined}
            />
          </Grid>
        ))}
      </Grid>

    </Box>
  );
};

export default TopCards;
