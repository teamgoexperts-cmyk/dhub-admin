import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Box, Button, Container, Card, Tooltip, IconButton, Typography } from '@mui/material';
import { IconDownload, IconTrash } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import axios from 'axios';

import PageContainer from 'src/components/container/PageContainer';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import BookingsNav from '../components/BookingsNav';
import OrderFilters from '../components/OrderFilters';
import OrderTable from '../components/OrderTable';
import { professionalOrderStatuses } from '../config/statusConfig';
import URLS from '../../../URLS';

const AllOrders = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const isServiceCenter = location.pathname.includes('service-center');
    const pageTitle = isServiceCenter ? 'Service Center Orders' : 'Professional Services';
    const providerTypeForApi = isServiceCenter ? 'Service Center' : 'Professional Service';

    const BCrumb = [
        { to: '/', title: 'Home' },
        { to: '/bookings', title: 'Bookings' },
        { title: pageTitle },
    ];

    const getInitialStatus = () => {
        const path = location.pathname;
        if (path.includes('payment-pending')) return 'payment_pending';
        if (path.includes('missed')) return 'missed';
        if (path.includes('pending')) return 'pending';
        if (path.includes('in-progress')) return 'in-progress';
        if (path.includes('completed')) return 'completed';
        if (path.includes('cancelled')) return 'cancelled';
        return 'all';
    };

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({
        searchTerm: '',
        status: getInitialStatus(),
        startDate: null,
        endDate: null,
        serviceId: '',
        sourceOfLead: '',
        slaOnly: false,
    });

    // Sync filter with URL changes
    useEffect(() => {
        setFilters(prev => ({
            ...prev,
            status: getInitialStatus()
        }));
        setPage(0);
    }, [location.pathname]);

    const getToken = () => {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user)?.token || '' : '';
    };

    const buildOrderParams = (overrides = {}) => {
        const params = {
            page: page + 1,
            limit: rowsPerPage,
            providerType: providerTypeForApi,
            ...overrides,
        };

        if (filters.status && filters.status !== 'all') {
            params.orderStatus = filters.status;
        }

        if (filters.startDate) {
            const start = new Date(filters.startDate);
            start.setHours(0, 0, 0, 0);
            params.startDate = start.toISOString();
        }

        if (filters.endDate) {
            const end = new Date(filters.endDate);
            end.setHours(23, 59, 59, 999);
            params.endDate = end.toISOString();
        }

        if (filters.sourceOfLead) {
            params.sourceOfLead = filters.sourceOfLead;
        }

        if (filters.serviceId === 'appliance_repair_dhub') {
            params.serviceType = 'dhub';
        } else if (filters.serviceId) {
            params.providerServiceId = filters.serviceId;
        }

        if (filters.slaOnly) {
            params.slaOnly = true;
        }

        if (filters.searchTerm?.trim()) {
            params.searchQuery = filters.searchTerm.trim();
        }

        return params;
    };

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const token = getToken();
            if (!token) {
                toast.error('Authentication required');
                return;
            }

            const params = buildOrderParams();

            const response = await axios.get(URLS.GetProfessionalOrders, {
                headers: { Authorization: `Bearer ${token}` },
                params,
            });

            if (response.data.success) {
                setOrders(response.data.data);
                setTotalCount(response.data.pagination.total);
            } else {
                toast.error(`Failed to fetch ${pageTitle.toLowerCase()}`);
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
            toast.error(error.response?.data?.message || `Failed to fetch ${pageTitle.toLowerCase()}`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, [page, rowsPerPage, filters.status, filters.startDate, filters.endDate, filters.serviceId, filters.sourceOfLead, filters.slaOnly, filters.searchTerm]);

    const [statusCounts, setStatusCounts] = useState({
        all: 0,
        pending: 0,
        payment_pending: 0,
        inProgress: 0,
        completed: 0,
        cancelled: 0,
        missed: 0,
        slaCount: 0
    });
    const [selected, setSelected] = useState([]);
    const [exporting, setExporting] = useState(false);

    const handleSelectAllClick = (event) => {
        if (event.target.checked) {
            const newSelecteds = filteredOrders.map((n) => n._id);
            setSelected(newSelecteds);
            return;
        }
        setSelected([]);
    };

    const handleClick = (event, id) => {
        const selectedIndex = selected.indexOf(id);
        let newSelected = [];

        if (selectedIndex === -1) {
            newSelected = newSelected.concat(selected, id);
        } else if (selectedIndex === 0) {
            newSelected = newSelected.concat(selected.slice(1));
        } else if (selectedIndex === selected.length - 1) {
            newSelected = newSelected.concat(selected.slice(0, -1));
        } else if (selectedIndex > 0) {
            newSelected = newSelected.concat(
                selected.slice(0, selectedIndex),
                selected.slice(selectedIndex + 1),
            );
        }

        setSelected(newSelected);
    };

    const handleBulkDelete = async () => {
        if (window.confirm(`Are you sure you want to PERMANENTLY delete ${selected.length} selected orders?`)) {
            try {
                const token = getToken();
                if (!token) return;

                const response = await axios.post(URLS.BulkDeleteOrders, { orderIds: selected }, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (response.data.success) {
                    toast.success(response.data.message);
                    setSelected([]);
                    fetchOrders();
                    fetchStatusCounts();
                } else {
                    toast.error(response.data.message || 'Failed to delete selected orders');
                }
            } catch (error) {
                console.error('Error bulk deleting orders:', error);
                toast.error(error.response?.data?.message || 'Failed to delete selected orders');
            }
        }
    };


    const fetchStatusCounts = async () => {
        try {
            const token = getToken();
            if (!token) return;

            const params = {
                providerType: providerTypeForApi
            };
            if (filters.startDate) params.startDate = filters.startDate.toISOString();
            if (filters.endDate) params.endDate = filters.endDate.toISOString();
            if (filters.sourceOfLead) params.sourceOfLead = filters.sourceOfLead;

            if (filters.serviceId === 'appliance_repair_dhub') {
                params.serviceType = 'dhub';
            } else if (filters.serviceId) {
                params.providerServiceId = filters.serviceId;
            }

            // Use the specific professional stats API
            const response = await axios.get(URLS.GetProfessionalStats, {
                headers: { Authorization: `Bearer ${token}` },
                params
            });

            if (response.data.success) {
                const stats = response.data.data || {};

                // Handle different possible response structures
                let counts = {
                    all: 0,
                    pending: 0,
                    payment_pending: 0,
                    'in-progress': 0,
                    completed: 0,
                    cancelled: 0,
                    missed: 0
                };

                // Helper to normalize status key
                const mapStatus = (status, rawCount) => {
                    const s = (status || '').toLowerCase();
                    const count = parseInt(rawCount, 10) || 0;

                    if (s === 'all' || s === 'total') counts.all = count;
                    else if (s === 'payment_pending' || s.includes('payment_pending')) counts.payment_pending = count;
                    else if (s.includes('pending')) counts.pending += count;
                    else if (s.includes('progress') || s.includes('accepted') || s.includes('assign') || s.includes('way') || s.includes('reached')) counts['in-progress'] += count;
                    else if (s.includes('complet') || s === 'paymentreceived') counts.completed += count;
                    else if (s.includes('cancel')) counts.cancelled += count;
                    else if (s.includes('missed')) counts.missed += count;
                };

                if (Array.isArray(stats)) {
                    stats.forEach(item => {
                        const status = item._id || item.status || item.orderStatus;
                        const count = item.count || item.total || 0;
                        mapStatus(status, count);
                    });
                } else {
                    Object.entries(stats).forEach(([key, value]) => {
                        mapStatus(key, value);
                    });
                }

                // Ensure 'all' is accurate by aggregating if necessary
                const calculatedTotal = counts.pending + counts.payment_pending + counts['in-progress'] + counts.completed + counts.cancelled + counts.missed;
                if (counts.all === 0 || calculatedTotal > counts.all) {
                    counts.all = calculatedTotal;
                }

                if (stats.slaCount !== undefined) {
                    counts.slaCount = stats.slaCount;
                }

                setStatusCounts(counts);
            }
        } catch (error) {
            console.error('Error fetching status counts:', error);
        }
    };

    useEffect(() => {
        fetchStatusCounts();
    }, [filters.startDate, filters.endDate, filters.serviceId, filters.sourceOfLead]);

    const filteredOrders = useMemo(() => {
        if (!filters.searchTerm) return orders;

        const searchLower = filters.searchTerm.toLowerCase();
        return orders.filter((order) => {
            const orderId = order.orderId?.toLowerCase() || '';
            const mongoId = order._id?.toLowerCase() || '';
            const userName = (order.userSnapshot?.name || order.userId?.name || '').toLowerCase();
            const userPhone = (order.userSnapshot?.phone || order.userId?.phone || '').toLowerCase();
            const serviceName = (
                order.serviceSnapshot?.serviceName ||
                order.services?.[0]?.serviceName ||
                ''
            ).toLowerCase();
            const providerName = (
                order.providerSnapshot?.businessName ||
                order.provider?.businessName ||
                order.provider?.providerName ||
                ''
            ).toLowerCase();

            return (
                orderId.includes(searchLower) ||
                mongoId.includes(searchLower) ||
                userName.includes(searchLower) ||
                userPhone.includes(searchLower) ||
                serviceName.includes(searchLower) ||
                providerName.includes(searchLower)
            );
        });
    }, [orders, filters.searchTerm]);

    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setPage(0);
    };

    const handleViewOrder = (order) => {
        const viewRoute = isServiceCenter ? '/bookings/service-center/view' : '/bookings/professional/view';
        navigate(`${viewRoute}/${order._id}`);
    };

    const handleAssignProvider = (order) => {
        navigate(`/verified-partners-crm/assign-providers`, {
            state: {
                orderIds: [order.serviceBookingId || order._id],
                returnPath: location.pathname
            },
        });
    };

    const handleDeleteOrder = async (order) => {
        try {
            const token = getToken();
            if (!token) return;

            const response = await axios.delete(URLS.DeleteOrder(order._id), {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                toast.success('Order deleted successfully');
                fetchOrders();
                fetchStatusCounts();
            } else {
                toast.error(response.data.message || 'Failed to delete order');
            }
        } catch (error) {
            console.error('Error deleting order:', error);
            toast.error(error.response?.data?.message || 'Failed to delete order');
        }
    };

    const handlePageChange = (event, newPage) => {
        setPage(newPage);
    };

    const handleRowsPerPageChange = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const formatExportDate = (date) => {
        if (!date) return '';
        try {
            return new Intl.DateTimeFormat('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            }).format(new Date(date));
        } catch {
            return String(date);
        }
    };

    const escapeCell = (value) => {
        const text = value === null || value === undefined ? '' : String(value);
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    };

    const getAddressText = (address = {}) => (
        address.fullAddress ||
        [
            address.flat,
            address.addressLineOne,
            address.addressLineTwo,
            address.area,
            address.cityName,
            address.stateName,
            address.postalCode,
        ].filter(Boolean).join(', ')
    );

    const downloadExcelFile = (rows) => {
        const columns = [
            'Sl No',
            'Order ID',
            'Provider Name',
            'Provider Business',
            'Provider Phone',
            'Provider Type',
            'Services',
            'Categories',
            'Subcategories',
            'Customer Name',
            'Customer Phone',
            'Customer Email',
            'Lead Source',
            'Status',
            'Payment Status',
            'Payment Method',
            'Total Amount',
            'Amount',
            'Partial Paid',
            'Full Paid',
            'Booked Date',
            'Booked Time',
            'Created Date',
            'Address',
            'City',
            'SLA Flag',
            'SLA Reason',
        ];

        const bodyRows = rows.map((order, index) => {
            const services = Array.isArray(order.services) ? order.services : [];
            return [
                index + 1,
                order.orderId || order._id || '',
                order.provider?.providerName || order.providerSnapshot?.providerName || '',
                order.provider?.businessName || order.providerSnapshot?.businessName || '',
                order.provider?.providerPhone || order.provider?.phone || order.providerSnapshot?.phone || '',
                order.provider?.providerType || order.providerSnapshot?.providerType || order.providerType || '',
                services.map((service) => service.serviceName).filter(Boolean).join(', ') || order.serviceSnapshot?.serviceName || '',
                services.map((service) => service.serviceCategory).filter(Boolean).join(', '),
                services.map((service) => service.serviceSubcategory).filter(Boolean).join(', '),
                order.user?.name || order.userId?.name || order.userSnapshot?.name || '',
                order.user?.phone || order.userId?.phone || order.userSnapshot?.phone || '',
                order.user?.email || order.userId?.email || order.userSnapshot?.email || '',
                order.sourceOfLead || '',
                order.orderStatus || '',
                order.paymentStatus || '',
                order.paymentMethod || '',
                order.totalAmount || '',
                order.amount || '',
                order.partialAmountPaid || '',
                order.fullAmountPaid || '',
                order.bookedDate || '',
                order.bookedTime || '',
                formatExportDate(order.createdAt),
                getAddressText(order.address || order.serviceAddress || {}),
                order.cityName || order.address?.cityName || '',
                order.slaFlag ? 'Yes' : 'No',
                order.slaReason || '',
            ];
        });

        const tableRows = [
            `<tr>${columns.map((column) => `<th>${escapeCell(column)}</th>`).join('')}</tr>`,
            ...bodyRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeCell(cell)}</td>`).join('')}</tr>`),
        ].join('');

        const html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8" />
    <style>
        table { border-collapse: collapse; }
        th, td { border: 1px solid #999; padding: 6px; mso-number-format:"\\@"; }
        th { font-weight: bold; background: #d9ead3; }
    </style>
</head>
<body>
    <table>${tableRows}</table>
</body>
</html>`;

        const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 10);
        const filePrefix = isServiceCenter ? 'service-center-orders' : 'professional-service-orders';
        link.href = url;
        link.download = `${filePrefix}-${stamp}.xls`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleExportExcel = async () => {
        try {
            setExporting(true);
            const token = getToken();
            if (!token) {
                toast.error('Authentication required');
                return;
            }

            const exportColumns = [
                { key: 'slNo', label: 'Sl No' },
                { key: 'orderId', label: 'Order ID' },
                { key: 'provider', label: 'Provider' },
                { key: 'service', label: 'Service' },
                { key: 'customer', label: 'Customer' },
                { key: 'leadSourceDate', label: 'Lead Source / Date' },
                { key: 'status', label: 'Status' },
                { key: 'amount', label: 'Amount' },
            ];

            const response = await axios.get(URLS.ExportProfessionalOrders, {
                headers: { Authorization: `Bearer ${token}` },
                params: {
                    ...buildOrderParams(),
                    columns: JSON.stringify(exportColumns),
                },
                responseType: 'blob',
            });

            const blob = new Blob([response.data], { type: 'application/vnd.ms-excel;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            const stamp = new Date().toISOString().slice(0, 10);
            const filePrefix = isServiceCenter ? 'service-center-orders' : 'professional-service-orders';
            link.href = url;
            link.download = `${filePrefix}-${stamp}.xls`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success('Excel download started');
        } catch (error) {
            console.error('Error exporting orders:', error);
            toast.error(error.response?.data?.message || `Failed to export ${pageTitle.toLowerCase()}`);
        } finally {
            setExporting(false);
        }
    };

    return (
        <PageContainer title={pageTitle} description={`Manage ${pageTitle.toLowerCase()}`}>
            <Breadcrumb title={pageTitle} items={BCrumb} />

            <Container maxWidth="xl">
                <Box sx={{ mb: 3 }}>
                    <BookingsNav
                        statuses={professionalOrderStatuses.map(s => ({
                            ...s,
                            route: s.route.replace('/bookings/professional', isServiceCenter ? '/bookings/service-center' : '/bookings/professional')
                        }))}
                        counts={statusCounts}
                    />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 2 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <OrderFilters
                            onFilterChange={handleFilterChange}
                            statuses={professionalOrderStatuses.map(s => ({
                                ...s,
                                route: s.route.replace('/bookings/professional', isServiceCenter ? '/bookings/service-center' : '/bookings/professional')
                            }))}
                            orderType="professional"
                            providerType={providerTypeForApi}
                            slaCount={statusCounts.slaCount}
                        />
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 3 }}>
                        <Button
                            variant="contained"
                            color="success"
                            startIcon={<IconDownload size={18} />}
                            onClick={handleExportExcel}
                            disabled={exporting || loading}
                            sx={{ whiteSpace: 'nowrap' }}
                        >
                            {exporting ? 'Exporting...' : 'Excel'}
                        </Button>
                        {selected.length > 0 && (
                            <Tooltip title="Delete Selected">
                                <IconButton
                                    sx={{ backgroundColor: '#f44336', color: '#fff', '&:hover': { backgroundColor: '#d32f2f' } }}
                                    onClick={handleBulkDelete}
                                >
                                    <IconTrash size={20} />
                                    <Typography sx={{ ml: 1, fontWeight: 600 }}>Delete {selected.length}</Typography>
                                </IconButton>
                            </Tooltip>
                        )}
                    </Box>
                </Box>

                <OrderTable
                    orders={filteredOrders}
                    loading={loading}
                    onViewOrder={handleViewOrder}
                    onAssignProvider={isServiceCenter ? handleAssignProvider : undefined}
                    onDeleteOrder={handleDeleteOrder}
                    selectedOrders={selected}
                    onSelectOrder={handleClick}
                    onSelectAllOrders={handleSelectAllClick}
                    orderType="professional"
                    page={page}
                    rowsPerPage={rowsPerPage}
                    totalCount={totalCount}
                    onPageChange={handlePageChange}
                    onRowsPerPageChange={handleRowsPerPageChange}
                />
            </Container>

        </PageContainer>
    );
};


export default AllOrders;
