import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  async login(identifier, password) {
    const { data } = await api.post('/auth/login', { identifier, password });
    return data;
  },

  async me() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  async changePassword(currentPassword, newPassword) {
    const { data } = await api.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return data;
  },
};
