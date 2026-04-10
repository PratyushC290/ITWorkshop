export const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);

export const formatDateTime = (value) => {
  if (!value) return 'NA';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const formatStatusLabel = (status = '') =>
  status
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const getStatusBadgeClass = (status = '') => {
  switch (status) {
    case 'delivered':
    case 'approved':
    case 'completed':
      return 'badge-success';
    case 'cancelled':
    case 'rejected':
    case 'failed':
      return 'badge-error';
    case 'confirmed':
    case 'preparing':
    case 'picked_up':
    case 'on_the_way':
      return 'badge-primary';
    default:
      return 'badge-warning';
  }
};

export const getDashboardRoute = (role) => {
  switch (role) {
    case 'restaurant':
      return '/restaurant/dashboard';
    case 'rider':
      return '/rider/dashboard';
    case 'admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
};

export const getApiErrorMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message ||
  error?.response?.data?.errors?.[0]?.message ||
  error?.message ||
  fallback;
