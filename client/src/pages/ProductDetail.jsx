import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { formatCurrency } from '../utils/helpers';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Loader2, ShoppingCart, Check, ShieldCheck, Truck } from 'lucide-react';

const ProductDetail = () => {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State for configuration selections
  const [selections, setSelections] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  // Computed price state (fetched from server)
  const [calculatedPrice, setCalculatedPrice] = useState({
    finalPrice: 0,
    originalPrice: 0,
    discountPercentage: 0
  });
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await api.get(`/products/${slug}`);
        const p = data.data.product;
        setProduct(p);

        // Initialize default selections for configurable products
        if (p.type === 'configurable' && p.configOptions) {
          const defaults = {};
          p.configOptions.forEach(opt => {
            if (opt.options.length > 0) {
              defaults[opt.name] = opt.options[0].label;
            }
          });
          setSelections(defaults);
        }
      } catch (err) {
        setError('Failed to load product details.');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [slug]);

  // Recalculate price when quantity or selections change
  useEffect(() => {
    if (!product) return;

    const calculatePrice = async () => {
      setCalculating(true);
      try {
        // Build selectedOptions array format for the backend API
        const selectedOptionsList = Object.entries(selections).map(([group, label]) => ({
          group,
          label
        }));

        const { data } = await api.post(`/products/${slug}/price`, {
          quantity,
          selectedOptions: selectedOptionsList
        });

        setCalculatedPrice(data.data);
      } catch (err) {
        console.error('Pricing calculation failed', err);
      } finally {
        setCalculating(false);
      }
    };

    calculatePrice();
  }, [product, slug, selections, quantity]);

  const handleConfigChange = (group, label) => {
    setSelections(prev => ({ ...prev, [group]: label }));
  };

  const handleAddToCart = async () => {
    if (!user) return;
    setAddingToCart(true);
    try {
      const selectedOptionsList = Object.entries(selections).map(([group, label]) => ({
        group,
        label
      }));

      await addToCart(product._id, quantity, selectedOptionsList);
      // Optional: Add a toast notification here
    } catch (err) {
      console.error('Add to cart failed', err);
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) return (
    <div className="flex h-[calc(100vh-16rem)] items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
    </div>
  );

  if (error || !product) return (
    <div className="mx-auto max-w-7xl px-4 py-16 text-center">
      <h2 className="text-2xl font-bold text-surface-900">Product not found</h2>
      <Link to="/products" className="mt-4 inline-block text-primary-600 hover:underline">
        Back to Catalog
      </Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-8 flex text-sm text-surface-500">
        <Link to="/" className="hover:text-primary-600">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/products" className="hover:text-primary-600">Products</Link>
        <span className="mx-2">/</span>
        <Link to={`/products?category=${product.category?.slug}`} className="hover:text-primary-600">
          {product.category?.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-surface-900 truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        {/* Left: Images */}
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white p-4 shadow-sm md:p-8">
            <img
              src={product.images[0] || 'https://placehold.co/600x400/1e3a5f/ffffff?text=Image+Coming+Soon'}
              alt={product.name}
              className="h-full w-full object-contain aspect-square"
            />
          </div>
          <div className="grid grid-cols-4 gap-4">
            {product.images.slice(1, 5).map((img, idx) => (
              <div key={idx} className="overflow-hidden rounded-lg border border-surface-200 bg-white aspect-square cursor-pointer hover:border-primary-500">
                <img src={img} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Info & Config */}
        <div className="flex flex-col">
          <div className="mb-2 flex items-center gap-3">
            <span className="text-sm font-medium text-primary-600 uppercase tracking-wider">
              {product.category?.name}
            </span>
            {product.type === 'configurable' && (
              <Badge variant="primary">Configurable Plant</Badge>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-surface-900 sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 text-sm text-surface-500">SKU: {product.sku}</p>

          <p className="mt-4 text-base text-surface-600 leading-relaxed">
            {product.description}
          </p>

          <div className="my-6 border-b border-surface-200"></div>

          {/* Pricing Section (Server Calculated) */}
          <div className="mb-6 rounded-xl bg-surface-50 p-6 border border-surface-200">
            {calculating ? (
              <div className="flex items-center gap-2 text-surface-500">
                <Loader2 className="h-5 w-5 animate-spin" /> Calculating B2B price...
              </div>
            ) : (
              <div className="flex items-end gap-4">
                <div className="text-4xl font-extrabold text-surface-900">
                  {formatCurrency(calculatedPrice.unitPrice)}
                  <span className="text-sm font-normal text-surface-500 block mt-1">
                    {user ? 'Your B2B Price (excl. GST)' : 'List Price (excl. GST)'}
                  </span>
                </div>
                {calculatedPrice.discountPercentage > 0 && (
                  <div className="mb-1 text-lg text-surface-400 line-through">
                    {formatCurrency(calculatedPrice.originalPrice)}
                  </div>
                )}
                {calculatedPrice.discountPercentage > 0 && (
                  <Badge variant="success" className="mb-2">
                    {calculatedPrice.discountPercentage}% OFF
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Configuration Options (If Applicable) */}
          {product.type === 'configurable' && product.configOptions && (
            <div className="mb-8 space-y-6">
              <h3 className="text-lg font-bold text-surface-900">Configure Plant</h3>
              {product.configOptions.map((opt) => (
                <div key={opt.name}>
                  <label className="block text-sm font-medium text-surface-700 mb-2">
                    {opt.name}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {opt.options.map((option) => {
                      const isSelected = selections[opt.name] === option.label;
                      return (
                        <div
                          key={option.label}
                          onClick={() => handleConfigChange(opt.name, option.label)}
                          className={`cursor-pointer rounded-lg border p-3 transition-all ${isSelected
                              ? 'border-primary-600 bg-primary-50 ring-1 ring-primary-600'
                              : 'border-surface-200 bg-white hover:border-surface-300'
                            }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${isSelected ? 'text-primary-900' : 'text-surface-900'}`}>
                              {option.label}
                            </span>
                            {isSelected && <Check className="h-4 w-4 text-primary-600" />}
                          </div>
                          {option.priceAddon > 0 && (
                            <span className="mt-1 block text-xs text-surface-500">
                              + {formatCurrency(option.priceAddon)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add to Cart Actions */}
          <div className="mb-8 flex items-center gap-4">
            <div className="flex items-center rounded-md border border-surface-300 bg-white">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="px-4 py-3 text-surface-500 hover:text-primary-600 disabled:opacity-50"
                disabled={quantity <= 1}
              >
                -
              </button>
              <span className="w-8 text-center font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity(q => q + 1)}
                className="px-4 py-3 text-surface-500 hover:text-primary-600 disabled:opacity-50"
                disabled={product.stock <= quantity}
              >
                +
              </button>
            </div>

            {user ? (
              <Button
                size="lg"
                className="flex-1"
                disabled={product.stock === 0}
                isLoading={addingToCart}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </Button>
            ) : (
              <Link to="/login" className="flex-1">
                <Button size="lg" variant="secondary" className="w-full">
                  Login for Wholesale Pricing
                </Button>
              </Link>
            )}
          </div>

          <div className="mt-auto grid grid-cols-2 gap-4 border-t border-surface-200 pt-6">
            <div className="flex items-center gap-3 text-sm text-surface-600">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              Genuine Parts Guarantee
            </div>
            <div className="flex items-center gap-3 text-sm text-surface-600">
              <Truck className="h-5 w-5 text-blue-500" />
              Pan India Dispatch
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Sub-section */}
      {product.specifications && Object.keys(product.specifications).length > 0 && (
        <div className="mt-16 sm:mt-24 border-t border-surface-200 pt-10">
          <h2 className="text-2xl font-bold text-surface-900 mb-6">Technical Specifications</h2>
          <div className="rounded-xl border border-surface-200 overflow-hidden bg-white">
            <dl className="divide-y divide-surface-200">
              {Object.entries(product.specifications).map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 gap-4 px-6 py-4 hover:bg-surface-50">
                  <dt className="text-sm font-medium text-surface-500">{key}</dt>
                  <dd className="col-span-2 text-sm text-surface-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
