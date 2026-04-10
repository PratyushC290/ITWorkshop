import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../../api/order.api';
import Loader from '../../components/common/Loader';
import { FiMapPin, FiClock } from 'react-icons/fi';
import { formatCurrency, formatDateTime, formatStatusLabel, getStatusBadgeClass } from '../../utils/app';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await orderAPI.getMyOrders();
        setOrders(data.data.orders);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) return <Loader text="Loading orders..." />;

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-xl)' }}>My Orders</h1>

      {orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📦</span>
          <h3>No orders yet</h3>
          <p>Your order history will appear here</p>
          <Link to="/" className="btn btn-primary mt-md">Order Now</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-md">
          {orders.map((order) => (
            <Link to={`/orders/${order._id}/track`} key={order._id} className="card" style={{ transition: 'all 0.2s' }}>
              <div className="flex justify-between items-center mb-md">
                <div>
                  <h3 style={{ fontWeight: 700 }}>{order.restaurant?.name || 'Restaurant'}</h3>
                  <p className="text-xs text-muted"><FiClock style={{ verticalAlign: 'middle' }} /> {formatDateTime(order.createdAt)}</p>
                  {order.payment?.method === 'online' && order.payment?.status !== 'completed' ? (
                    <p className="text-xs text-secondary">Payment pending</p>
                  ) : null}
                </div>
                <span className={`badge ${getStatusBadgeClass(order.status)}`}>{formatStatusLabel(order.status)}</span>
              </div>
              <div className="flex justify-between items-center">
                <p className="text-sm text-secondary">{order.items?.length || 0} items</p>
                <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{formatCurrency(order.totalAmount)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrders;
