import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { ProductCard } from '../components/products/ProductCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ArrowRight, Droplet, Shield, Zap, Settings, Loader2 } from 'lucide-react';

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/products/featured'),
          api.get('/categories')
        ]);
        setFeaturedProducts(productsRes.data.data);
        setCategories(categoriesRes.data.data.slice(0, 6)); // Just show top 6
      } catch (error) {
        console.error('Failed to fetch home data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-surface-900 border-b-8 border-primary-600">
        {/* Abstract background pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 40V0H40" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern)" />
          </svg>
        </div>
        
        <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6 lg:px-8 lg:py-32">
          <Badge variant="primary" className="mb-6 bg-primary-500/20 text-primary-300 border border-primary-500/30 px-4 py-1.5 text-sm uppercase tracking-widest">
            B2B Industrial Equipment
          </Badge>
          <h1 className="max-w-4xl text-5xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Premium Water Treatment <span className="text-primary-500">Solutions</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-surface-300 lg:text-xl">
            Direct wholesale pricing on industrial RO membranes, high-pressure pumps, control panels, and complete configurable RO plants.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link to="/products">
              <Button size="lg" className="w-full sm:w-auto font-semibold">
                Browse Catalog
              </Button>
            </Link>
            <Link to="/register">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-surface-600 text-white hover:bg-surface-800 disabled:text-surface-300">
                Register for B2B Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-y-12 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 mb-6 shadow-sm border border-primary-200">
                <Droplet className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-surface-900">Premium Quality</h3>
              <p className="mt-2 text-sm text-surface-500">Sourced from top global brands like Hydranautics, Dow, and Grundfos.</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-6 shadow-sm border border-amber-200">
                <Zap className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-surface-900">Tiered Pricing</h3>
              <p className="mt-2 text-sm text-surface-500">Dynamic wholesale discounts based on your total purchase history.</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 mb-6 shadow-sm border border-emerald-200">
                <Settings className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-surface-900">Custom RO Plants</h3>
              <p className="mt-2 text-sm text-surface-500">Configure your own multi-stage industrial RO plants online.</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-600 mb-6 shadow-sm border border-purple-200">
                <Shield className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-surface-900">Secure Procurement</h3>
              <p className="mt-2 text-sm text-surface-500">Admin-approved workflows, GST invoices, and secure payments.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-surface-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="md:flex md:items-center md:justify-between mb-10">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-surface-900">Featured Products</h2>
              <p className="mt-2 text-surface-500">Top-selling industrial components and plants.</p>
            </div>
            <Link to="/products" className="hidden text-sm font-semibold text-primary-600 hover:text-primary-500 md:flex md:items-center md:gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-y-10 sm:grid-cols-2 gap-x-6 lg:grid-cols-4 xl:gap-x-8">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
          
          <div className="mt-8 md:hidden">
            <Link to="/products">
              <Button variant="outline" className="w-full">
                View all products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-surface-900 mb-10 text-center">Browse by Category</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category) => (
              <Link 
                key={category._id} 
                to={`/products?category=${category.slug}`}
                className="group relative overflow-hidden rounded-2xl bg-surface-100 aspect-[16/9] shadow-sm transition-all hover:shadow-xl hover:-translate-y-1 border border-surface-200"
              >
                <img 
                  src={category.image} 
                  alt={category.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-950/80 via-surface-900/30 to-transparent"></div>
                <div className="absolute bottom-0 left-0 p-6 w-full">
                  <h3 className="text-xl font-bold text-white mb-1 group-hover:text-primary-300 transition-colors">{category.name}</h3>
                  <p className="text-sm text-surface-300 line-clamp-1 opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-300">{category.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
