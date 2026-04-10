import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { riderAPI } from '../../api/rider.api';
import { orderAPI } from '../../api/order.api';
import { useSocket } from '../../contexts/SocketContext';
import Loader from '../../components/common/Loader';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';
import { formatCurrency, formatStatusLabel, getApiErrorMessage, getStatusBadgeClass } from '../../utils/app';

const LiveMapCenter = ({ center, zoom }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [center, map, zoom]);

  return null;
};

const ActiveDelivery = () => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPos, setCurrentPos] = useState(null);
  const { updateRiderLocation } = useSocket();
  const navigate = useNavigate();
  const watchRef = useRef(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await riderAPI.getActiveDelivery();
        setOrder(data.data);
        if (!data.data) {
          toast('No active delivery');
          navigate('/rider/dashboard');
        }
      } catch (e) { console.error(e); navigate('/rider/dashboard'); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  // Track rider's live location
  useEffect(() => {
    if (!order || !navigator.geolocation) return;

    watchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentPos({ lat: latitude, lng: longitude });

        // Send location to server
        updateRiderLocation(order._id, latitude, longitude);

        // Also update in DB periodically
        riderAPI.updateLocation({ lat: latitude, lng: longitude }).catch(() => {});
      },
      (error) => console.error('Geolocation error:', error),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    return () => {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    };
  }, [order, updateRiderLocation]);

  const handleStatusUpdate = async () => {
    if (!order) return;

    try {
      if (order.status === 'ready') {
        const { data } = await riderAPI.acceptDelivery(order._id);
        setOrder(data.data);
        toast.success('Pickup confirmed');
        return;
      }

      if (order.status === 'on_the_way') {
        await riderAPI.completeDelivery(order._id);
        toast.success('Delivery completed');
        navigate('/rider/dashboard');
        return;
      }

      const nextStatus = 'on_the_way';
      await orderAPI.updateStatus(order._id, { status: nextStatus });
      setOrder((prev) => ({ ...prev, status: nextStatus }));
      toast.success(`Status: ${formatStatusLabel(nextStatus)}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Update failed'));
    }
  };

  if (loading) return <Loader text="Loading delivery..." />;
  if (!order) return null;

  const restaurantCoordinates = order.restaurant?.location?.coordinates;
  const deliveryCoordinates = order.deliveryAddress?.coordinates?.coordinates;

  const mapCenter = currentPos
    ? [currentPos.lat, currentPos.lng]
    : deliveryCoordinates?.length === 2
      ? [deliveryCoordinates[1], deliveryCoordinates[0]]
      : restaurantCoordinates?.length === 2
        ? [restaurantCoordinates[1], restaurantCoordinates[0]]
    : [19.076, 72.877];

  const nextActionLabel =
    order.status === 'ready'
      ? 'Accept & Pick Up Order'
      : order.status === 'picked_up'
        ? 'Start Delivery'
        : order.status === 'on_the_way'
          ? 'Mark Delivered'
          : null;

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-md)' }}>
        Active Delivery
      </h1>

      {/* Map */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', height: '350px', marginBottom: 'var(--space-lg)' }}>
        <MapContainer center={mapCenter} zoom={15} style={{ height: '100%', width: '100%' }}>
          <LiveMapCenter center={mapCenter} zoom={15} />
          <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {currentPos && (
            <Marker position={[currentPos.lat, currentPos.lng]}>
              <Popup>You are here</Popup>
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

      {/* Order Details */}
      <div className="card mb-lg">
        <div className="flex justify-between items-center mb-md">
          <strong>Order #{order._id?.slice(-6).toUpperCase()}</strong>
          <span className={`badge ${getStatusBadgeClass(order.status)}`}>{formatStatusLabel(order.status)}</span>
        </div>
        <div className="text-sm flex flex-col gap-xs">
          <p>🏪 <strong>Pickup:</strong> {order.restaurant?.name} — {order.restaurant?.address?.street}</p>
          <p>📍 <strong>Drop:</strong> {order.deliveryAddress?.street}, {order.deliveryAddress?.city}</p>
          <p>👤 <strong>Customer:</strong> {order.customer?.name} — {order.customer?.phone}</p>
          <p style={{ fontWeight: 700, color: 'var(--color-primary)', marginTop: '8px' }}>{formatCurrency(order.totalAmount)}</p>
        </div>
      </div>

      {(order.status === 'confirmed' || order.status === 'preparing') && (
        <div className="card mb-lg" style={{ borderColor: 'var(--color-warning)', background: 'var(--color-warning-bg)' }}>
          <p style={{ color: 'var(--color-warning)', fontWeight: 600 }}>
            Waiting for the restaurant to mark this order ready for pickup.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      {nextActionLabel && (
        <button className="btn btn-primary btn-full btn-lg" onClick={handleStatusUpdate}>
          {nextActionLabel}
        </button>
      )}
    </div>
  );
};

export default ActiveDelivery;
