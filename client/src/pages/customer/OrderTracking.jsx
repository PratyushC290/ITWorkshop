import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { orderAPI } from '../../api/order.api';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import Loader from '../../components/common/Loader';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { FiCheckCircle, FiClock, FiTruck, FiPackage, FiCreditCard } from 'react-icons/fi';
import 'leaflet/dist/leaflet.css';
import {
  formatCurrency,
  formatStatusLabel,
  getApiErrorMessage,
  getStatusBadgeClass,
} from '../../utils/app';
import { startRazorpayPayment } from '../../utils/payment';

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: <FiClock /> },
  { key: 'confirmed', label: 'Confirmed', icon: <FiCheckCircle /> },
  { key: 'preparing', label: 'Preparing', icon: <FiPackage /> },
  { key: 'ready', label: 'Ready', icon: <FiPackage /> },
  { key: 'picked_up', label: 'Picked Up', icon: <FiTruck /> },
  { key: 'on_the_way', label: 'On the Way', icon: <FiTruck /> },
  { key: 'delivered', label: 'Delivered', icon: <FiCheckCircle /> },
];

const LiveMapCenter = ({ center, zoom }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [center, map, zoom]);

  return null;
};

const OrderTracking = () => {
  const { id } = useParams();
  const { socket, joinOrderRoom, leaveOrderRoom } = useSocket();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [riderLocation, setRiderLocation] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const fetchOrder = async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const { data } = await orderAPI.getById(id);
      setOrder(data.data);

      const riderCoordinates = data.data?.rider?.currentLocation?.coordinates;
      if (riderCoordinates?.length === 2) {
        setRiderLocation({ lat: riderCoordinates[1], lng: riderCoordinates[0] });
      }
    } catch (error) {
      console.error(error);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Socket room for live updates
  useEffect(() => {
    if (!id) return;
    joinOrderRoom(id);
    return () => leaveOrderRoom(id);
  }, [id, joinOrderRoom, leaveOrderRoom]);

  // Listen for status updates
  useEffect(() => {
    if (!socket) return;

    const handleStatusUpdate = (data) => {
      setOrder((prev) => prev ? { ...prev, status: data.status } : prev);
    };

    const handleRiderLocation = (data) => {
      setRiderLocation({ lat: data.lat, lng: data.lng });
    };

    socket.on('order:status-update', handleStatusUpdate);
    socket.on('rider:location', handleRiderLocation);

    return () => {
      socket.off('order:status-update', handleStatusUpdate);
      socket.off('rider:location', handleRiderLocation);
    };
  }, [socket]);

  const handleCompletePayment = async () => {
    if (!order) return;

    setPaymentLoading(true);
    try {
      await startRazorpayPayment({
        order,
        user,
        onSuccess: async () => {
          toast.success('Payment completed successfully');
          await fetchOrder(false);
        },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Payment was not completed'));
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) return <Loader size="lg" text="Loading order..." />;
  if (!order) return <div className="empty-state"><h3>Order not found</h3></div>;

  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'cancelled';

  const restaurantCoordinates = order.restaurant?.location?.coordinates;
  const deliveryCoordinates = order.deliveryAddress?.coordinates?.coordinates;

  const mapCenter = riderLocation
    ? [riderLocation.lat, riderLocation.lng]
    : deliveryCoordinates
      ? [deliveryCoordinates[1], deliveryCoordinates[0]]
      : restaurantCoordinates
        ? [restaurantCoordinates[1], restaurantCoordinates[0]]
      : [19.076, 72.877]; // Default: Mumbai

  const showPaymentBanner =
    order.payment?.method === 'online' &&
    order.payment?.status !== 'completed' &&
    order.status === 'pending';

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <div className="flex justify-between items-center gap-md mb-lg" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-xs)' }}>
            Order #{order._id.slice(-6).toUpperCase()}
          </h1>
          <p className="text-secondary text-sm">
            {isCancelled ? 'This order was cancelled' : `Estimated delivery: ${order.estimatedDeliveryTime ? new Date(order.estimatedDeliveryTime).toLocaleTimeString() : 'NA'}`}
          </p>
        </div>

        <div className="flex gap-sm">
          <span className={`badge ${getStatusBadgeClass(order.status)}`}>{formatStatusLabel(order.status)}</span>
          <span className={`badge ${getStatusBadgeClass(order.payment?.status)}`}>
            Payment: {formatStatusLabel(order.payment?.status || 'pending')}
          </span>
        </div>
      </div>

      {showPaymentBanner && (
        <div className="card mb-lg" style={{ borderColor: 'var(--color-warning)', background: 'var(--color-warning-bg)' }}>
          <div className="flex justify-between items-center gap-md" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>Complete payment to start preparation</h3>
              <p className="text-sm">The restaurant will only receive this order after your online payment succeeds.</p>
            </div>
            <button type="button" className="btn btn-primary" disabled={paymentLoading} onClick={handleCompletePayment}>
              <FiCreditCard /> {paymentLoading ? 'Opening payment...' : 'Complete Payment'}
            </button>
          </div>
        </div>
      )}

      {/* Progress Tracker */}
      {!isCancelled && (
        <div className="card mb-lg" style={{ padding: 'var(--space-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
            {/* Progress bar background */}
            <div style={{ position: 'absolute', top: '20px', left: '5%', right: '5%', height: '3px', background: 'var(--color-border)', zIndex: 0 }}></div>
            <div style={{ position: 'absolute', top: '20px', left: '5%', height: '3px', background: 'var(--color-success)', zIndex: 1, width: `${Math.max(0, (currentStepIndex / (STATUS_STEPS.length - 1)) * 90)}%`, transition: 'width 0.5s ease' }}></div>

            {STATUS_STEPS.map((step, i) => (
              <div key={step.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', zIndex: 2, flex: 1 }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '18px',
                  background: i <= currentStepIndex ? 'var(--color-success)' : 'var(--color-bg-input)',
                  color: i <= currentStepIndex ? 'white' : 'var(--color-text-muted)',
                  transition: 'all 0.3s ease',
                  ...(i === currentStepIndex ? { boxShadow: '0 0 12px rgba(46,213,115,0.4)', animation: 'pulse 2s infinite' } : {}),
                }}>
                  {step.icon}
                </div>
                <span style={{ fontSize: '11px', color: i <= currentStepIndex ? 'var(--color-text-primary)' : 'var(--color-text-muted)', fontWeight: i === currentStepIndex ? 700 : 400, textAlign: 'center' }}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Map */}
      {(order.status === 'ready' || order.status === 'picked_up' || order.status === 'on_the_way') && (
        <div className="card mb-lg" style={{ padding: 0, overflow: 'hidden', height: '300px' }}>
          <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
            <LiveMapCenter center={mapCenter} zoom={14} />
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {riderLocation && (
              <Marker position={[riderLocation.lat, riderLocation.lng]}>
                <Popup>Your rider is here</Popup>
              </Marker>
            )}
            {restaurantCoordinates?.length === 2 && (
              <Marker position={[restaurantCoordinates[1], restaurantCoordinates[0]]}>
                <Popup>{order.restaurant?.name || 'Restaurant'}</Popup>
              </Marker>
            )}
            {deliveryCoordinates?.length === 2 && (
              <Marker position={[deliveryCoordinates[1], deliveryCoordinates[0]]}>
                <Popup>Delivery address</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      )}

      <div className="card mb-lg">
        <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>Delivery Details</h3>
        <div className="flex flex-col gap-sm text-sm">
          <p><strong>Restaurant:</strong> {order.restaurant?.name || 'Restaurant'}</p>
          <p><strong>Address:</strong> {order.deliveryAddress?.street}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} {order.deliveryAddress?.zipCode}</p>
          <p><strong>Payment method:</strong> {formatStatusLabel(order.payment?.method || 'cod')}</p>
          <p><strong>Payment status:</strong> {formatStatusLabel(order.payment?.status || 'pending')}</p>
        </div>
      </div>

      {/* Order Items */}
      <div className="card">
        <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>Order Items</h3>
        {order.items?.map((item, i) => (
          <div key={i} className="flex justify-between items-center" style={{ padding: '8px 0', borderBottom: i < order.items.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
            <div className="flex items-center gap-sm">
              {typeof item.isVeg === 'boolean' ? (
                <div className={item.isVeg ? 'veg-indicator' : 'nonveg-indicator'}></div>
              ) : null}
              <span>{item.name} × {item.quantity}</span>
            </div>
            <span style={{ fontWeight: 600 }}>{formatCurrency(item.price * item.quantity)}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid var(--color-border)', marginTop: 'var(--space-md)', paddingTop: 'var(--space-md)' }} className="flex justify-between">
          <span style={{ fontWeight: 700 }}>Total</span>
          <span style={{ fontWeight: 800, color: 'var(--color-primary)' }}>{formatCurrency(order.totalAmount)}</span>
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
