import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { LogOut, ShoppingCart, User as UserIcon, Shield, Package } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { getCartCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardLink = () => {
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'staff') return '/staff';
    return '/orders';
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-surface-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo & Main Nav */}
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 font-bold text-white">
              W
            </div>
            <span className="text-xl font-bold tracking-tight text-primary-900">
              Water<span className="text-primary-600">Treat</span>
            </span>
          </Link>
          
          <nav className="hidden md:flex md:gap-6">
            <Link to="/products" className="text-sm font-medium text-surface-600 hover:text-primary-600 transition-colors">
              All Products
            </Link>
          </nav>
        </div>

        {/* Right Nav */}
        <div className="flex items-center gap-4">
          {/* Cart Icon (only if logged in as customer) */}
          {user && user.role === 'customer' && (
            <Link to="/cart" className="relative p-2 text-surface-600 hover:text-primary-600 transition-colors">
              <ShoppingCart className="h-6 w-6" />
              {getCartCount() > 0 && (
                <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white ring-2 ring-white">
                  {getCartCount()}
                </span>
              )}
            </Link>
          )}

          {/* User Menu */}
          {user ? (
            <div className="flex items-center gap-4 border-l border-surface-200 pl-4">
              <div className="hidden flex-col items-end sm:flex">
                <span className="text-sm font-medium text-surface-900">{user.name}</span>
                <span className="text-xs text-surface-500 capitalize">{user.role}</span>
              </div>
              
              <Link
                to={getDashboardLink()}
                className="flex items-center gap-2 rounded-md bg-surface-100 px-3 py-2 text-sm font-medium text-surface-700 hover:bg-surface-200"
              >
                {user.role === 'admin' ? <Shield className="h-4 w-4" /> : user.role === 'staff' ? <Package className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              
              <button
                onClick={handleLogout}
                className="p-2 text-surface-400 hover:text-red-600 transition-colors rounded-md hover:bg-red-50"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 border-l border-surface-200 pl-4">
              <Link to="/login" className="text-sm font-medium text-surface-600 hover:text-primary-600">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export { Navbar };
