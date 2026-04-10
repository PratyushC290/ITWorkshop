import { useState, useEffect } from 'react';
import { adminAPI } from '../../api/admin.api';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';
import { FiCheck, FiX } from 'react-icons/fi';

const Verifications = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('restaurants');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [resData, riderData] = await Promise.all([
          adminAPI.getPendingRestaurants(),
          adminAPI.getPendingRiders(),
        ]);
        setRestaurants(resData.data.data);
        setRiders(riderData.data.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const handleVerifyRestaurant = async (id, status) => {
    try {
      await adminAPI.verifyRestaurant(id, { status });
      toast.success(`Restaurant ${status}`);
      setRestaurants((prev) => prev.filter((r) => r._id !== id));
    } catch (e) { toast.error('Verification failed'); }
  };

  const handleVerifyRider = async (id, status) => {
    try {
      await adminAPI.verifyRider(id, { status });
      toast.success(`Rider ${status}`);
      setRiders((prev) => prev.filter((r) => r._id !== id));
    } catch (e) { toast.error('Verification failed'); }
  };

  if (loading) return <Loader text="Loading verifications..." />;

  return (
    <div className="page container" style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-lg)' }}>Verifications</h1>

      <div className="flex gap-sm mb-lg">
        <button className={`cuisine-chip ${tab === 'restaurants' ? 'active' : ''}`} onClick={() => setTab('restaurants')}>
          Restaurants ({restaurants.length})
        </button>
        <button className={`cuisine-chip ${tab === 'riders' ? 'active' : ''}`} onClick={() => setTab('riders')}>
          Riders ({riders.length})
        </button>
      </div>

      {tab === 'restaurants' && (
        <div className="flex flex-col gap-md">
          {restaurants.length === 0 ? (
            <p className="text-muted text-center" style={{ padding: 'var(--space-2xl)' }}>✅ No pending restaurant verifications</p>
          ) : restaurants.map((r) => (
            <div key={r._id} className="card">
              <div className="flex justify-between items-center">
                <div>
                  <h3 style={{ fontWeight: 700 }}>{r.name}</h3>
                  <p className="text-sm text-muted">Owner: {r.owner?.name} • {r.owner?.email}</p>
                  <p className="text-xs text-muted">{r.cuisine?.join(', ')} • {r.address?.city}</p>
                  {r.fssaiLicense && <p className="text-xs text-muted">FSSAI: {r.fssaiLicense}</p>}
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-success btn-sm" onClick={() => handleVerifyRestaurant(r._id, 'approved')}>
                    <FiCheck /> Approve
                  </button>
                  <button className="btn btn-secondary btn-sm text-error" onClick={() => handleVerifyRestaurant(r._id, 'rejected')}>
                    <FiX /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'riders' && (
        <div className="flex flex-col gap-md">
          {riders.length === 0 ? (
            <p className="text-muted text-center" style={{ padding: 'var(--space-2xl)' }}>✅ No pending rider verifications</p>
          ) : riders.map((r) => (
            <div key={r._id} className="card">
              <div className="flex justify-between items-center">
                <div>
                  <h3 style={{ fontWeight: 700 }}>{r.userId?.name}</h3>
                  <p className="text-sm text-muted">{r.userId?.email} • {r.userId?.phone}</p>
                  <p className="text-xs text-muted">Vehicle: {r.vehicleType} — {r.vehicleNumber}</p>
                  <p className="text-xs text-muted">License: {r.drivingLicense}</p>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-success btn-sm" onClick={() => handleVerifyRider(r._id, 'approved')}>
                    <FiCheck /> Approve
                  </button>
                  <button className="btn btn-secondary btn-sm text-error" onClick={() => handleVerifyRider(r._id, 'rejected')}>
                    <FiX /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Verifications;
