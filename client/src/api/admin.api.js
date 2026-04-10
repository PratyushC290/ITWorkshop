import api from './axios';

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getPendingRestaurants: () => api.get('/admin/verify/restaurants'),
  getPendingRiders: () => api.get('/admin/verify/riders'),
  verifyRestaurant: (id, data) => api.put(`/admin/restaurants/${id}/verify`, data),
  verifyRider: (id, data) => api.put(`/admin/riders/${id}/verify`, data),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUserStatus: (id) => api.patch('/admin/users/${id}/toggle-status'),
  getOrders: (params) => api.get('/admin/orders', { params }),
};
