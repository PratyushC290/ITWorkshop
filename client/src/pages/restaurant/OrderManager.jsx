import { useState, useEffect } from 'react';
import { orderAPI } from '../../api/order.api';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';
import { formatCurrency, formatStatusLabel, getApiErrorMessage, getStatusBadgeClass } from '../../utils/app';

const STATUS_ACTIONS = {
  pending: { next: 'confirmed', label: 'Accept Order', color: 'btn-success' },
  confirmed: { next: 'preparing', label: 'Start Preparing', color: 'btn-primary' },
  preparing: { next: 'ready', label: 'Mark Ready', color: 'btn-primary' },
};

const OrderManager = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchOrders();
  }, [filter]);

  const fetchOrders = async () => {
    try {
      const { data } = await orderAPI.getRestaurantOrders({ status: filter || undefined });
      setOrders(data.data.orders);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleStatusUpdate = async (orderId, status) => {
    try {
      await orderAPI.updateStatus(orderId, { status });
      toast.success(`Order updated to ${formatStatusLabel(status)}`);
      fetchOrders();
    } catch (error) { toast.error(getApiErrorMessage(error, 'Update failed')); }
  };

  if (loading) return <Loader text="Loading orders..." />;

  return (
    <div className="page container" style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-lg)' }}>Order Management</h1>

      {/* Filters */}
      <div className="flex gap-sm mb-lg" style={{ flexWrap: 'wrap' }}>
        {['', 'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'].map((s) => (
          <button key={s} className={`cuisine-chip ${filter === s ? 'active' : ''}`} onClick={() => { setFilter(s); setLoading(true); }}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-md">
        {orders.length === 0 ? (
          <p className="text-muted text-center" style={{ padding: 'var(--space-2xl)' }}>No orders found</p>
        ) : orders.map((order) => (
          <div key={order._id} className="card">
            <div className="flex justify-between items-center mb-md">
              <div>
                <strong>#{order._id.slice(-6).toUpperCase()}</strong>
                <span className="text-xs text-muted" style={{ marginLeft: '8px' }}>{new Date(order.createdAt).toLocaleTimeString()}</span>
              </div>
              <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                {formatStatusLabel(order.status)}
              </span>
            </div>

            <div className="text-sm mb-md">
              <p><strong>Customer:</strong> {order.customer?.name} • {order.customer?.phone}</p>
              <p className="text-muted">{order.items?.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</p>
              {order.specialInstructions && <p className="text-muted" style={{ fontStyle: 'italic' }}>📝 {order.specialInstructions}</p>}
            </div>

            <div className="flex justify-between items-center">
              <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{formatCurrency(order.totalAmount)}</span>
              {STATUS_ACTIONS[order.status] && (
                <button
                  className={`btn btn-sm ${STATUS_ACTIONS[order.status].color}`}
                  onClick={() => handleStatusUpdate(order._id, STATUS_ACTIONS[order.status].next)}
                >
                  {STATUS_ACTIONS[order.status].label}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrderManager;
