import api from './api';

const multipartConfig = { headers: { 'Content-Type': 'multipart/form-data' } };

export const userService = {
  async getProfile() {
    const { data } = await api.get('/users/profile');
    return data.user;
  },

  async updateProfile(values) {
    const { data } = await api.put('/users/profile', values);
    return data.user;
  },

  async uploadAvatar(file) {
    const body = new FormData();
    body.append('image', file);
    const { data } = await api.post('/users/profile/avatar', body, multipartConfig);
    return data.user;
  },

  async getOrderHistory() {
    const { data } = await api.get('/users/profile/orders');
    return data.orders;
  },
};
