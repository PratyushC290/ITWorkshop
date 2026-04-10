import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { FiMinus, FiPlus, FiTrash2, FiShoppingBag } from 'react-icons/fi';

const Cart = () => {
  const { items, restaurantName, subtotal, totalItems, deliveryFee, updateQuantity, clearCart } = useCart();
  const navigate = useNavigate();

  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = subtotal + deliveryFee + tax;

  if (items.length === 0) {
    return (
      <div className="page container" style={{ textAlign: 'center', paddingTop: '80px' }}>
        <div className="empty-state">
          <span className="empty-icon">🛒</span>
          <h3>Your cart is empty</h3>
          <p>Browse restaurants and add items to get started</p>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '16px' }}>Browse Restaurants</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page container" style={{ maxWidth: '700px' }}>
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>Your Cart</h1>
        <button className="btn btn-ghost btn-sm" onClick={clearCart}><FiTrash2 /> Clear</button>
      </div>

      <p className="text-secondary mb-lg" style={{ fontSize: 'var(--font-size-sm)' }}>
        <FiShoppingBag style={{ verticalAlign: 'middle' }} /> From <strong style={{ color: 'var(--color-text-primary)' }}>{restaurantName}</strong>
      </p>

      <div className="flex flex-col gap-md mb-lg">
        {items.map((item) => (
          <div key={item._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className={item.isVeg ? 'veg-indicator' : 'nonveg-indicator'} style={{ marginBottom: '4px' }}></div>
              <h3 style={{ fontWeight: 600 }}>{item.name}</h3>
              <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>₹{item.price} each</p>
            </div>
            <div className="flex items-center gap-sm">
              <button className="btn btn-secondary btn-sm" style={{ padding: '6px', minWidth: 'auto' }} onClick={() => updateQuantity(item._id, item.quantity - 1)}><FiMinus /></button>
              <span style={{ fontWeight: 700, minWidth: '24px', textAlign: 'center' }}>{item.quantity}</span>
              <button className="btn btn-secondary btn-sm" style={{ padding: '6px', minWidth: 'auto' }} onClick={() => updateQuantity(item._id, item.quantity + 1)}><FiPlus /></button>
              <span style={{ fontWeight: 700, minWidth: '60px', textAlign: 'right' }}>₹{item.price * item.quantity}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Bill Summary */}
      <div className="card-elevated" style={{ marginBottom: 'var(--space-lg)' }}>
        <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-md)' }}>Bill Details</h3>
        <div className="flex justify-between mb-md text-sm"><span className="text-secondary">Item Total ({totalItems} items)</span><span>₹{subtotal}</span></div>
        <div className="flex justify-between mb-md text-sm"><span className="text-secondary">Delivery Fee</span><span>₹{deliveryFee}</span></div>
        <div className="flex justify-between mb-md text-sm"><span className="text-secondary">GST (5%)</span><span>₹{tax}</span></div>
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-md)', marginTop: 'var(--space-md)' }} className="flex justify-between">
          <span style={{ fontWeight: 700, fontSize: 'var(--font-size-lg)' }}>Total</span>
          <span style={{ fontWeight: 800, fontSize: 'var(--font-size-lg)', color: 'var(--color-primary)' }}>₹{total.toFixed(2)}</span>
        </div>
      </div>

      <button className="btn btn-primary btn-full btn-lg" onClick={() => navigate('/checkout')}>
        Proceed to Checkout — ₹{total.toFixed(2)}
      </button>
    </div>
  );
};

export default Cart;
