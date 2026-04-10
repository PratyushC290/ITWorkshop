import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authAPI } from '../../api/auth.api';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateTime, getApiErrorMessage } from '../../utils/app';
import './Profile.css';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
    });
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          zipCode: form.zipCode,
          coordinates: user?.address?.coordinates,
        },
      };

      const { data } = await authAPI.updateProfile(payload);
      updateUser(data.data);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page container profile-page">
      <div className="profile-hero card-elevated">
        <div>
          <span className="profile-kicker">Account</span>
          <h1>{user?.name || 'Your Profile'}</h1>
          <p className="text-secondary">
            Keep your contact details and delivery address up to date.
          </p>
        </div>
        <div className="profile-meta">
          <span className="badge badge-primary">{user?.role}</span>
          <span className={`badge ${user?.verificationStatus === 'approved' ? 'badge-success' : 'badge-warning'}`}>
            {user?.verificationStatus || 'pending'}
          </span>
        </div>
      </div>

      <div className="profile-grid">
        <form onSubmit={handleSubmit} className="card profile-form">
          <h2>Personal Details</h2>

          <div className="input-group">
            <label htmlFor="profile-name">Full Name</label>
            <input
              id="profile-name"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="profile-phone">Phone</label>
            <input
              id="profile-phone"
              className="input"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              placeholder="+91-9876543210"
            />
          </div>

          <div className="input-group">
            <label htmlFor="profile-email">Email</label>
            <input id="profile-email" className="input" value={user?.email || ''} disabled />
          </div>

          <h2>Default Delivery Address</h2>

          <div className="input-group">
            <label htmlFor="profile-street">Street</label>
            <input
              id="profile-street"
              className="input"
              value={form.street}
              onChange={(event) => setForm({ ...form, street: event.target.value })}
            />
          </div>

          <div className="profile-address-grid">
            <div className="input-group">
              <label htmlFor="profile-city">City</label>
              <input
                id="profile-city"
                className="input"
                value={form.city}
                onChange={(event) => setForm({ ...form, city: event.target.value })}
              />
            </div>

            <div className="input-group">
              <label htmlFor="profile-state">State</label>
              <input
                id="profile-state"
                className="input"
                value={form.state}
                onChange={(event) => setForm({ ...form, state: event.target.value })}
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="profile-zip">Zip Code</label>
            <input
              id="profile-zip"
              className="input"
              value={form.zipCode}
              onChange={(event) => setForm({ ...form, zipCode: event.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="card profile-summary">
          <h2>Account Snapshot</h2>
          <div className="profile-stat">
            <span>Role</span>
            <strong>{user?.role || 'customer'}</strong>
          </div>
          <div className="profile-stat">
            <span>Verification</span>
            <strong>{user?.verificationStatus || 'pending'}</strong>
          </div>
          <div className="profile-stat">
            <span>Joined</span>
            <strong>{formatDateTime(user?.createdAt)}</strong>
          </div>
          <div className="profile-stat">
            <span>Last updated</span>
            <strong>{formatDateTime(user?.updatedAt)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
