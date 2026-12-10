import api from './api';

function toFormData(values) {
  const formData = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value instanceof File ? value : String(value));
    }
  });
  return formData;
}

const multipartConfig = { headers: { 'Content-Type': 'multipart/form-data' } };

export const adminService = {
  async getStats() {
    const { data } = await api.get('/admin/stats');
    return data.stats;
  },

  async getUsers(query = '') {
    const { data } = await api.get('/admin/users', { params: { q: query } });
    return data.users;
  },

  async getUserOrders(id) {
    const { data } = await api.get(`/admin/users/${id}/orders`);
    return data.orders;
  },

  async setUserActive(id, isActive) {
    const { data } = await api.patch(`/admin/users/${id}/status`, { isActive });
    return data.user;
  },

  async getProducts() {
    const { data } = await api.get('/admin/products');
    return data.products;
  },

  async createProduct(values) {
    const { data } = await api.post('/admin/products', toFormData(values), multipartConfig);
    return data.product;
  },

  async updateProduct(id, values) {
    const { data } = await api.put(`/admin/products/${id}`, toFormData(values), multipartConfig);
    return data.product;
  },

  async setProductStock(id, stockQuantity) {
    const { data } = await api.patch(`/admin/products/${id}/stock`, { stockQuantity });
    return data.product;
  },

  async setProductActive(id, isActive) {
    const { data } = await api.patch(`/admin/products/${id}/status`, { isActive });
    return data.product;
  },

  async getCategories() {
    const { data } = await api.get('/admin/categories');
    return data.categories;
  },

  async createCategory(values) {
    const { data } = await api.post('/admin/categories', toFormData(values), multipartConfig);
    return data.category;
  },

  async updateCategory(id, values) {
    const { data } = await api.put(`/admin/categories/${id}`, toFormData(values), multipartConfig);
    return data.category;
  },

  async deleteCategory(id) {
    const { data } = await api.delete(`/admin/categories/${id}`);
    return data;
  },
};
