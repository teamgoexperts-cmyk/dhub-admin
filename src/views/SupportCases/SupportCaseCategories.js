import React, { useState, useEffect, useCallback } from 'react';
import {
    Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
    IconButton, Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import { IconPlus, IconEdit, IconTrash, IconSeeding, IconDownload } from '@tabler/icons-react';
import { DataGrid } from '@mui/x-data-grid';
import { toast } from 'react-toastify';
import axios from 'axios';
import Breadcrumb from 'src/layouts/full/shared/breadcrumb/Breadcrumb';
import PageContainer from 'src/components/container/PageContainer';
import ParentCard from 'src/components/shared/ParentCard';
import { URLS } from 'src/Url';
import { exportRowsToExcel } from 'src/utils/tableExport';
import { excelButtonSx } from 'src/utils/excelButtonStyle';

const BCrumb = [
    { to: '/', title: 'Home' },
    { title: 'Support Cases' },
];

const getToken = () => localStorage.getItem('token');
const authHeader = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

const EMPTY_FORM = { name: '', description: '', order: 0 };

const SupportCaseCategories = () => {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [seeding, setSeeding] = useState(false);
    const [selectionModel, setSelectionModel] = useState([]);
    const [bulkDeleting, setBulkDeleting] = useState(false);

    const fetchCategories = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get(URLS.SupportCaseCategories, authHeader());
            setRows(res.data.data || []);
            setSelectionModel([]);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to fetch categories');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchCategories(); }, [fetchCategories]);

    const openAdd = () => { setEditId(null); setForm(EMPTY_FORM); setDialogOpen(true); };
    const openEdit = (row) => { setEditId(row._id); setForm({ name: row.name, description: row.description || '', order: row.order || 0 }); setDialogOpen(true); };
    const closeDialog = () => { setDialogOpen(false); setEditId(null); setForm(EMPTY_FORM); };

    const handleSave = async () => {
        if (!form.name.trim()) { toast.error('Name is required'); return; }
        setSaving(true);
        try {
            if (editId) {
                await axios.put(URLS.SupportCaseCategoryById(editId), form, authHeader());
                toast.success('Category updated successfully');
            } else {
                await axios.post(URLS.SupportCaseCategories, form, authHeader());
                toast.success('Category created successfully');
            }
            closeDialog();
            fetchCategories();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save category');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (row) => {
        try {
            await axios.put(URLS.SupportCaseCategoryById(row._id), { status: row.status === 'active' ? 'inactive' : 'active' }, authHeader());
            toast.success('Status updated');
            fetchCategories();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to update status');
        }
    };

    const handleDelete = async () => {
        try {
            await axios.delete(URLS.SupportCaseCategoryById(deleteId), authHeader());
            toast.success('Category deleted');
            setDeleteId(null);
            fetchCategories();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete');
            setDeleteId(null);
        }
    };

    const handleBulkDelete = async () => {
        if (!selectionModel.length) { toast.error('Please select categories to delete'); return; }
        if (!window.confirm(`Delete ${selectionModel.length} selected support case categor${selectionModel.length === 1 ? 'y' : 'ies'}?`)) return;

        setBulkDeleting(true);
        try {
            await Promise.all(selectionModel.map((id) => axios.delete(URLS.SupportCaseCategoryById(id), authHeader())));
            toast.success('Selected categories deleted');
            setSelectionModel([]);
            fetchCategories();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete selected categories');
        } finally {
            setBulkDeleting(false);
        }
    };

    const handleExportExcel = () => {
        exportRowsToExcel({
            rows,
            fileName: `support-case-categories-${new Date().toISOString().slice(0, 10)}.xls`,
            columns: [
                { label: 'S.No', value: (_row, index) => index + 1 },
                { label: 'Order', value: 'order' },
                { label: 'Name', value: 'name' },
                { label: 'Description', value: 'description' },
                { label: 'Status', value: 'status' },
            ],
        });
        toast.success('Excel download started');
    };

    const handleSeed = async () => {
        setSeeding(true);
        try {
            const res = await axios.post(URLS.SeedSupportCaseCategories, {}, authHeader());
            toast.success('Seed completed');
            fetchCategories();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Seed failed');
        } finally {
            setSeeding(false);
        }
    };

    const columns = [
        { field: 'order', headerName: 'Order', width: 80 },
        { field: 'name', headerName: 'Name', flex: 1, minWidth: 180 },
        { field: 'description', headerName: 'Description', flex: 2, minWidth: 220 },
        {
            field: 'status', headerName: 'Status', width: 130,
            renderCell: ({ row }) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Switch checked={row.status === 'active'} size="small" onChange={() => handleToggleStatus(row)} />
                    <Chip label={row.status} size="small" color={row.status === 'active' ? 'success' : 'default'} />
                </Box>
            )
        },
        {
            field: 'actions', headerName: 'Actions', width: 100, sortable: false,
            renderCell: ({ row }) => (
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(row)}><IconEdit size={16} /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => setDeleteId(row._id)}><IconTrash size={16} /></IconButton>
                    </Tooltip>
                </Box>
            )
        },
    ];

    return (
        <PageContainer title="Support Case Categories" description="Manage support case categories">
            <Breadcrumb title="Support Case Categories" items={BCrumb} />
            <ParentCard title="Support Case Categories">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 2 }}>
                    <Button
                        variant="contained"
                        startIcon={<IconDownload size={16} />}
                        onClick={handleExportExcel}
                        disabled={loading || rows.length === 0}
                        size="small"
                        sx={excelButtonSx}
                    >
                        Excel
                    </Button>
                    {selectionModel.length > 0 && (
                        <Button
                            variant="outlined"
                            color="error"
                            startIcon={<IconTrash size={16} />}
                            onClick={handleBulkDelete}
                            disabled={bulkDeleting}
                            size="small"
                        >
                            {bulkDeleting ? 'Deleting...' : `Delete (${selectionModel.length})`}
                        </Button>
                    )}
                    <Button
                        variant="outlined"
                        startIcon={<IconSeeding size={16} />}
                        onClick={handleSeed}
                        disabled={seeding}
                        size="small"
                    >
                        {seeding ? 'Seeding...' : 'Seed Defaults'}
                    </Button>
                    <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={openAdd} size="small">
                        Add Category
                    </Button>
                </Box>

                <DataGrid
                    rows={rows}
                    columns={columns}
                    getRowId={(row) => row._id}
                    loading={loading}
                    checkboxSelection
                    rowSelectionModel={selectionModel}
                    onRowSelectionModelChange={(newSelection) => setSelectionModel(newSelection)}
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                    disableRowSelectionOnClick
                    autoHeight
                />
            </ParentCard>

            {/* Add/Edit Dialog */}
            <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
                <DialogTitle>{editId ? 'Edit Category' : 'Add Category'}</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
                    <TextField
                        label="Name *"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        fullWidth
                        size="small"
                    />
                    <TextField
                        label="Description"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        fullWidth
                        size="small"
                        multiline
                        rows={2}
                    />
                    <TextField
                        label="Display Order"
                        type="number"
                        value={form.order}
                        onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                        fullWidth
                        size="small"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
                    <Button variant="contained" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirm Dialog */}
            <Dialog open={!!deleteId} onClose={() => setDeleteId(null)} maxWidth="xs" fullWidth>
                <DialogTitle>Delete Category</DialogTitle>
                <DialogContent>
                    <Typography>Are you sure you want to permanently delete this category?</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteId(null)}>Cancel</Button>
                    <Button variant="contained" color="error" onClick={handleDelete}>Delete</Button>
                </DialogActions>
            </Dialog>
        </PageContainer>
    );
};

export default SupportCaseCategories;
