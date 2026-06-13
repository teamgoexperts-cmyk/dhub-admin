import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
} from '@mui/material';
import { IconDownload } from '@tabler/icons-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import PageContainer from 'src/components/container/PageContainer';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import { URLS } from 'src/Url';
import { exportRowsToExcel } from 'src/utils/tableExport';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [
    { to: '/', title: 'Home' },
    { title: 'Website Leads' },
];

const WebsiteLeads = () => {
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedLeadIds, setSelectedLeadIds] = useState([]);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

    const getAuthHeader = () => {
        const user = localStorage.getItem('user');
        const token = user ? JSON.parse(user)?.token : '';
        return { Authorization: `Bearer ${token}` };
    };

    const fetchLeads = async () => {
        setLoading(true);
        try {
            const response = await axios.get(URLS.GetWebsiteLeads, {
                headers: getAuthHeader()
            });
            if (response.data.success) {
                setLeads(response.data.data);
                setSelectedLeadIds([]);
            }
        } catch (error) {
            console.error('Error fetching leads:', error);
            toast.error('Failed to fetch leads');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeads();
    }, []);

    const handleExportExcel = () => {
        exportRowsToExcel({
            rows: leads,
            fileName: `website-leads-${new Date().toISOString().slice(0, 10)}.xls`,
            columns: [
                { label: 'S.No', value: (_row, index) => index + 1 },
                { label: 'Name', value: 'name' },
                { label: 'Email', value: 'email' },
                { label: 'WhatsApp', value: 'whatsapp' },
                { label: 'Role', value: 'iam' },
                { label: 'Message', value: 'message' },
                { label: 'Verification', value: (row) => (row.isVerified ? 'Verified' : 'Pending') },
                { label: 'Submitted Date', value: (row) => (row.logCreatedDate ? new Date(row.logCreatedDate).toLocaleString() : 'N/A') },
            ],
        });
        toast.success('Excel download started');
    };

    const allSelected = leads.length > 0 && selectedLeadIds.length === leads.length;
    const partiallySelected = selectedLeadIds.length > 0 && selectedLeadIds.length < leads.length;

    const handleSelectAll = (event) => {
        setSelectedLeadIds(event.target.checked ? leads.map((lead) => lead._id).filter(Boolean) : []);
    };

    const handleSelectLead = (leadId) => {
        setSelectedLeadIds((previous) =>
            previous.includes(leadId)
                ? previous.filter((id) => id !== leadId)
                : [...previous, leadId],
        );
    };

    const handleBulkDelete = () => {
        if (!selectedLeadIds.length) return;
        setConfirmDialogOpen(true);
    };

    const confirmBulkDelete = async () => {
        setConfirmDialogOpen(false);
        setBulkDeleting(true);
        try {
            const response = await axios.post(
                URLS.BulkDeleteWebsiteLeads,
                { ids: selectedLeadIds },
                { headers: getAuthHeader() },
            );
            toast.success(response.data?.message || 'Leads deleted successfully');
            setSelectedLeadIds([]);
            fetchLeads();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete leads');
        } finally {
            setBulkDeleting(false);
        }
    };

    return (
        <PageContainer title="Website Leads" description="Leads from website contact form">
            <Breadcrumb title="Website Leads" items={BCrumb} />
            <Box sx={{ p: 3 }}>
                <Box display="flex" justifyContent="flex-end" gap={1} mb={2}>
                    <Button
                        variant="contained"
                        startIcon={<IconDownload size={18} />}
                        onClick={handleExportExcel}
                        disabled={loading || leads.length === 0}
                        sx={excelButtonSx}
                    >
                        Excel
                    </Button>
                    {selectedLeadIds.length > 0 && (
                        <Button
                            variant="contained"
                            color="error"
                            onClick={handleBulkDelete}
                            disabled={bulkDeleting}
                        >
                            {bulkDeleting ? 'Deleting...' : `Delete (${selectedLeadIds.length})`}
                        </Button>
                    )}
                </Box>
                <TableContainer component={Paper}>
                    <Table sx={{ minWidth: 650 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell padding="checkbox">
                                    <Checkbox
                                        checked={allSelected}
                                        indeterminate={partiallySelected}
                                        onChange={handleSelectAll}
                                        disabled={loading || leads.length === 0}
                                    />
                                </TableCell>
                                <TableCell>S/No</TableCell>
                                <TableCell>Lead Info</TableCell>
                                <TableCell>Role (I am)</TableCell>
                                <TableCell>Message</TableCell>
                                <TableCell>Verification</TableCell>
                                <TableCell>Submitted Date</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center">Loading...</TableCell>
                                </TableRow>
                            ) : leads.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center">No leads found</TableCell>
                                </TableRow>
                            ) : (
                                leads.map((lead, index) => (
                                    <TableRow key={lead._id} selected={selectedLeadIds.includes(lead._id)}>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selectedLeadIds.includes(lead._id)}
                                                onChange={() => handleSelectLead(lead._id)}
                                            />
                                        </TableCell>
                                        <TableCell>{index + 1}</TableCell>
                                        <TableCell>
                                            <Typography variant="subtitle1">{lead.name}</Typography>
                                            <Typography variant="body2" color="textSecondary">{lead.email}</Typography>
                                            <Typography variant="body2" color="textSecondary">WA: {lead.whatsapp}</Typography>
                                        </TableCell>
                                        <TableCell>{lead.iam}</TableCell>
                                        <TableCell sx={{ maxWidth: 300, whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                            {lead.message}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={lead.isVerified ? "Verified" : "Pending"}
                                                color={lead.isVerified ? "success" : "warning"}
                                                size="small"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {lead.logCreatedDate ? new Date(lead.logCreatedDate).toLocaleString() : 'N/A'}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
            <Dialog open={confirmDialogOpen} onClose={() => setConfirmDialogOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Confirm Deletion</DialogTitle>
                <DialogContent>
                    Are you sure you want to delete {selectedLeadIds.length} selected lead(s)?
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirmDialogOpen(false)} variant="outlined">
                        Cancel
                    </Button>
                    <Button onClick={confirmBulkDelete} variant="contained" color="error">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </PageContainer>
    );
};

export default WebsiteLeads;
