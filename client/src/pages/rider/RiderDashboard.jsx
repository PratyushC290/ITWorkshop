import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { riderAPI } from '../../api/rider.api';
import { useSocket } from '../../contexts/SocketContext';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';
import { FiPower, FiNavigation, FiDollarSign, FiPackage } from 'react-icons/fi';
import { formatCurrency, formatStatusLabel, getApiErrorMessage, getStatusBadgeClass } from '../../utils/app';

const RiderDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [setupForm, setSetupForm] = useState({ vehicleType: 'motorcycle', vehicleNumber: '', drivingLicense: '' });
  const { socket } = useSocket();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: profileData } = await riderAPI.getProfile();
      setProfile(profileData.data);
      const { data: earningsData } = await riderAPI.getEarnings();
      setEarnings(earningsData.data);
      const { data: deliveryData } = await riderAPI.getActiveDelivery();
      setActiveDelivery(deliveryData.data);
    } catch (e) {
      if (e.response?.status === 404) setShowSetup(true);
    } finally { setLoading(false); }
  };

  // Listen for new assignments and sound alerts
  useEffect(() => {
    if (!socket) return;
    
    const handleAssignment = (data) => {
      console.log('New delivery assignment received:', data);
      toast('🛵 New delivery assigned! Check details below.', { icon: '📦', duration: 5000 });
      fetchData();
    };

    const handleSoundAlert = (data) => {
      console.log('Sound alert:', data);
      if (data.type === 'delivery-accepted') {
        // Play notification sound
        const audio = new Audio('/sounds/delivery-accepted.mp3');
        audio.play().catch(() => {});
      }
    };

    socket.on('rider:new-assignment', handleAssignment);
    socket.on('sound:alert', handleSoundAlert);
    
    return () => {
      socket.off('rider:new-assignment', handleAssignment);
      socket.off('sound:alert', handleSoundAlert);
    };
  }, [socket, fetchData]);

  const toggleAvailability = async () => {
    if (!profile) return;

    try {
      const nextAvailability = !profile.isAvailable;
      const { data } = await riderAPI.updateAvailability({
        isAvailable: nextAvailability,
        isOnline: nextAvailability,
      });
      setProfile(data.data);
      toast.success(data.data.isAvailable ? "You're online!" : "You're offline");
    } catch (error) { toast.error(getApiErrorMessage(error, 'Toggle failed')); }
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    try {
      await riderAPI.createProfile(setupForm);
      toast.success('Profile created!');
      setShowSetup(false);
      fetchData();
    } catch (error) { toast.error(getApiErrorMessage(error, 'Setup failed')); }
  };

  if (loading) return <Loader text="Loading..." />;

  if (showSetup) {
    return (
      <div className="page container" style={{ maxWidth: '500px' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-xl)' }}>🏍️ Rider Setup</h1>
        <form onSubmit={handleSetup} className="card flex flex-col gap-md">
          <div className="input-group"><label>Vehicle Type</label>
            <select className="input" value={setupForm.vehicleType} onChange={(e) => setSetupForm({ ...setupForm, vehicleType: e.target.value })}>
              <option value="bicycle">Bicycle</option><option value="motorcycle">Motorcycle</option><option value="scooter">Scooter</option><option value="car">Car</option>
            </select>
          </div>
          <div className="input-group"><label>Vehicle Number</label><input className="input" value={setupForm.vehicleNumber} onChange={(e) => setSetupForm({ ...setupForm, vehicleNumber: e.target.value })} required placeholder="MH-01-AB-1234" /></div>
          <div className="input-group"><label>Driving License</label><input className="input" value={setupForm.drivingLicense} onChange={(e) => setSetupForm({ ...setupForm, drivingLicense: e.target.value })} required placeholder="DL-0420110012345" /></div>
          <button type="submit" className="btn btn-primary btn-full">Create Profile</button>
        </form>
      </div>
    );
  }

  return (
    <div className="page container">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Rider Dashboard</h1>
        <button
          className={`btn ${profile?.isAvailable ? 'btn-success' : 'btn-secondary'}`}
          onClick={toggleAvailability}
          disabled={profile?.verificationStatus !== 'approved' || !!activeDelivery}
        >
          <FiPower /> {activeDelivery ? 'Active Delivery' : profile?.isAvailable ? 'Online' : 'Offline'}
        </button>
      </div>

          {profile?.verificationStatus !== 'approved' && (
        <div className="card mb-lg" style={{ borderColor: 'var(--color-warning)', background: 'var(--color-warning-bg)' }}>
          <p style={{ color: 'var(--color-warning)', fontWeight: 600 }}>⏳ Your profile is pending verification. You'll be able to accept deliveries once approved.</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-4 mb-lg">
        {[
          { icon: <FiPackage />, label: 'Total Deliveries', value: earnings?.totalDeliveries || 0, color: 'var(--color-primary)' },
          { icon: <FiPackage />, label: 'Today', value: earnings?.todayDeliveries || 0, color: 'var(--color-accent)' },
          { icon: <FiDollarSign />, label: 'Total Earnings', value: formatCurrency(earnings?.totalEarnings || 0), color: 'var(--color-success)' },
          { icon: <FiNavigation />, label: 'Rating', value: earnings?.rating?.average?.toFixed(1) || '—', color: 'var(--color-warning)' },
        ].map((stat) => (
          <div key={stat.label} className="card text-center">
            <div style={{ fontSize: '28px', color: stat.color, marginBottom: '8px' }}>{stat.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>{stat.value}</div>
            <div className="text-sm text-muted">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Active Delivery */}
      {activeDelivery && (
        <div className="card-elevated" style={{ borderLeft: '4px solid var(--color-success)' }}>
          <div className="flex justify-between items-center mb-md" style={{ flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
            <h3 style={{ fontWeight: 700 }}>Active Delivery</h3>
            <span className={`badge ${getStatusBadgeClass(activeDelivery.status)}`}>
              {formatStatusLabel(activeDelivery.status)}
            </span>
          </div>
          <p><strong>Order:</strong> #{activeDelivery._id?.slice(-6).toUpperCase()}</p>
          <p><strong>Restaurant:</strong> {activeDelivery.restaurant?.name}</p>
          <p><strong>Customer:</strong> {activeDelivery.customer?.name} • {activeDelivery.customer?.phone}</p>
          <p className="text-sm text-muted mt-md">{activeDelivery.deliveryAddress?.street}, {activeDelivery.deliveryAddress?.city}</p>
          <Link to="/rider/delivery" className="btn btn-primary mt-md">Open Navigation</Link>
        </div>
      )}

      {!activeDelivery && profile?.verificationStatus === 'approved' && (
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-sm)' }}>Ready for your next assignment</h3>
          <p className="text-secondary text-sm">
            Go online to start receiving delivery assignments in real time.
          </p>
        </div>
      )}
    </div>
  );
};

export default RiderDashboard;
