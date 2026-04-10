import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { getApiErrorMessage, getDashboardRoute } from '../../utils/app';
import './Auth.css';

const ROLES = [
  { value: 'customer', label: '🛒 Customer', desc: 'Order food from restaurants' },
  { value: 'restaurant', label: '🍽️ Restaurant', desc: 'Sell food online' },
  { value: 'rider', label: '🏍️ Delivery Partner', desc: 'Deliver orders & earn' },
];

const Register = () => {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'customer' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      navigate(getDashboardRoute(user.role));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container animate-scale-in">
        <div className="auth-header">
          <h1>Create account</h1>
          <p>Join the food revolution</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="role-selector">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`role-option ${form.role === r.value ? 'active' : ''}`}
                onClick={() => setForm({ ...form, role: r.value })}
              >
                <span className="role-icon">{r.label.split(' ')[0]}</span>
                <span className="role-label">{r.label.split(' ').slice(1).join(' ')}</span>
                <span className="role-desc">{r.desc}</span>
              </button>
            ))}
          </div>

          <div className="input-group">
            <label htmlFor="register-name">Full Name</label>
            <input id="register-name" type="text" className="input" placeholder="John Doe" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>

          <div className="input-group">
            <label htmlFor="register-email">Email</label>
            <input id="register-email" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>

          <div className="input-group">
            <label htmlFor="register-phone">Phone</label>
            <input id="register-phone" type="tel" className="input" placeholder="+91-9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>

          <div className="input-group">
            <label htmlFor="register-password">Password</label>
            <input id="register-password" type="password" className="input" placeholder="Min 6 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login" className="text-primary">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
