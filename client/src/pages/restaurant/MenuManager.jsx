import { useState, useEffect } from 'react';
import { restaurantAPI } from '../../api/restaurant.api';
import Loader from '../../components/common/Loader';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';

const MenuManager = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', isVeg: false, isAvailable: true, image: null });

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const { data } = await restaurantAPI.getMyMenu();
      setItems(data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await restaurantAPI.updateMenuItem(editingItem._id, form);
        toast.success('Item updated');
      } else {
        await restaurantAPI.addMenuItem(form);
        toast.success('Item added');
      }
      setShowForm(false);
      setEditingItem(null);
      setForm({ name: '', description: '', price: '', category: '', isVeg: false, isAvailable: true, image: null });
      fetchMenu();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    }
  };

  const handleDelete = async (itemId) => {
    if (!confirm('Delete this item?')) return;
    try {
      await restaurantAPI.deleteMenuItem(itemId);
      toast.success('Item deleted');
      fetchMenu();
    } catch (e) { toast.error('Delete failed'); }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setForm({ name: item.name, description: item.description, price: item.price, category: item.category, isVeg: item.isVeg, isAvailable: item.isAvailable, image: null });
    setShowForm(true);
  };

  if (loading) return <Loader text="Loading menu..." />;

  // Group items by category
  const grouped = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <div className="page container" style={{ maxWidth: '800px' }}>
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Menu Manager</h1>
        <button className="btn btn-primary btn-sm" onClick={() => { setShowForm(!showForm); setEditingItem(null); setForm({ name: '', description: '', price: '', category: '', isVeg: false, isAvailable: true, image: null }); }}>
          <FiPlus /> Add Item
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-lg animate-fade-in-down">
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>{editingItem ? 'Edit Item' : 'New Item'}</h3>
          <div className="flex flex-col gap-md">
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-md)' }}>
              <div className="input-group"><label>Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="input-group"><label>Price (₹)</label><input className="input" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
            </div>
            <div className="input-group"><label>Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
              <div className="input-group"><label>Category</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required placeholder="e.g., Starters" /></div>
              <div className="flex items-center gap-lg" style={{ paddingTop: '24px' }}>
                <label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}><input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} /> Vegetarian</label>
                <label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}><input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available</label>
              </div>
            </div>
            <div className="input-group">
              <label>Food Image (Optional)</label>
              <input className="input" type="file" accept="image/*" onChange={(e) => setForm({ ...form, image: e.target.files[0] })} />
            </div>
            <div className="flex gap-sm">
              <button type="submit" className="btn btn-primary">{editingItem ? 'Update' : 'Add Item'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); setEditingItem(null); }}>Cancel</button>
            </div>
          </div>
        </form>
      )}

      {/* Menu Items */}
      {Object.keys(grouped).length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📝</span>
          <h3>No menu items yet</h3>
          <p>Add your first menu item to get started</p>
        </div>
      ) : (
        Object.entries(grouped).map(([category, items]) => (
          <div key={category} style={{ marginBottom: 'var(--space-xl)' }}>
            <h2 style={{ fontWeight: 700, marginBottom: 'var(--space-md)', fontSize: 'var(--font-size-lg)' }}>{category}</h2>
            <div className="flex flex-col gap-sm">
              {items.map((item) => (
                <div key={item._id} className="card flex justify-between items-center">
                  <div className="flex items-center gap-md">
                    <div className={item.isVeg ? 'veg-indicator' : 'nonveg-indicator'}></div>
                    <div>
                      <strong>{item.name}</strong>
                      <p className="text-xs text-muted">₹{item.price} • {item.isAvailable ? '✅ Available' : '❌ Unavailable'}</p>
                    </div>
                  </div>
                  <div className="flex gap-xs">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(item)}><FiEdit2 /></button>
                    <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDelete(item._id)}><FiTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default MenuManager;
