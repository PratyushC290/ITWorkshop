import { useEffect, useState, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { orderAPI } from '../../api/order.api';
import toast from 'react-hot-toast';
import { formatCurrency, getApiErrorMessage } from '../../utils/app';
import { startRazorpayPayment } from '../../utils/payment';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { FiMapPin, FiSearch } from 'react-icons/fi';
import 'leaflet/dist/leaflet.css';

function MapClickHandler({ setPosition, setAddress }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
      setAddress(prev => ({
        ...prev,
        coordinates: {
          type: 'Point',
          coordinates: [e.latlng.lng, e.latlng.lat]
        }
      }));
    },
  });
  return null;
}

const Checkout = () => {
  const { items, restaurantId, subtotal, deliveryFee, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({ 
    street: '', city: '', state: '', zipCode: '',
    coordinates: { type: 'Point', coordinates: [72.877, 19.076] }
  });
  const [mapPosition, setMapPosition] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMap, setShowMap] = useState(false);
  const paymentMethod = 'cod'; // Always COD for simplicity
  const [instructions, setInstructions] = useState('');
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = subtotal + deliveryFee + tax;

  useEffect(() => {
    if (user?.address) {
      setAddress((prev) => ({
        street: prev.street || user.address.street || '',
        city: prev.city || user.address.city || '',
        state: prev.state || user.address.state || '',
        zipCode: prev.zipCode || user.address.zipCode || '',
        coordinates: prev.coordinates || user.address.coordinates || { type: 'Point', coordinates: [72.877, 19.076] }
      }));
      if (user.address.coordinates?.coordinates) {
        setMapPosition([user.address.coordinates.coordinates[1], user.address.coordinates.coordinates[0]]);
      }
    }
  }, [user]);

  const handleSearchLocation = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const data = await response.json();
      if (data && data[0]) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setMapPosition([lat, lng]);
        setAddress(prev => ({
          ...prev,
          street: data[0].display_name.split(',')[0] || '',
          city: data[0].display_name.split(',').slice(-2)[0] || '',
          coordinates: { type: 'Point', coordinates: [lng, lat] }
        }));
        toast.success('Location found!');
      } else {
        toast.error('Location not found');
      }
    } catch (error) {
      toast.error('Search failed');
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error('Cart is empty');
    if (!address.street || !address.city) return toast.error('Please enter delivery address');
    setLoading(true);

    try {
      let deliveryCoords = address.coordinates?.coordinates || [72.877, 19.076];
      
      try {
        if (navigator.geolocation) {
          const pos = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
          });
          deliveryCoords = [pos.coords.longitude, pos.coords.latitude];
        }
      } catch (e) {
        console.warn('Geolocation failed, using address coordinates');
      }

      const orderPayload = {
        restaurantId,
        items: items.map((item) => ({ menuItem: item._id, quantity: item.quantity })),
        deliveryAddress: {
          street: address.street,
          city: address.city,
          state: address.state || 'Maharashtra',
          zipCode: address.zipCode || '400001',
          coordinates: {
            type: 'Point',
            coordinates: deliveryCoords,
          },
        },
        paymentMethod: 'cod',
        specialInstructions: instructions,
      };

      const { data: orderData } = await orderAPI.place(orderPayload);
      clearCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${orderData.data._id}/track`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to place order'));
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <div className="page container" style={{ maxWidth: '600px' }}>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-xl)' }}>Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="flex flex-col gap-lg">
        {/* Delivery Address with Map */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>📍 Delivery Address</h3>
          
          <button 
            type="button" 
            className="btn btn-secondary btn-sm mb-md"
            onClick={() => setShowMap(!showMap)}
          >
            <FiMapPin /> {showMap ? 'Hide Map' : 'Pick on Map'}
          </button>

          {showMap && (
            <div className="mb-md">
              <form onSubmit={handleSearchLocation} className="flex gap-sm mb-md">
                <input
                  type="text"
                  className="input"
                  placeholder="Search location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-sm"><FiSearch /></button>
              </form>
              <div style={{ height: '250px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <MapContainer
                  center={mapPosition || [19.076, 72.877]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapClickHandler setPosition={setMapPosition} setAddress={setAddress} />
                  {mapPosition && <Marker position={mapPosition} />}
                </MapContainer>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-md">
            <div className="input-group">
              <label>Street / Area</label>
              <input className="input" value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} required placeholder="123 Main St, Andheri West" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
              <div className="input-group">
                <label>City</label>
                <input className="input" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} required placeholder="Mumbai" />
              </div>
              <div className="input-group">
                <label>State</label>
                <input className="input" value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} required placeholder="Maharashtra" />
              </div>
            </div>
            <div className="input-group">
              <label>ZIP Code</label>
              <input className="input" value={address.zipCode} onChange={(e) => setAddress({ ...address, zipCode: e.target.value })} required placeholder="400001" />
            </div>
          </div>
        </div>

        {/* Payment Method - Default COD */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>💳 Payment Method</h3>
          <div className="badge badge-success">Cash on Delivery</div>
        </div>

        {/* Special Instructions */}
        <div className="input-group">
          <label>Special Instructions (optional)</label>
          <textarea className="input" rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Any special requests for the restaurant..." style={{ resize: 'vertical' }}></textarea>
        </div>

        {/* Summary */}
        <div className="card-elevated">
          <div className="flex flex-col gap-sm">
            {items.map((item) => (
              <div key={item._id} className="flex justify-between text-sm">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm text-secondary">
              <span>Delivery fee</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-sm text-secondary">
              <span>GST (5%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="flex justify-between" style={{ fontWeight: 700, fontSize: 'var(--font-size-lg)', marginTop: 'var(--space-sm)', paddingTop: 'var(--space-sm)', borderTop: '1px solid var(--border-light)' }}>
              <span>Total</span>
              <span style={{ color: 'var(--primary)' }}>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
          {loading ? 'Placing Order...' : `Place Order — ${formatCurrency(total)}`}
        </button>
      </form>
    </div>
  );
};

export default Checkout;
