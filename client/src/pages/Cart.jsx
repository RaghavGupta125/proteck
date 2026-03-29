import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import api from '../api/axios';
import { formatCurrency } from '../utils/helpers';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Trash2, ArrowRight, ShoppingBag, Loader2 } from 'lucide-react';

const Cart = () => {
  const { cart, loading, updateQuantity, removeItem, clearCart, getCartCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  const calculateTotalTax = () => {
    if (!cart || !cart.items) return 0;
    let tax = 0;
    cart.items.forEach(item => {
      const rate = item.product.taxRate !== undefined ? item.product.taxRate : 18;
      tax += item.unitPrice * item.quantity * (rate / 100);
    });
    return Math.round(tax * 100) / 100;
  };

  const totalTax = calculateTotalTax();
  const grandTotal = (cart?.totalAmount || 0) + totalTax;
  
  
  // Script loaded flag for Razorpay
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  useEffect(() => {
    // Load Razorpay Script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleCheckout = async () => {
    if (!razorpayLoaded) {
      setCheckoutError('Payment gateway is loading. Please try again in a moment.');
      return;
    }

    setIsCheckingOut(true);
    setCheckoutError(null);

    try {
      // 1. Create the Local Order
      const { data } = await api.post('/orders', { paymentMethod: 'razorpay' });
      const orderData = data.data.order;

      // 2. Create Razorpay Order
      const rzpRes = await api.post('/payment/create-order', { orderId: orderData._id });
      const rzpData = rzpRes.data.data;

      // 3. Open Razorpay Checkout Modal
      const options = {
        key: rzpData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_123', 
        amount: rzpData.amount,
        currency: rzpData.currency,
        name: 'WaterTreat Industries',
        description: 'B2B Equipment Purchase',
        image: 'https://placehold.co/100x100/1e3a5f/ffffff?text=WT',
        order_id: rzpData.razorpayOrderId,
        
        handler: async function (response) {
          try {
            // 4. Verify Payment
            await api.post('/payment/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: orderData._id
            });
            
            // 4. Success — Redirect to orders page
            navigate('/orders', { 
              state: { success: true, message: 'Order placed and payment verified successfully.' } 
            });
          } catch (err) {
            console.error('Payment Verification Failed', err);
            setCheckoutError('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: {
          color: '#3870a1' // primary-500
        },
        modal: {
          ondismiss: function() {
            setCheckoutError('Payment was cancelled. Order is saved as Pending Payment.');
            // Still navigate to orders so they can retry payment later
            setTimeout(() => navigate('/orders'), 2000);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response){
        setCheckoutError(`Payment failed: ${response.error.description}`);
      });
      
      rzp.open();
      
    } catch (err) {
      setCheckoutError(err.response?.data?.message || 'Failed to initialize checkout. Please check stock limits.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-16rem)] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 sm:px-6 lg:px-8">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-surface-100 text-surface-400">
          <ShoppingBag className="h-12 w-12" />
        </div>
        <h2 className="mt-6 text-2xl font-bold text-surface-900">Your cart is empty</h2>
        <p className="mt-2 text-surface-500 text-center max-w-md">
          Looks like you haven't added any industrial components or plants to your cart yet.
        </p>
        <div className="mt-8">
          <Link to="/products">
            <Button size="lg">Browse Products</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-surface-900 mb-8 mt-4">
        Shopping Cart
      </h1>

      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-12 xl:gap-x-16">
        {/* Cart Items */}
        <section className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-surface-200 pb-4">
            <h2 className="text-lg font-medium text-surface-900">
              Items Checkout ({getCartCount()})
            </h2>
            <button 
              onClick={clearCart}
              className="text-sm font-medium text-red-600 hover:text-red-500"
            >
              Clear Cart
            </button>
          </div>

          <ul className="divide-y divide-surface-200 border-b border-surface-200">
            {cart.items.map((item) => (
              <li key={item._id} className="flex py-6 sm:py-8">
                <div className="shrink-0">
                  <img
                    src={item.product.images[0] || 'https://placehold.co/100x100/1e3a5f/ffffff'}
                    alt={item.product.name}
                    className="h-24 w-24 rounded-md object-cover object-center sm:h-32 sm:w-32 border border-surface-200"
                  />
                </div>

                <div className="ml-4 flex flex-1 flex-col justify-between sm:ml-6">
                  <div className="relative pr-9 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:pr-0">
                    <div>
                      <div className="flex justify-between">
                        <h3 className="text-base font-medium">
                          <Link to={`/products/${item.product.slug}`} className="text-surface-900 hover:text-primary-600">
                            {item.product.name}
                          </Link>
                        </h3>
                      </div>
                      <p className="mt-1 text-sm text-surface-500">SKU: {item.product.sku}</p>
                      
                      {/* Configuration Options */}
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="mt-2 text-xs text-surface-500 space-y-1">
                          {item.selectedOptions.map((opt, i) => (
                            <div key={i}>
                              <span className="font-medium text-surface-700">{opt.group}:</span> {opt.label}
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="mt-2 text-lg font-bold text-surface-900">
                        {formatCurrency(item.unitPrice)}
                      </p>
                    </div>

                    <div className="mt-4 sm:mt-0 sm:pr-9">
                      <label htmlFor={`quantity-${item._id}`} className="sr-only">
                        Quantity, {item.product.name}
                      </label>
                      <div className="flex items-center rounded-md border border-surface-300 w-min">
                        <button 
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          className="px-3 py-1 text-surface-500 hover:text-primary-600 disabled:opacity-50"
                          disabled={item.quantity <= 1}
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="px-3 py-1 text-surface-500 hover:text-primary-600 disabled:opacity-50"
                          disabled={item.product.stock <= item.quantity}
                        >
                          +
                        </button>
                      </div>

                      <div className="absolute right-0 top-0 sm:right-6 sm:top-auto">
                        <button
                          type="button"
                          onClick={() => removeItem(item._id)}
                          className="-m-2 inline-flex p-2 text-surface-400 hover:text-red-500"
                        >
                          <span className="sr-only">Remove</span>
                          <Trash2 className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Order Summary */}
        <section className="mt-16 rounded-xl bg-surface-50 px-4 py-6 sm:p-6 lg:col-span-5 lg:mt-0 lg:p-8 border border-surface-200">
          <h2 className="text-lg font-medium text-surface-900">Order summary</h2>

          <dl className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <dt className="text-sm text-surface-600">Subtotal</dt>
              <dd className="text-sm font-medium text-surface-900">{formatCurrency(cart.totalAmount || 0)}</dd>
            </div>

            <div className="flex items-center justify-between border-t border-surface-200 pt-4">
              <dt className="flex text-sm text-surface-600">
                <span>Total Tax</span>
              </dt>
              <dd className="text-sm font-medium text-surface-900">{formatCurrency(totalTax)}</dd>
            </div>

            <div className="flex items-center justify-between border-t border-surface-200 pt-4">
              <dt className="text-base font-bold text-surface-900">Order total</dt>
              <dd className="text-2xl font-black text-primary-600">{formatCurrency(grandTotal)}</dd>
            </div>
          </dl>

          {checkoutError && (
            <div className="mt-6 rounded-md bg-red-50 p-4 border border-red-200">
              <p className="text-sm text-red-700">{checkoutError}</p>
            </div>
          )}

          <div className="mt-6">
            <Button
              type="button"
              className="w-full"
              size="lg"
              isLoading={isCheckingOut}
              onClick={handleCheckout}
            >
              Checkout & Pay Online 
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
          
          <div className="mt-4 text-center text-xs text-surface-500">
            Secured by Razorpay. 100% genuine parts guarantee.
          </div>
        </section>
      </div>
    </div>
  );
};

export default Cart;
