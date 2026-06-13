import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Box,
    Button,
    Container,
    Card,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Tooltip,
    IconButton,
    Typography,
} from '@mui/material';
import { IconDownload, IconTrash } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import axios from 'axios';

import PageContainer from 'src/components/container/PageContainer';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import BookingsNav from '../components/BookingsNav';
import OrderFilters from '../components/OrderFilters';
import OrderTable from '../components/OrderTable';
import { verifiedPartnerStatuses } from '../config/statusConfig';
import URLS from '../../../URLS';
import AttentionRequiredDialog from '../components/AttentionRequiredDialog';


const BCrumb = [
    { to: '/', title: 'Home' },
    { to: '/bookings', title: 'Bookings' },
    { title: 'Verified Partner Orders' },
];

const AllOrders = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const getInitialStatus = () => {
        const path = location.pathname;
        if (path.includes('payment-pending')) return 'payment_pending';
        if (path.includes('pending')) return 'pending';
        if (path.includes('ongoing')) return 'ongoing';
        if (path.includes('completed')) return 'completed';
        if (path.includes('cancelled')) return 'cancelled';
        if (path.includes('rescheduled')) return 'rescheduled';
        if (path.includes('missed')) return 'missed';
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
        sourceOfLead: '',
        serviceId: '',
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

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const token = getToken();
            if (!token) {
                toast.error('Authentication required');
                return;
            }

            const params = buildOrderParams();

            const response = await axios.get(URLS.GetVerifiedPartnerOrders, {
                headers: { Authorization: `Bearer ${token}` },
                params,
            });

            if (response.data.success) {
                setOrders(response.data.data);
                setTotalCount(response.data.pagination.total);
            } else {
                toast.error('Failed to fetch orders');
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
            toast.error(error.response?.data?.message || 'Failed to fetch orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, [page, rowsPerPage, filters.status, filters.startDate, filters.endDate, filters.sourceOfLead, filters.serviceId, filters.slaOnly, filters.searchTerm]);

    // Calculate status counts
    const [statusCounts, setStatusCounts] = useState({
        all: 0,
        pending: 0,
        payment_pending: 0,
        ongoing: 0,
        completed: 0,
        cancelled: 0,
        rescheduled: 0,
        missed: 0,
        slaCount: 0
    });
    const [selected, setSelected] = useState([]);
    const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
    const [deletingSelected, setDeletingSelected] = useState(false);
    const [attentionDialogOpen, setAttentionDialogOpen] = useState(false);
    const [exporting, setExporting] = useState(false);

    const buildOrderParams = (overrides = {}) => {
        const params = {
            page: page + 1,
            limit: rowsPerPage,
            ...overrides,
        };

        if (filters.status && filters.status !== 'all') {
            params.status = filters.status;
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

        if (filters.serviceId) {
            params.serviceId = filters.serviceId;
        }

        if (filters.slaOnly) {
            params.slaOnly = true;
        }

        if (filters.searchTerm?.trim()) {
            params.searchQuery = filters.searchTerm.trim();
        }

        return params;
    };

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

    const handleBulkDelete = () => {
        if (selected.length === 0) return;
        setConfirmDialogOpen(true);
    };

    const confirmBulkDelete = async () => {
        try {
            setDeletingSelected(true);
            const token = getToken();
            if (!token) return;

            const response = await axios.post(URLS.BulkDeleteOrders, { orderIds: selected }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                toast.success(response.data.message);
                setSelected([]);
                setConfirmDialogOpen(false);
                fetchOrders();
                fetchStatusCounts();
            } else {
                toast.error(response.data.message || 'Failed to delete selected orders');
            }
        } catch (error) {
            console.error('Error bulk deleting orders:', error);
            toast.error(error.response?.data?.message || 'Failed to delete selected orders');
        } finally {
            setDeletingSelected(false);
        }
    };


    const fetchStatusCounts = async () => {
        try {
            const token = getToken();
            if (!token) return;

            const params = {};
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
            if (filters.sourceOfLead) params.sourceOfLead = filters.sourceOfLead;
            if (filters.serviceId) params.serviceId = filters.serviceId;

            // Use the specific verified partner stats API
            const response = await axios.get(URLS.GetVerifiedPartnerStats, {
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
                    ongoing: 0,
                    completed: 0,
                    cancelled: 0,
                    rescheduled: 0,
                    missed: 0,
                    slaCount: 0
                };

                // Helper to normalize status key
                const mapStatus = (status, rawCount) => {
                    const s = (status || '').toLowerCase();
                    const count = parseInt(rawCount, 10) || 0;

                    if (s === 'all' || s === 'total') counts.all = count;
                    else if (s === 'ongoing') counts.ongoing = count;
                    else if (s === 'payment_pending' || s.includes('payment_pending')) counts.payment_pending = count;
                    else if (s.includes('pending')) counts.pending += count;
                    else if (s.includes('ongoing')) counts.ongoing += count; // extra safety
                    else if (s.includes('complet')) counts.completed += count;
                    else if (s.includes('cancel')) counts.cancelled += count;
                    else if (s.includes('reschedule')) counts.rescheduled += count;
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

                    // Explicitly set ongoing if it's a top-level property as requested
                    if (stats.ongoing !== undefined) {
                        counts.ongoing = parseInt(stats.ongoing, 10) || 0;
                    }
                }

                if (stats.slaCount !== undefined) {
                    counts.slaCount = stats.slaCount;
                }

                // Ensure 'all' is accurate by aggregating if necessary
                const calculatedTotal = counts.pending + counts.payment_pending + counts.ongoing + counts.completed + counts.cancelled + counts.rescheduled + counts.missed;
                if (counts.all === 0 || calculatedTotal > counts.all) {
                    counts.all = calculatedTotal;
                }

                setStatusCounts(counts);
            }
        } catch (error) {
            console.error('Error fetching status counts:', error);
        }
    };

    useEffect(() => {
        fetchStatusCounts();
    }, [filters.startDate, filters.endDate, filters.sourceOfLead, filters.serviceId]);

    // Filter orders based on search term
    const filteredOrders = useMemo(() => {
        if (!filters.searchTerm) return orders;

        const searchLower = filters.searchTerm.toLowerCase();
        return orders.filter((order) => {
            const orderId = order.orderId?.toLowerCase() || '';
            const mongoId = order._id?.toLowerCase() || '';
            const userName = (order.user?.name || order.userId?.name || '').toLowerCase();
            const userPhone = (order.user?.phone || order.userId?.phone || '').toLowerCase();
            const serviceName = (order.service?.serviceName || order.serviceId?.serviceName || '').toLowerCase();

            return (
                orderId.includes(searchLower) ||
                mongoId.includes(searchLower) ||
                userName.includes(searchLower) ||
                userPhone.includes(searchLower) ||
                serviceName.includes(searchLower)
            );
        });
    }, [orders, filters.searchTerm]);

    const handleFilterChange = (newFilters) => {
        if (newFilters.status === 'all' && filters.status !== 'all') {
            navigate('/bookings/verified-partner/all');
        }
        setFilters(prev => ({ ...prev, ...newFilters }));
        setPage(0); // Reset to first page when filters change
        setSelected([]);
    };

    const handleViewOrder = (order) => {
        navigate(`/bookings/verified-partner/view/${order._id}`);
    };

    const handleAssignProvider = (order) => {
        // This will be implemented in the AssignProviderModal
        navigate(`/verified-partners-crm/assign-providers`, {
            state: {
                orderIds: [order._id],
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

    const getAddressText = (address = {}) => [
        address.flat,
        address.addressLineOne,
        address.addressLineTwo,
        address.area,
        address.cityName,
        address.stateName,
        address.postalCode,
    ].filter(Boolean).join(', ');

    const downloadExcelFile = (rows) => {
        const columns = [
            'Sl No',
            'Order ID',
            'Service',
            'Category',
            'Subcategory',
            'Customer Name',
            'Customer Phone',
            'Customer Email',
            'Lead Source',
            'Status',
            'Payment Status',
            'Payment Method',
            'Amount',
            'Booked Date',
            'Booked Time',
            'Created Date',
            'Address',
            'Provider',
            'Provider Phone',
            'SLA Flag',
            'SLA Reason',
        ];

        const bodyRows = rows.map((order, index) => [
            index + 1,
            order.orderId || order._id || '',
            order.service?.serviceName || order.serviceId?.serviceName || '',
            order.category?.categoryName || order.categoryId?.categoryName || '',
            order.subcategory?.subcategoryName || order.subcategoryId?.subcategoryName || '',
            order.user?.name || order.userId?.name || order.userSnapshot?.name || '',
            order.user?.phone || order.userId?.phone || order.userSnapshot?.phone || '',
            order.user?.email || order.userId?.email || order.userSnapshot?.email || '',
            order.sourceOfLead || '',
            order.status || '',
            order.paymentStatus || '',
            order.paymentMethod || '',
            order.amount || order.totalAmount || '',
            order.bookedDate || '',
            order.bookedTime || '',
            formatExportDate(order.createdAt),
            getAddressText(order.address || order.serviceAddress || {}),
            order.provider?.businessName || order.provider?.name || '',
            order.provider?.phone || '',
            order.slaFlag ? 'Yes' : 'No',
            order.slaReason || '',
        ]);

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
        link.href = url;
        link.download = `verified-partner-orders-${stamp}.xls`;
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
                { key: 'service', label: 'Service' },
                { key: 'customer', label: 'Customer' },
                { key: 'leadSourceDate', label: 'Lead Source / Date' },
                { key: 'status', label: 'Status' },
            ];

            const response = await axios.get(URLS.ExportVerifiedPartnerOrders, {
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
            link.href = url;
            link.download = `verified-partner-orders-${stamp}.xls`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success('Excel download started');
        } catch (error) {
            console.error('Error exporting orders:', error);
            toast.error(error.response?.data?.message || 'Failed to export orders');
        } finally {
            setExporting(false);
        }
    };

    return (
        <PageContainer title="Verified Partner Orders" description="Manage verified partner bookings">
            <Breadcrumb title="Verified Partner Orders" items={BCrumb} />

            <Container maxWidth="xl">
                <Box sx={{ mb: 3 }}>
                    <BookingsNav statuses={verifiedPartnerStatuses} counts={statusCounts} />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 2 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <OrderFilters
                            filters={filters}
                            onFilterChange={handleFilterChange}
                            onAttentionClick={() => setAttentionDialogOpen(true)}
                            statuses={verifiedPartnerStatuses}
                            orderType="verified"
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
                            sx={{ whiteSpace: 'nowrap', height: 40, fontWeight: 700 }}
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
                    onAssignProvider={handleAssignProvider}
                    onDeleteOrder={handleDeleteOrder}
                    selectedOrders={selected}
                    onSelectOrder={handleClick}
                    onSelectAllOrders={handleSelectAllClick}
                    orderType="verified"
                    page={page}
                    rowsPerPage={rowsPerPage}
                    totalCount={totalCount}
                    onPageChange={handlePageChange}
                    onRowsPerPageChange={handleRowsPerPageChange}
                />
            </Container>

            <Dialog
                open={confirmDialogOpen}
                onClose={() => !deletingSelected && setConfirmDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 2,
                        p: 1,
                    },
                }}
            >
                <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
                    <Typography variant="h5" color="error" fontWeight={700}>
                        Confirm Deletion
                    </Typography>
                </DialogTitle>
                <DialogContent sx={{ textAlign: 'center', py: 2 }}>
                    <Typography variant="body1">
                        Are you sure you want to permanently delete <strong>{selected.length}</strong> selected orders?
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'center', p: 3, pt: 0, gap: 1 }}>
                    <Button
                        onClick={() => setConfirmDialogOpen(false)}
                        variant="outlined"
                        disabled={deletingSelected}
                        sx={{ minWidth: 100 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={confirmBulkDelete}
                        variant="contained"
                        color="error"
                        disabled={deletingSelected}
                        sx={{ minWidth: 100 }}
                        autoFocus
                    >
                        {deletingSelected ? 'Deleting...' : 'Delete'}
                    </Button>
                </DialogActions>
            </Dialog>

            <AttentionRequiredDialog
                open={attentionDialogOpen}
                onClose={() => setAttentionDialogOpen(false)}
                onView={(order) => {
                    handleViewOrder(order);
                    setAttentionDialogOpen(false);
                }}
                onAssign={(order) => {
                    handleAssignProvider(order);
                    setAttentionDialogOpen(false);
                }}
            />

        </PageContainer>
    );
};


export default AllOrders;
