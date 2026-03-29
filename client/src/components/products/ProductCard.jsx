import { Link } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/helpers';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ShoppingCart, LogIn } from 'lucide-react';

const ProductCard = ({ product }) => {
  const { user } = useAuth();
  const { addToCart, loading } = useCart();

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!user) return; // Protected by UI
    await addToCart(product._id, 1);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-surface-200 bg-white transition-all hover:border-primary-200 hover:shadow-lg">
      {/* Image Area */}
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-surface-100">
        <img
          src={product.images?.[0] || 'https://placehold.co/600x400/1e3a5f/ffffff?text=Image+Coming+Soon'}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-2">
          {product.isFeatured && <Badge variant="warning">Featured</Badge>}
          {product.type === 'configurable' && <Badge variant="primary">Configurable</Badge>}
        </div>
        {/* Out of Stock Overlay */}
        {product.stock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm">
            <span className="rounded-md bg-red-600 px-4 py-2 font-semibold text-white">Out of Stock</span>
          </div>
        )}
      </Link>

      {/* Content Area */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 text-xs font-medium text-primary-600">
          {product.category?.name || 'Category'}
        </div>
        <Link to={`/products/${product.slug}`} className="mb-2 line-clamp-2 min-h-[3rem] text-lg font-semibold leading-tight text-surface-900 group-hover:text-primary-600">
          {product.name}
        </Link>
        
        {/* SKU & Stock */}
        <div className="mb-4 flex items-center justify-between text-xs text-surface-500">
          <span>SKU: {product.sku}</span>
          {product.stock > 0 && product.stock <= product.lowStockThreshold && (
            <span className="text-amber-600">Only {product.stock} left</span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between">
          <div>
            <div className="text-xs text-surface-500">available at</div>
            <div className="text-xl font-bold text-surface-900">
              {formatCurrency(product.basePrice)} <span className="text-sm font-normal text-surface-500">+ tax</span>
            </div>
          </div>
          
          {product.type === 'standard' && product.stock > 0 ? (
            user ? (
              <Button 
                onClick={handleAddToCart} 
                size="icon" 
                variant="primary" 
                title="Add to Cart"
                isLoading={loading}
              >
                <ShoppingCart className="h-5 w-5" />
              </Button>
            ) : (
              <Link to="/login" title="Login to Buy">
                <Button size="icon" variant="outline">
                  <LogIn className="h-5 w-5" />
                </Button>
              </Link>
            )
          ) : (
            <Link to={`/products/${product.slug}`}>
              <Button variant="outline" size="sm">
                {product.type === 'configurable' ? 'Configure' : 'View'}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export { ProductCard };
