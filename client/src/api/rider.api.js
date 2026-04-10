import api from './axios';

export const riderAPI = {
  createProfile: (data) => api.post('/riders/profile', data),
  getProfile: () => api.get('/riders/profile'),
  updateLocation: (data) => api.patch('/riders/location', data),
  updateAvailability: (data) => api.patch('/riders/availability', data),
  getActiveDelivery: () => api.get('/riders/active-delivery'),
  acceptDelivery: (orderId) => api.post(`/riders/accept/${orderId}`),
  completeDelivery: (orderId) => api.post(`/riders/complete/${orderId}`),
  getOrders: (params) => api.get('/riders/orders', { params }),
  getEarnings: () => api.get('/riders/earnings'),
};
