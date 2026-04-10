import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { restaurantAPI } from '../../api/restaurant.api';
import { useCart } from '../../contexts/CartContext';
import Loader from '../../components/common/Loader';
import { FiStar, FiClock, FiMapPin, FiPlus } from 'react-icons/fi';
import { formatCurrency, getApiErrorMessage } from '../../utils/app';
import './RestaurantDetail.css';

const RestaurantDetail = () => {
  const { id } = useParams();
  const { addItem, restaurantId, totalItems, subtotal } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setError('');
      try {
        const [resRes, menuRes] = await Promise.all([
          restaurantAPI.getById(id),
          restaurantAPI.getMenu(id),
        ]);
        setRestaurant(resRes.data.data);
        setMenuItems(menuRes.data.data || []);
      } catch (error) {
        setError(getApiErrorMessage(error, 'Failed to load restaurant details'));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) return <Loader size="lg" text="Loading restaurant..." />;
  if (error) return <div className="page container empty-state"><h3>{error}</h3></div>;
  if (!restaurant) return <div className="empty-state"><h3>Restaurant not found</h3></div>;

  const categories = ['All', ...new Set(menuItems.map((item) => item.category).filter(Boolean))];
  const filteredItems = menuItems.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false;
    if (vegOnly && !item.isVeg) return false;
    return true;
  });

  // Group by category
  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <div className="detail-page container page">
      {/* Restaurant Header */}
      <div className="detail-hero animate-fade-in">
        <div className="detail-hero-img">
          <img
            src={restaurant.images?.[0]?.url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=300&fit=crop'}
            alt={restaurant.name}
          />
          <div className="detail-hero-overlay"></div>
        </div>
        <div className="detail-hero-info">
          <h1>{restaurant.name}</h1>
          <p className="detail-cuisine">{restaurant.cuisine?.join(' • ')}</p>
          <div className="detail-meta">
            <span className="rating"><FiStar /> {restaurant.rating?.average?.toFixed(1) || '—'} ({restaurant.rating?.count || 0} reviews)</span>
            <span><FiClock /> {restaurant.avgPrepTime} min</span>
            <span><FiMapPin /> {restaurant.address?.city}</span>
          </div>
          <p className="detail-desc">{restaurant.description}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="menu-filters animate-fade-in-up">
        <div className="category-tabs">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`cuisine-chip ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <label className="veg-toggle">
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
          <span className="veg-indicator"></span> Veg Only
        </label>
      </div>

      {/* Menu */}
      <div className="menu-section">
        {Object.entries(groupedItems).map(([category, items]) => (
          <div key={category} className="menu-category animate-fade-in-up">
            <h2 className="category-title">{category}</h2>
            <div className="menu-items">
              {items.map((item) => (
                <div key={item._id} className="menu-item card">
                  <div className="menu-item-info">
                    <div className={item.isVeg ? 'veg-indicator' : 'nonveg-indicator'}></div>
                    <h3>{item.name}</h3>
                    <p className="item-desc">{item.description}</p>
                    <p className="item-price">{formatCurrency(item.price)}</p>
                  </div>
                  <div className="menu-item-action">
                    {item.image?.url && (
                      <img src={item.image.url} alt={item.name} className="item-image" />
                    )}
                    <button
                      className="btn btn-primary btn-sm add-btn"
                      onClick={() => addItem(item, restaurant)}
                    >
                      <FiPlus /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {restaurantId === restaurant._id && totalItems > 0 && (
        <Link to="/cart" className="detail-cart-bar card-elevated">
          <div>
            <strong>{totalItems} item{totalItems > 1 ? 's' : ''} in cart</strong>
            <p className="text-secondary">Ready to checkout from {restaurant.name}</p>
          </div>
          <span>{formatCurrency(subtotal)}</span>
        </Link>
      )}
    </div>
  );
};

export default RestaurantDetail;
