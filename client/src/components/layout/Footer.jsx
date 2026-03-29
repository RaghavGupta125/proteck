import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="mt-auto border-t border-surface-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 font-bold text-white">
                W
              </div>
              <span className="text-xl font-bold tracking-tight text-primary-900">
                Water<span className="text-primary-600">Treat</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-surface-500">
              India's leading B2B supplier of industrial water treatment components, complete RO plants, and spare parts.
            </p>
          </div>
          
          <div>
            <h3 className="text-sm font-semibold text-surface-900 uppercase tracking-wider mb-4">Products</h3>
            <ul className="space-y-3">
              <li><Link to="/products?category=ro-membranes" className="text-sm text-surface-500 hover:text-primary-600">RO Membranes</Link></li>
              <li><Link to="/products?category=high-pressure-pumps" className="text-sm text-surface-500 hover:text-primary-600">Pumps</Link></li>
              <li><Link to="/products?category=complete-ro-plants" className="text-sm text-surface-500 hover:text-primary-600">Complete RO Plants</Link></li>
              <li><Link to="/products" className="text-sm text-surface-500 hover:text-primary-600">Browse All</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-surface-900 uppercase tracking-wider mb-4">Company</h3>
            <ul className="space-y-3">
              <li className="text-sm text-surface-500">About Us</li>
              <li className="text-sm text-surface-500">Contact Support</li>
              <li className="text-sm text-surface-500">Terms & Conditions</li>
              <li className="text-sm text-surface-500">Privacy Policy</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-12 border-t border-surface-200 pt-8 flex flex-col items-center justify-between sm:flex-row">
          <p className="text-sm text-surface-400">
            &copy; {new Date().getFullYear()} WaterTreat Industries. All rights reserved.
          </p>
          <div className="mt-4 flex gap-6 sm:mt-0">
            {/* Social icons could go here */}
          </div>
        </div>
      </div>
    </footer>
  );
};

export { Footer };
