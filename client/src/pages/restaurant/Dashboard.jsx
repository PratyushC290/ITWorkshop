import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { restaurantAPI } from '../../api/restaurant.api';
import { orderAPI } from '../../api/order.api';
import { useSocket } from '../../contexts/SocketContext';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';
import { FiPackage, FiDollarSign, FiStar, FiClock } from 'react-icons/fi';
import { formatCurrency, formatStatusLabel, getApiErrorMessage, getStatusBadgeClass } from '../../utils/app';

const Dashboard = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Setup Form State
  const [setupForm, setSetupForm] = useState({
    name: '', description: '', cuisine: 'Indian', phone: '', street: '', city: '', state: '', zipCode: ''
  });

  const { socket, joinRestaurantRoom } = useSocket();

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (restaurant?._id) {
      joinRestaurantRoom(restaurant._id);
    }
  }, [restaurant?._id, joinRestaurantRoom]);

  const fetchData = async () => {
    try {
      try {
        const { data: resData } = await restaurantAPI.getMyRestaurant();
        setRestaurant(resData.data);
      } catch (error) {
        if (error.response?.status === 404) {
          setRestaurant(null);
          setOrders([]);
          return;
        }
        throw error;
      }

      const { data: orderData } = await orderAPI.getRestaurantOrders({ limit: 10 });
      setOrders(orderData.data.orders || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to load restaurant dashboard'));
    }
    finally { setLoading(false); }
  };

  const fetchOrders = async () => {
    try {
      const { data: orderData } = await orderAPI.getRestaurantOrders({ limit: 10 });
      setOrders(orderData.data.orders || []);
    } catch (error) {
      if (error.response?.status !== 404) {
        toast.error(getApiErrorMessage(error, 'Failed to refresh orders'));
      }
    }
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: setupForm.name,
        description: setupForm.description,
        cuisine: [setupForm.cuisine],
        phone: setupForm.phone,
        address: {
          street: setupForm.street,
          city: setupForm.city,
          state: setupForm.state,
          zipCode: setupForm.zipCode
        },
        // Temporary dummy coordinates for setup
        location: { type: 'Point', coordinates: [72.877, 19.076] }
      };
      await restaurantAPI.create(payload);
      toast.success('Restaurant created successfully!');
      fetchData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to create restaurant'));
    }
  };

  const handleOpenToggle = async () => {
    if (!restaurant) return;

    try {
      const { data } = await restaurantAPI.update({
        isOpen: !restaurant.isOpen,
      });
      setRestaurant(data.data);
      toast.success(data.data.isOpen ? 'Restaurant is now open' : 'Restaurant is now closed');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update restaurant status'));
    }
  };

  // Listen for new orders via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleNewOrder = () => {
      toast.success('New order received');
      fetchOrders();
    };

    socket.on('order:new', handleNewOrder);
    return () => socket.off('order:new', handleNewOrder);
  }, [socket]);

  if (loading) return <Loader text="Loading dashboard..." />;

  if (!restaurant) {
    return (
      <div className="page container" style={{ maxWidth: '600px' }}>
        <div className="text-center mb-lg">
          <span style={{ fontSize: '64px' }}>🍽️</span>
          <h2 style={{ marginTop: '16px' }}>Set up your restaurant</h2>
          <p className="text-muted">Create your restaurant profile to start receiving orders</p>
        </div>
        
        <form onSubmit={handleSetup} className="card flex flex-col gap-md">
          <div className="input-group">
            <label>Restaurant Name</label>
            <input className="input" value={setupForm.name} onChange={e => setSetupForm({...setupForm, name: e.target.value})} required placeholder="Zomato Cafe" />
          </div>
          <div className="input-group">
            <label>Description</label>
            <input className="input" value={setupForm.description} onChange={e => setSetupForm({...setupForm, description: e.target.value})} placeholder="Best food in town" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
            <div className="input-group">
              <label>Primary Cuisine</label>
              <select className="input" value={setupForm.cuisine} onChange={e => setSetupForm({...setupForm, cuisine: e.target.value})}>
                <option value="Indian">Indian</option>
                <option value="Chinese">Chinese</option>
                <option value="Italian">Italian</option>
                <option value="Mexican">Mexican</option>
                <option value="American">American</option>
              </select>
            </div>
            <div className="input-group">
              <label>Phone Number</label>
              <input className="input" value={setupForm.phone} onChange={e => setSetupForm({...setupForm, phone: e.target.value})} required placeholder="9876543210" />
            </div>
          </div>
          
          <h3 className="mt-md" style={{ fontWeight: 600 }}>Address</h3>
          <div className="input-group">
            <label>Street</label>
            <input className="input" value={setupForm.street} onChange={e => setSetupForm({...setupForm, street: e.target.value})} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-md)' }}>
            <div className="input-group">
              <label>City</label>
              <input className="input" value={setupForm.city} onChange={e => setSetupForm({...setupForm, city: e.target.value})} required />
            </div>
            <div className="input-group">
              <label>State</label>
              <input className="input" value={setupForm.state} onChange={e => setSetupForm({...setupForm, state: e.target.value})} required />
            </div>
            <div className="input-group">
              <label>ZIP Code</label>
              <input className="input" value={setupForm.zipCode} onChange={e => setSetupForm({...setupForm, zipCode: e.target.value})} required />
            </div>
          </div>
          
          <button type="submit" className="btn btn-primary btn-full mt-sm">Create Restaurant</button>
        </form>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString());

  return (
    <div className="page container">
      <div className="flex justify-between items-center mb-lg">
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>{restaurant.name}</h1>
          <div className="flex gap-sm mt-md" style={{ flexWrap: 'wrap' }}>
            <span className={`badge ${getStatusBadgeClass(restaurant.verificationStatus)}`}>
              {formatStatusLabel(restaurant.verificationStatus)}
            </span>
            <span className={`badge ${restaurant.isOpen ? 'badge-success' : 'badge-warning'}`}>
              {restaurant.isOpen ? 'Open' : 'Closed'}
            </span>
          </div>
        </div>
        <div className="flex gap-sm">
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleOpenToggle}>
            {restaurant.isOpen ? 'Close Store' : 'Open Store'}
          </button>
          <Link to="/restaurant/menu" className="btn btn-secondary btn-sm">Menu</Link>
          <Link to="/restaurant/orders" className="btn btn-primary btn-sm">All Orders</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-4" style={{ marginBottom: 'var(--space-xl)' }}>
        {[
          { icon: <FiPackage />, label: "Today's Orders", value: todayOrders.length, color: 'var(--color-primary)' },
          { icon: <FiClock />, label: 'Active Orders', value: activeOrders.length, color: 'var(--color-warning)' },
          { icon: <FiStar />, label: 'Rating', value: restaurant.rating?.average?.toFixed(1) || '—', color: 'var(--color-success)' },
          { icon: <FiDollarSign />, label: "Today's Revenue", value: formatCurrency(todayOrders.reduce((s, o) => s + o.totalAmount, 0)), color: 'var(--color-accent)' },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '28px', color: stat.color, marginBottom: '8px' }}>{stat.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>{stat.value}</div>
            <div className="text-sm text-muted">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <h2 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>Recent Orders</h2>
      <div className="flex flex-col gap-sm">
        {activeOrders.length === 0 ? (
          <p className="text-muted">No active orders right now</p>
        ) : activeOrders.map((order) => (
          <div key={order._id} className="card flex justify-between items-center">
            <div>
              <strong>#{order._id?.slice(-6).toUpperCase()}</strong>
              <p className="text-xs text-muted">{order.items?.length} items • {formatCurrency(order.totalAmount)}</p>
            </div>
            <span className={`badge ${getStatusBadgeClass(order.status)}`}>{formatStatusLabel(order.status)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
