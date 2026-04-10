import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../api/admin.api';
import Loader from '../../components/common/Loader';
import { FiUsers, FiPackage, FiDollarSign, FiAlertCircle, FiTruck, FiShoppingBag } from 'react-icons/fi';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await adminAPI.getDashboard();
        setStats(data.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;

  const statCards = [
    { icon: <FiUsers />, label: 'Total Users', value: stats?.totalUsers || 0, color: 'var(--color-primary)' },
    { icon: <FiShoppingBag />, label: 'Restaurants', value: stats?.totalRestaurants || 0, color: 'var(--color-accent)' },
    { icon: <FiTruck />, label: 'Riders', value: stats?.totalRiders || 0, color: 'var(--color-info)' },
    { icon: <FiPackage />, label: 'Total Orders', value: stats?.totalOrders || 0, color: 'var(--color-warning)' },
    { icon: <FiPackage />, label: 'Active Orders', value: stats?.activeOrders || 0, color: 'var(--color-success)' },
    { icon: <FiDollarSign />, label: 'Revenue', value: `₹${stats?.totalRevenue?.toLocaleString() || 0}`, color: 'var(--color-success)' },
    { icon: <FiAlertCircle />, label: 'Pending Restaurants', value: stats?.pendingRestaurants || 0, color: 'var(--color-error)' },
    { icon: <FiAlertCircle />, label: 'Pending Riders', value: stats?.pendingRiders || 0, color: 'var(--color-error)' },
  ];

  return (
    <div className="page container">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Admin Dashboard</h1>
        <Link to="/admin/verifications" className="btn btn-primary btn-sm">
          <FiAlertCircle /> Verifications ({(stats?.pendingRestaurants || 0) + (stats?.pendingRiders || 0)})
        </Link>
      </div>

      <div className="grid grid-4">
        {statCards.map((stat) => (
          <div key={stat.label} className="card text-center animate-fade-in-up">
            <div style={{ fontSize: '32px', color: stat.color, marginBottom: '8px' }}>{stat.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>{stat.value}</div>
            <div className="text-sm text-muted">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
