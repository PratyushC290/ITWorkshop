import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useNotificationSound } from './hooks/useNotificationSound';
import Navbar from './components/layout/Navbar';
import Loader from './components/common/Loader';
import { getDashboardRoute } from './utils/app';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Customer pages
import Home from './pages/customer/Home';
import RestaurantDetail from './pages/customer/RestaurantDetail';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import OrderTracking from './pages/customer/OrderTracking';
import MyOrders from './pages/customer/MyOrders';

// Restaurant pages
import RestaurantDashboard from './pages/restaurant/Dashboard';
import MenuManager from './pages/restaurant/MenuManager';
import OrderManager from './pages/restaurant/OrderManager';

// Rider pages
import RiderDashboard from './pages/rider/RiderDashboard';
import ActiveDelivery from './pages/rider/ActiveDelivery';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import Verifications from './pages/admin/Verifications';
import Profile from './pages/profile/Profile';

// Route guard with role-based redirect
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, loading } = useAuth();
  
  if (loading) return <Loader size="lg" text="Checking auth..." />;
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardRoute(role)} replace />;
  }
  
  return children;
};

// Customer-only route - non-customers go to their dashboard
const CustomerRoute = ({ children }) => {
  const { isAuthenticated, role, loading } = useAuth();
  
  if (loading) return <Loader size="lg" text="Checking auth..." />;
  
  // If not authenticated, go to login
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  // If authenticated but not a customer, redirect to their dashboard
  if (role && role !== 'customer') return <Navigate to={getDashboardRoute(role)} replace />;
  
  return children;
};

// Prevent authenticated users from accessing auth pages
const PublicRoute = ({ children }) => {
  const { isAuthenticated, role, loading } = useAuth();
  
  if (loading) return <Loader size="lg" text="Loading..." />;
  
  if (isAuthenticated) {
    return <Navigate to={getDashboardRoute(role)} replace />;
  }
  
  return children;
};

// Home route - redirect non-customers to their dashboard
const HomeRoute = () => {
  const { isAuthenticated, role, loading } = useAuth();
  
  if (loading) return <Loader size="lg" text="Loading..." />;
  
  // If authenticated and not a customer, redirect to their dashboard
  if (isAuthenticated && role && role !== 'customer') {
    return <Navigate to={getDashboardRoute(role)} replace />;
  }
  
  // Otherwise show home
  return <Home />;
};

const App = () => {
  const { loading } = useAuth();

  // Initialize sound notification listener
  useNotificationSound();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Loader size="lg" text="Loading Zomato Clone..." />
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main>
        <Routes>
          {/* Public - only customers or unauthenticated users */}
          <Route path="/" element={<HomeRoute />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          
          {/* Restaurant detail is public - anyone can browse */}
          <Route path="/restaurant/:id" element={<RestaurantDetail />} />
          
          <Route path="/profile" element={<ProtectedRoute allowedRoles={['customer', 'restaurant', 'rider', 'admin']}><Profile /></ProtectedRoute>} />

          {/* Customer Only - requires login and customer role */}
          <Route path="/cart" element={<CustomerRoute><Cart /></CustomerRoute>} />
          <Route path="/checkout" element={<CustomerRoute><Checkout /></CustomerRoute>} />
          <Route path="/orders" element={<CustomerRoute><MyOrders /></CustomerRoute>} />
          <Route path="/orders/:id/track" element={<CustomerRoute><OrderTracking /></CustomerRoute>} />

          {/* Restaurant Only */}
          <Route path="/restaurant/dashboard" element={<ProtectedRoute allowedRoles={['restaurant']}><RestaurantDashboard /></ProtectedRoute>} />
          <Route path="/restaurant/menu" element={<ProtectedRoute allowedRoles={['restaurant']}><MenuManager /></ProtectedRoute>} />
          <Route path="/restaurant/orders" element={<ProtectedRoute allowedRoles={['restaurant']}><OrderManager /></ProtectedRoute>} />

          {/* Rider Only */}
          <Route path="/rider/dashboard" element={<ProtectedRoute allowedRoles={['rider']}><RiderDashboard /></ProtectedRoute>} />
          <Route path="/rider/delivery" element={<ProtectedRoute allowedRoles={['rider']}><ActiveDelivery /></ProtectedRoute>} />

          {/* Admin Only */}
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/verifications" element={<ProtectedRoute allowedRoles={['admin']}><Verifications /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
};

export default App;
