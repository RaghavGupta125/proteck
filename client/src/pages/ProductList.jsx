import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { ProductCard } from '../components/products/ProductCard';
import { Input } from '../components/ui/Input';
import { Search, Loader2, FilterX } from 'lucide-react';

const ProductList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters state
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch Categories
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const { data } = await api.get('/categories');
        setCategories(data.data);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };
    fetchCats();
  }, []);

  // Fetch Products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const currentQ = searchParams.get('q') || '';
      const currentCat = searchParams.get('category') || '';
      const currentPage = searchParams.get('page') || 1;

      let uri = `/products?page=${currentPage}&limit=12`;
      if (currentQ) uri += `&q=${currentQ}`;
      if (currentCat) uri += `&category=${currentCat}`;

      const { data } = await api.get(uri);
      setProducts(data.data);
      setTotalPages(data.pagination?.pages || 1);
      setPage(Number(currentPage));

    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle Search Submit
  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (searchTerm) params.set('q', searchTerm);
    else params.delete('q');
    params.set('page', 1);
    setSearchParams(params);
  };

  // Handle Category Click
  const handleCategorySelect = (slug) => {
    const params = new URLSearchParams(searchParams);
    if (slug === selectedCategory) {
      // Deselect
      params.delete('category');
      setSelectedCategory('');
    } else {
      params.set('category', slug);
      setSelectedCategory(slug);
    }
    params.set('page', 1);
    setSearchParams(params);
  };

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSearchParams(new URLSearchParams());
  };

  // Pagination Handler
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(searchParams);
    params.set('page', newPage);
    setSearchParams(params);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Search */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900">
            Industrial Catalog
          </h1>
          <p className="mt-2 text-sm text-surface-500">
            Browse our complete range of water treatment products.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full max-w-sm items-center relative">
          <Input 
            placeholder="Search products, SKUs..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
          <button type="submit" className="absolute right-3 top-2.5 text-surface-400 hover:text-primary-600">
            <Search className="h-5 w-5" />
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Filters */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="sticky top-24 rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-surface-900">Categories</h3>
              {(selectedCategory || searchTerm) && (
                <button 
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
                >
                  <FilterX className="h-3 w-3" /> Clear
                </button>
              )}
            </div>
            <ul className="space-y-2">
              {categories.map((category) => (
                <li key={category._id}>
                  <button
                    onClick={() => handleCategorySelect(category.slug)}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition-colors ${
                      selectedCategory === category.slug 
                        ? 'bg-primary-50 text-primary-700 font-medium' 
                        : 'text-surface-600 hover:bg-surface-50 hover:text-surface-900'
                    }`}
                  >
                    {category.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button 
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="rounded-md border border-surface-300 px-3 py-1 text-sm font-medium hover:bg-surface-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm font-medium text-surface-700">
                    Page {page} of {totalPages}
                  </span>
                  <button 
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    className="rounded-md border border-surface-300 px-3 py-1 text-sm font-medium hover:bg-surface-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-surface-300 bg-surface-50">
              <Search className="h-10 w-10 text-surface-400 mb-2" />
              <h3 className="text-lg font-medium text-surface-900">No products found</h3>
              <p className="text-sm text-surface-500">Try adjusting your search or filters.</p>
              <button 
                onClick={clearFilters}
                className="mt-4 text-sm font-medium text-primary-600 hover:text-primary-500"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductList;
