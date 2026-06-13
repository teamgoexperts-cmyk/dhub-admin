import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Chip,
    CircularProgress,
    Tooltip,
} from '@mui/material';
import {
    IconX,
    IconUserPlus,
    IconEye,
    IconAlertTriangle,
    IconRefresh
} from '@tabler/icons-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import URLS from '../../../URLS';

const AttentionRequiredDialog = ({ open, onClose, onAssign, onView }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchAttentionRequired = async () => {
        setLoading(true);
        try {
            const user = localStorage.getItem('user');
            const token = user ? JSON.parse(user)?.token || '' : '';
            
            const response = await axios.get(URLS.GetVerifiedPartnerOrders, {
                headers: { Authorization: `Bearer ${token}` },
                params: { slaOnly: true, limit: 100 }
            });

            if (response.data.success) {
                setOrders(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching attention required orders:', error);
            toast.error('Failed to load priority orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open) {
            fetchAttentionRequired();
        }
    }, [open]);

    const getStatusChip = (status) => {
        const s = (status || '').toLowerCase();
        if (s === 'orderacceptedbyadmin') return <Chip label="Admin Accepted" color="info" size="small" />;
        if (s === 'cancelledbyprovider') return <Chip label="Provider Cancelled" color="error" size="small" />;
        return <Chip label={status || 'Unknown'} variant="outlined" size="small" />;
    };

    return (
        <Dialog 
            open={open} 
            onClose={onClose} 
            maxWidth="lg" 
            fullWidth
            PaperProps={{
                sx: { borderRadius: '16px', minHeight: '60vh' }
            }}
        >
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#fdf2f2' }}>
                <Box display="flex" alignItems="center" gap={1}>
                    <IconAlertTriangle color="#d32f2f" size={24} />
                    <Typography variant="h5" fontWeight={700} color="#d32f2f">
                        Attention Required Bookings
                    </Typography>
                </Box>
                <Box>
                    <IconButton onClick={fetchAttentionRequired} sx={{ mr: 1 }}>
                        <IconRefresh size={20} />
                    </IconButton>
                    <IconButton onClick={onClose}>
                        <IconX size={20} />
                    </IconButton>
                </Box>
            </DialogTitle>
            <DialogContent sx={{ p: 0 }}>
                {loading ? (
                    <Box display="flex" justifyContent="center" alignItems="center" p={10}>
                        <CircularProgress />
                    </Box>
                ) : orders.length === 0 ? (
                    <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" p={10}>
                        <Typography variant="h6" color="text.secondary">No bookings require immediate attention</Typography>
                    </Box>
                ) : (
                    <TableContainer>
                        <Table stickyHeader>
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 700 }}>Order ID</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Service</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>SLA Reason</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {orders.map((order) => (
                                    <TableRow key={order._id} hover>
                                        <TableCell sx={{ fontWeight: 600 }}>{order.orderId}</TableCell>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>
                                                {order.user?.name || 'Unknown'}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {order.user?.phone || ''}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">
                                                {order.service?.serviceName || 'Unknown Service'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {getStatusChip(order.status)}
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="error.main" fontWeight={500}>
                                                {order.slaReason || (order.status === 'cancelledByProvider' ? 'Provider Cancelled order after assigning' : 'Order pending provider assignment')}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Box display="flex" justifyContent="flex-end" gap={1}>
                                                <Tooltip title="View Details">
                                                    <IconButton 
                                                        size="small" 
                                                        onClick={() => onView(order)}
                                                        sx={{ color: 'primary.main', bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main', color: 'white' } }}
                                                    >
                                                        <IconEye size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Assign View">
                                                    <IconButton 
                                                        size="small" 
                                                        onClick={() => onAssign(order)}
                                                        sx={{ color: 'success.main', bgcolor: 'success.light', '&:hover': { bgcolor: 'success.main', color: 'white' } }}
                                                    >
                                                        <IconUserPlus size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </DialogContent>
            <DialogActions sx={{ p: 2, borderTop: '1px solid #eee' }}>
                <Button onClick={onClose} variant="outlined" color="inherit">
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AttentionRequiredDialog;
