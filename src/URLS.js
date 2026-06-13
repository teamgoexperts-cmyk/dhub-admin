import { getAdminApiBaseUrl } from './config/apiEnv';

const API_BASE = `${getAdminApiBaseUrl().replace(/\/$/, '')}/v1/dhubApi/admin`;

// Unified Bookings APIs
const URLS = {
    // Global Settings
    GetGobalSettings: `${API_BASE}/globalsetting/getglobalsetting`,
    EditGobalSettings: `${API_BASE}/globalsetting/updateglobalsettings`,
    FileBase: `${getAdminApiBaseUrl().replace(/\/$/, '')}/`,

    // Verified Partner Orders
    GetVerifiedPartnerOrders: `${API_BASE}/orders/verified-partner`,
    ExportVerifiedPartnerOrders: `${API_BASE}/orders/verified-partner/export`,
    GetVerifiedPartnerStats: `${API_BASE}/orders/verified-partner/stats`,

    // Professional Orders
    GetProfessionalOrders: `${API_BASE}/orders/professional`,
    ExportProfessionalOrders: `${API_BASE}/orders/professional/export`,
    GetProfessionalStats: `${API_BASE}/orders/professional/stats`,

    // Analytics
    GetBookingsAnalytics: `${API_BASE}/orders/analytics`,

    // Single Order Details
    GetOrderById: (orderId) => `${API_BASE}/orders/${orderId}`,

    // Assign Provider
    AssignProviderToOrder: (orderId) => `${API_BASE}/orders/${orderId}/assign-provider`,

    // Update Status
    UpdateOrderStatus: (orderId) => `${API_BASE}/orders/${orderId}/status`,

    // Clear SLA
    ClearOrderSla: (orderId) => `${API_BASE}/orders/${orderId}/clear-sla`,

    // Delete Order
    DeleteOrder: (orderId) => `${API_BASE}/orders/${orderId}`,

    // Bulk Delete Orders
    BulkDeleteOrders: `${API_BASE}/orders/bulk-delete`,

    // Tracking
    GetTrackingTrace: (orderId) => `${API_BASE}/tracking/trace/${orderId}`,
    GetTrackingConfig: `${API_BASE}/tracking/config`,
};

export default URLS;
