import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'cartState';

const getStoredCart = () => {
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    localStorage.removeItem(CART_STORAGE_KEY);
    return null;
  }
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

export const CartProvider = ({ children }) => {
  const storedCart = getStoredCart();
  const [items, setItems] = useState(storedCart?.items || []);
  const [restaurantId, setRestaurantId] = useState(storedCart?.restaurantId || null);
  const [restaurantName, setRestaurantName] = useState(storedCart?.restaurantName || '');
  const [deliveryFee, setDeliveryFee] = useState(storedCart?.deliveryFee || 0);

  const addItem = useCallback((item, restaurant) => {
    setItems((prev) => {
      // If cart has items from a different restaurant, clear it
      if (restaurantId && restaurantId !== restaurant._id) {
        toast.error('Cart cleared — you can only order from one restaurant at a time');
        setRestaurantId(restaurant._id);
        setRestaurantName(restaurant.name);
        setDeliveryFee(restaurant.deliveryFee || 30);
        return [{ ...item, quantity: 1 }];
      }

      if (!restaurantId) {
        setRestaurantId(restaurant._id);
        setRestaurantName(restaurant.name);
        setDeliveryFee(restaurant.deliveryFee || 30);
      }

      // Check if item already in cart
      const existingIndex = prev.findIndex((i) => i._id === item._id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += 1;
        return updated;
      }

      return [...prev, { ...item, quantity: 1 }];
    });
    toast.success(`${item.name} added to cart`);
  }, [restaurantId]);

  const removeItem = useCallback((itemId) => {
    setItems((prev) => {
      const updated = prev.filter((i) => i._id !== itemId);
      if (updated.length === 0) {
        setRestaurantId(null);
        setRestaurantName('');
        setDeliveryFee(0);
      }
      return updated;
    });
  }, []);

  const updateQuantity = useCallback((itemId, quantity) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item._id === itemId ? { ...item, quantity } : item))
    );
  }, [removeItem]);

  const clearCart = useCallback(() => {
    setItems([]);
    setRestaurantId(null);
    setRestaurantName('');
    setDeliveryFee(0);
  }, []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  useEffect(() => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        items,
        restaurantId,
        restaurantName,
        deliveryFee,
      })
    );
  }, [items, restaurantId, restaurantName, deliveryFee]);

  const value = {
    items,
    restaurantId,
    restaurantName,
    deliveryFee,
    totalItems,
    subtotal,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
