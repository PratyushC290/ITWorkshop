import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { FiShoppingCart, FiLogOut, FiUser, FiMenu, FiX, FiHome } from 'react-icons/fi';
import { MdDeliveryDining, MdRestaurant, MdAdminPanelSettings } from 'react-icons/md';
import { useEffect, useRef, useState } from 'react';
import { getDashboardRoute } from '../../utils/app';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout, role } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleIcon = () => {
    switch (role) {
      case 'restaurant': return <MdRestaurant />;
      case 'rider': return <MdDeliveryDining />;
      case 'admin': return <MdAdminPanelSettings />;
      default: return <FiUser />;
    }
  };

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isCustomer = role === 'customer';

  return (
    <nav className="navbar glass">
      <div className="navbar-container container">
        <Link to={isCustomer ? "/" : getDashboardRoute(role)} className="navbar-logo">
          <span className="logo-icon">🍕</span>
          <span className="logo-text">Zomato<span className="logo-accent">Clone</span></span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'active' : ''}`}>
          {isAuthenticated ? (
            <>
              {role === 'customer' && (
                <>
                  <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
                    <FiHome /> Home
                  </Link>
                  <Link to="/orders" className={`nav-link ${location.pathname === '/orders' ? 'active' : ''}`}>
                    My Orders
                  </Link>
                </>
              )}

              {role !== 'customer' && (
                <Link to={getDashboardRoute(role)} className="nav-link">
                  {getRoleIcon()} Dashboard
                </Link>
              )}

              <div className="nav-user">
                {role === 'customer' && (
                  <Link to="/cart" className="nav-cart">
                    <FiShoppingCart />
                    {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
                  </Link>
                )}

                <div className="nav-profile" ref={profileRef}>
                  <div 
                    className="profile-avatar"
                    onClick={() => setProfileOpen(!profileOpen)}
                  >
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className={`profile-dropdown ${profileOpen ? 'show' : ''}`}>
                    <div className="dropdown-header">
                      <strong>{user?.name}</strong>
                      <span className="badge badge-primary">{role}</span>
                    </div>
                    <Link to="/profile" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                      <FiUser /> Profile
                    </Link>
                    <button onClick={() => { setProfileOpen(false); handleLogout(); }} className="dropdown-item text-error">
                      <FiLogOut /> Logout
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          )}
        </div>

        <button className="navbar-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
