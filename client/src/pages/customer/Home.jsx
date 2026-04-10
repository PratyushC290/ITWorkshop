import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { restaurantAPI } from '../../api/restaurant.api';
import Loader from '../../components/common/Loader';
import { FiSearch, FiStar, FiClock, FiMapPin } from 'react-icons/fi';
import { formatCurrency, getApiErrorMessage } from '../../utils/app';
import './Home.css';

const CUISINES = ['All', 'Indian', 'Chinese', 'Italian', 'Mexican', 'Japanese', 'Thai', 'American', 'Mediterranean'];

const Home = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [pagination, setPagination] = useState({});
  const [error, setError] = useState('');

  const fetchRestaurants = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await restaurantAPI.getAll({
        search,
        cuisine: selectedCuisine !== 'All' ? selectedCuisine : undefined,
        ...params,
      });
      setRestaurants(data.data.restaurants || []);
      setPagination(data.data.pagination || {});
    } catch (error) {
      setRestaurants([]);
      setError(getApiErrorMessage(error, 'Failed to load restaurants'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [selectedCuisine]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRestaurants();
  };

  return (
    <div className="home-page">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-content container">
          <h1 className="hero-title animate-fade-in-up">
            Discover the best <span className="text-gradient">food</span> around you
          </h1>
          <p className="hero-subtitle animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Order from top restaurants delivered to your doorstep in minutes
          </p>

          <form className="hero-search animate-fade-in-up" style={{ animationDelay: '0.2s' }} onSubmit={handleSearch}>
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search for restaurants or cuisines..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </section>

      {/* Cuisine Filter */}
      <section className="cuisine-section container">
        <div className="cuisine-scroll">
          {CUISINES.map((cuisine) => (
            <button
              key={cuisine}
              className={`cuisine-chip ${selectedCuisine === cuisine ? 'active' : ''}`}
              onClick={() => setSelectedCuisine(cuisine)}
            >
              {cuisine}
            </button>
          ))}
        </div>
      </section>

      {/* Restaurant Grid */}
      <section className="restaurants-section container">
        <h2 className="section-title">
          {selectedCuisine === 'All' ? 'Popular Restaurants' : `${selectedCuisine} Restaurants`}
        </h2>
        {pagination.total ? (
          <p className="text-secondary mb-lg">
            Showing {restaurants.length} of {pagination.total} restaurants
          </p>
        ) : null}

        {loading ? (
          <Loader text="Finding restaurants..." />
        ) : error ? (
          <div className="empty-state">
            <span className="empty-icon">!</span>
            <h3>We could not load restaurants</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => fetchRestaurants()}>
              Try Again
            </button>
          </div>
        ) : restaurants.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🍽️</span>
            <h3>No restaurants found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="restaurant-grid">
            {restaurants.map((restaurant, i) => (
              <Link
                to={`/restaurant/${restaurant._id}`}
                key={restaurant._id}
                className="restaurant-card animate-fade-in-up"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="restaurant-image">
                  <img
                    src={restaurant.images?.[0]?.url || `https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=250&fit=crop`}
                    alt={restaurant.name}
                    loading="lazy"
                  />
                  {restaurant.isOpen ? (
                    <span className="badge badge-success open-badge">Open</span>
                  ) : (
                    <span className="badge badge-error open-badge">Closed</span>
                  )}
                  <div className="delivery-fee-badge">{formatCurrency(restaurant.deliveryFee)} delivery</div>
                </div>

                <div className="restaurant-info">
                  <div className="restaurant-header">
                    <h3>{restaurant.name}</h3>
                    <div className="rating">
                      <FiStar className="star-icon" />
                      <span>{restaurant.rating?.average?.toFixed(1) || '—'}</span>
                    </div>
                  </div>

                  <p className="cuisine-tags">
                    {restaurant.cuisine?.join(', ') || 'Multi-Cuisine'}
                  </p>

                  <div className="restaurant-meta">
                    <span><FiClock /> {restaurant.avgPrepTime} min</span>
                    <span><FiMapPin /> {restaurant.address?.city}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
