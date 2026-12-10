import api from './api';

export const cartService = {
  async getCart() {
    const { data } = await api.get('/cart');
    return data.cart;
  },

  async addItem(productId, quantity) {
    const { data } = await api.post('/cart/items', { productId, quantity });
    return data.cart;
  },

  async updateItem(productId, quantity) {
    const { data } = await api.patch(`/cart/items/${productId}`, { quantity });
    return data.cart;
  },

  async removeItem(productId) {
    const { data } = await api.delete(`/cart/items/${productId}`);
    return data.cart;
  },

  async checkout() {
    const { data } = await api.post('/orders/checkout');
    return data.order;
  },
};
