import { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch cart when user auth state changes
  useEffect(() => {
    const fetchCart = async () => {
      if (!user) {
        setCart(null);
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/cart');
        setCart(data.data.cart);
      } catch (error) {
        console.error('Failed to fetch cart:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCart();
  }, [user]);

  const addToCart = async (productId, quantity = 1, selectedOptions = []) => {
    try {
      setLoading(true);
      const { data } = await api.post('/cart/items', {
        productId,
        quantity,
        selectedOptions,
      });
      setCart(data.data.cart);
      return data.data.cart;
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      setLoading(true);
      const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
      setCart(data.data.cart);
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId) => {
    try {
      setLoading(true);
      const { data } = await api.delete(`/cart/items/${itemId}`);
      setCart(data.data.cart);
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    try {
      setLoading(true);
      const { data } = await api.delete('/cart');
      setCart(data.data.cart);
    } finally {
      setLoading(false);
    }
  };

  const getCartCount = () => {
    if (!cart || !cart.items) return 0;
    return cart.items.reduce((total, item) => total + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        getCartCount,
        setCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
