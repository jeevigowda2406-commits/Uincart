import api from './api';

export const catalogService = {
  async getCategories() {
    const { data } = await api.get('/categories');
    return data.categories || [];
  },

  async getProducts(params = {}) {
    const { data } = await api.get('/products', { params });
    return data;
  },

  async getProductById(id) {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },
};
