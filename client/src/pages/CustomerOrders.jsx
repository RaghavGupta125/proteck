import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatCurrency, formatDate, getOrderStatusColor } from '../utils/helpers';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Package, Truck, Receipt, ExternalLink, Loader2 } from 'lucide-react';

const CustomerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await api.get('/orders');
        setOrders(data.data.orders);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-16rem)] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 sm:px-6 lg:px-8">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-surface-100 text-surface-400">
          <Receipt className="h-12 w-12" />
        </div>
        <h2 className="mt-6 text-2xl font-bold text-surface-900">No Orders Yet</h2>
        <p className="mt-2 text-surface-500 text-center max-w-md">
          You haven't placed any wholesale B2B orders yet.
        </p>
        <div className="mt-8 flex gap-4">
          <Link to="/products">
            <Button size="lg">Browse Catalog</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-surface-900">
            Order History
          </h1>
          <p className="mt-2 text-sm text-surface-500">
            Check the status of recent orders, track shipments, and download invoices.
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {orders.map((order) => (
          <div key={order._id} className="overflow-hidden rounded-xl border border-surface-200 bg-white shadow-sm">
            {/* Order Header */}
            <div className="flex flex-col border-b border-surface-200 bg-surface-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
                <div>
                  <dt className="text-xs font-medium text-surface-500 uppercase tracking-wider">Date placed</dt>
                  <dd className="mt-1 text-sm font-semibold text-surface-900">{formatDate(order.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-surface-500 uppercase tracking-wider">Order number</dt>
                  <dd className="mt-1 text-sm font-semibold text-surface-900">#{order.orderNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-surface-500 uppercase tracking-wider">Total amount</dt>
                  <dd className="mt-1 text-sm font-semibold text-surface-900">{formatCurrency(order.totalAmount)}</dd>
                </div>
              </div>
              
              <div className="mt-4 flex items-center justify-between sm:mt-0 sm:justify-end gap-4">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${getOrderStatusColor(order.status)}`}>
                  {order.status}
                </span>
                
                {/* Pending Payment Fix */}
                {order.payment.status === 'pending' && order.status !== 'cancelled' && (
                  <Button variant="danger" size="sm" onClick={() => window.location.href='/cart'}>
                    Pay Now
                  </Button>
                )}
              </div>
            </div>

            {/* Order Items */}
            <ul className="divide-y divide-surface-200">
              {order.items.map((item) => (
                <li key={item._id} className="p-4 sm:p-6">
                  <div className="flex items-center sm:items-start">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-surface-200 bg-surface-100 sm:h-24 sm:w-24">
                      <img
                        src={item.product?.images[0] || 'https://placehold.co/100x100/1e3a5f/ffffff'}
                        alt={item.productName}
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    
                    <div className="ml-4 flex-1 sm:ml-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-base font-semibold text-surface-900">
                          {item.productName}
                        </h4>
                        <p className="text-sm font-bold text-surface-900">
                          {formatCurrency(item.price)}
                        </p>
                      </div>
                      
                      <p className="mt-1 text-sm text-surface-500">Qty: {item.quantity}</p>
                      
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {item.selectedOptions.map((opt, i) => (
                            <p key={i} className="text-xs text-surface-500">
                              <span className="font-medium">{opt.group}:</span> {opt.label}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Tracking Footer */}
            {(order.status === 'dispatched' || order.status === 'delivered') && order.dispatchDetails?.courierName && (
              <div className="border-t border-surface-200 bg-surface-50 px-4 py-4 sm:px-6">
                <div className="flex items-center gap-4 text-sm">
                  <Truck className="h-5 w-5 text-blue-600" />
                  <div>
                    <span className="font-medium text-surface-900">Dispatched via {order.dispatchDetails.courierName}</span>
                    <span className="mx-2 text-surface-400">|</span>
                    <span className="text-surface-600">Tracking: <span className="font-medium">{order.dispatchDetails.trackingNumber}</span></span>
                  </div>
                  {order.dispatchDetails.trackingLink && (
                    <a 
                      href={order.dispatchDetails.trackingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto flex items-center gap-1 text-primary-600 hover:text-primary-500 font-medium"
                    >
                      Track Package <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CustomerOrders;
