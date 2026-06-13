import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Tooltip,
    TablePagination,
    Typography,
    CircularProgress,
    Checkbox,
} from '@mui/material';
import { IconEye, IconUserPlus, IconBrandWhatsapp, IconTrash } from '@tabler/icons-react';
import StatusBadge from './StatusBadge';
import { format } from 'date-fns';

/** Same “attention required” treatment as SLA / Order Accepted By Admin (red row + ATTENTION filter). */
const isAttentionRequiredRow = (order, orderType) => {
    const raw = orderType === 'professional' ? order.orderStatus : order.status;
    const s = (raw || '').toString().toLowerCase();
    return (
        order.slaFlag === true ||
        s === 'orderacceptedbyadmin' ||
        s === 'cancelledbyprovider'
    );
};

const OrderTable = ({
    orders = [],
    loading = false,
    onViewOrder,
    onAssignProvider,
    onDeleteOrder,
    selectedOrders = [],
    onSelectOrder,
    onSelectAllOrders,
    orderType = 'verified',
    page = 0,
    rowsPerPage = 10,
    totalCount = 0,
    onPageChange,
    onRowsPerPageChange,
}) => {

    const isSelected = (id) => selectedOrders.indexOf(id) !== -1;

    const formatDate = (date) => {
        if (!date) return '-';
        try {
            return format(new Date(date), 'dd MMM yyyy, hh:mm a');
        } catch (e) {
            return date.toString();
        }
    };

    const handleViewOrder = (order) => {
        if (onViewOrder) {
            onViewOrder(order);
        } else {
            // Default behavior if not passed
            window.location.href = `/bookings/${orderType === 'professional' ? 'professional' : 'verified-partner'}/view/${order._id}`;
        }
    };

    const handleWhatsapp = (phone) => {
        if (!phone) return;
        const cleanPhone = phone.toString().replace(/\D/g, '');
        const target = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
        window.open(`https://wa.me/${target}`, '_blank');
    };

    return (
        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <TableContainer
                sx={{
                    overflowX: 'auto',
                    '&::-webkit-scrollbar': { height: '6px' },
                    '&::-webkit-scrollbar-track': { backgroundColor: '#e0f2f1', borderRadius: '10px' },
                    '&::-webkit-scrollbar-thumb': { backgroundColor: '#009688', borderRadius: '10px' },
                    '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#00796b' },
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#009688 #e0f2f1',
                }}
            >
                <Table>
                    <TableHead>
                        <TableRow sx={{ backgroundColor: 'grey.100' }}>
                            <TableCell padding="checkbox">
                                <Checkbox
                                    indeterminate={selectedOrders.length > 0 && selectedOrders.length < orders.length}
                                    checked={orders.length > 0 && selectedOrders.length === orders.length}
                                    onChange={onSelectAllOrders}
                                    inputProps={{ 'aria-label': 'select all orders' }}
                                />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Sl No</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Order ID</TableCell>
                            {orderType === 'professional' && (
                                <TableCell sx={{ fontWeight: 700 }}>Provider</TableCell>
                            )}
                            <TableCell sx={{ fontWeight: 700 }}>Service</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Lead Source / Date</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                            {orderType !== 'verified' && (
                                <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
                            )}
                            <TableCell sx={{ fontWeight: 700 }} align="center">
                                Actions
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                                    <CircularProgress size={40} />
                                </TableCell>
                            </TableRow>
                        ) : orders.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                                    <Typography variant="h6" color="textSecondary">No orders found</Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            orders.map((order, index) => (
                                <TableRow
                                    key={order._id}
                                    hover
                                    selected={isSelected(order._id)}
                                    sx={{
                                        '&:last-child td, &:last-child th': { border: 0 },
                                        borderLeft: isAttentionRequiredRow(order, orderType) ? '8px solid #f44336' : 'inherit',
                                        backgroundColor: isAttentionRequiredRow(order, orderType) ? 'rgba(244, 67, 54, 0.08)' : 'inherit',
                                    }}
                                >
                                    <TableCell padding="checkbox">
                                        <Checkbox
                                            checked={isSelected(order._id)}
                                            onChange={(event) => onSelectOrder(event, order._id)}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight={600}>
                                            {page * rowsPerPage + index + 1}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight={600} color="primary">
                                            {order.orderId || order._id?.slice(-8).toUpperCase()}
                                        </Typography>
                                    </TableCell>

                                    {orderType === 'professional' && (
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>
                                                {order.provider?.businessName || order.providerSnapshot?.businessName || '-'}
                                            </Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                {order.provider?.providerPhone || order.providerSnapshot?.phone || ''}
                                            </Typography>
                                        </TableCell>
                                    )}

                                    <TableCell>
                                        <Typography variant="body2" fontWeight={600}>
                                            {orderType === 'professional'
                                                ? (order.services?.[0]?.serviceName || order.serviceSnapshot?.serviceName || '-')
                                                : (order.service?.serviceName || order.serviceId?.serviceName || '-')}
                                        </Typography>
                                        {orderType === 'professional' &&
                                            (order.services?.[0]?.serviceCategory || order.services?.[0]?.serviceSubcategory) && (
                                            <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                                                {[
                                                    order.services?.[0]?.serviceCategory,
                                                    order.services?.[0]?.serviceSubcategory,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' › ')}
                                            </Typography>
                                        )}
                                        {(order.provider?.businessName || order.providerSnapshot?.businessName) && (
                                            <Typography variant="caption" color="primary.main" sx={{ display: 'block', fontWeight: 600 }}>
                                                Provider: {order.provider?.businessName || order.providerSnapshot?.businessName}
                                            </Typography>
                                        )}
                                        {orderType !== 'professional' && (
                                            <Typography variant="caption" color="textSecondary">
                                                {order.category?.categoryName || order.categoryId?.categoryName || ''}
                                            </Typography>
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        <Typography variant="body2" fontWeight={600}>
                                            {order.user?.name || order.userId?.name || order.userSnapshot?.name || '-'}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                                            {order.user?.phone || order.userId?.phone || order.userSnapshot?.phone || '-'}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                            {order.sourceOfLead || '-'}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                                            {formatDate(order.createdAt)}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <StatusBadge
                                            status={orderType === 'professional' ? order.orderStatus : order.status}
                                            variant={orderType}
                                        />
                                    </TableCell>

                                    {orderType !== 'verified' && (
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={700} color="success.main">
                                                ₹{order.amount || order.totalAmount || '0.00'}
                                            </Typography>
                                        </TableCell>
                                    )}

                                    <TableCell align="center">
                                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                                            <Tooltip title="View Details">
                                                <IconButton
                                                    size="small"
                                                    sx={{ backgroundColor: '#fa896b', color: '#fff', '&:hover': { backgroundColor: '#e9795d' } }}
                                                    onClick={() => handleViewOrder(order)}
                                                >
                                                    <IconEye size={18} />
                                                </IconButton>
                                            </Tooltip>

                                            {(order.user?.phone || order.userId?.phone || order.userSnapshot?.phone) && (
                                                <Tooltip title="WhatsApp Customer">
                                                    <IconButton
                                                        size="small"
                                                        sx={{ backgroundColor: '#25D366', color: '#fff', '&:hover': { backgroundColor: '#128C7E' } }}
                                                        onClick={() => handleWhatsapp(order.user?.phone || order.userId?.phone || order.userSnapshot?.phone)}
                                                    >
                                                        <IconBrandWhatsapp size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                            )}

                                            {onAssignProvider && (
                                                <Tooltip title="Assign View">
                                                    <IconButton
                                                        size="small"
                                                        sx={{ backgroundColor: '#009688', color: '#fff', '&:hover': { backgroundColor: '#00796b' } }}
                                                        onClick={() => onAssignProvider(order)}
                                                    >
                                                        <IconUserPlus size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                            )}

                                            {onDeleteOrder && (
                                                <Tooltip title="Delete Booking Permanently">
                                                    <IconButton
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: '#f44336',
                                                            color: '#fff',
                                                            '&:hover': { backgroundColor: '#d32f2f' }
                                                        }}
                                                        onClick={() => {
                                                            if (window.confirm('Are you sure you want to PERMANENTLY delete this booking from the database? This action cannot be undone.')) {
                                                                onDeleteOrder(order);
                                                            }
                                                        }}
                                                    >
                                                        <IconTrash size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                            )}

                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <TablePagination
                component="div"
                count={totalCount}
                page={page}
                onPageChange={onPageChange}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={onRowsPerPageChange}
                rowsPerPageOptions={[10, 25, 50, 100]}
            />
        </Paper>
    );
};

export default OrderTable;
