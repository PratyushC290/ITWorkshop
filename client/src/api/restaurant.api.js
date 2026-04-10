import api from './axios';

export const restaurantAPI = {
  // Public
  getAll: (params) => api.get('/restaurants', { params }),
  getById: (id) => api.get(`/restaurants/${id}`),
  getMenu: (id, params) => api.get(`/restaurants/${id}/menu`, { params }),

  // Owner
  create: (data) => api.post('/restaurants', data),
  getMyRestaurant: () => api.get('/restaurants/me/profile'),
  update: (data) => api.put('/restaurants/me/profile', data),
  deleteRestaurant: () => api.delete('/restaurants/me/profile'),

  // Menu management
  getMyMenu: () => api.get('/restaurants/me/menu'),
  addMenuItem: (data) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'image' && value instanceof File) {
        formData.append('image', value);
      } else if (key === 'tags' && Array.isArray(value)) {
        value.forEach((tag) => formData.append('tags', tag));
      } else {
        formData.append(key, value);
      }
    });
    return api.post('/restaurants/me/menu', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  updateMenuItem: (itemId, data) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'image' && value instanceof File) {
        formData.append('image', value);
      } else if (key === 'tags' && Array.isArray(value)) {
        value.forEach((tag) => formData.append('tags', tag));
      } else if (value !== null && value !== undefined) {
        formData.append(key, value);
      }
    });
    return api.put(`/restaurants/me/menu/${itemId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteMenuItem: (itemId) => api.delete(`/restaurants/me/menu/${itemId}`),
};
