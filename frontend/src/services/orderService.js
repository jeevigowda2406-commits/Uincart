import api from './api';

export const orderService = {
  async getMyOrders() {
    const { data } = await api.get('/orders/mine');
    return data.orders;
  },

  async getMyOrder(id) {
    const { data } = await api.get(`/orders/${id}`);
    return data.order;
  },

  async cancelMyOrder(id) {
    const { data } = await api.patch(`/orders/${id}/cancel`);
    return data.order;
  },

  async getAdminOrders(status = 'all') {
    const { data } = await api.get('/admin/orders', { params: { status } });
    return data.orders;
  },

  async getAdminOrder(id) {
    const { data } = await api.get(`/admin/orders/${id}`);
    return data.order;
  },

  async updateAdminStatus(id, status) {
    const { data } = await api.patch(`/admin/orders/${id}/status`, { status });
    return data.order;
  },

  async verifyPickupCode(pickupCode) {
    const { data } = await api.post('/admin/orders/verify-code', { pickupCode });
    return data.order;
  },

  async confirmCollection(id, pickupCode) {
    const { data } = await api.post(`/admin/orders/${id}/confirm-collection`, { pickupCode });
    return data.order;
  },
};
