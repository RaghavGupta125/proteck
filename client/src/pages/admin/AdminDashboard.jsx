import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Badge } from '../../components/ui/Badge';
import { AdminDataTable } from './AdminDataTable';
import { formatCurrency, formatDate, getOrderStatusColor } from '../../utils/helpers';
import { Users, IndianRupee as PhilippinePeso, ShoppingBag, PackageOpen, AlertTriangle, Loader2 } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Active tab state: 'overview', 'orders', 'products', 'customers', 'settings'
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/dashboard');
      setStats(data.data);
    } catch (error) {
      console.error('Failed to fetch admin stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex bg-surface-50 h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-surface-50">
      
      {/* Admin Sidebar */}
      <div className="w-64 bg-white border-r border-surface-200 shadow-sm flex-shrink-0">
        <div className="p-6">
          <h2 className="text-xl font-bold text-surface-900 tracking-tight">Admin Portal</h2>
          <p className="text-xs text-surface-500 mt-1">WaterTreat B2B Engine</p>
        </div>
        <nav className="mt-4 px-3 space-y-1">
          {['overview', 'orders', 'products', 'customers', 'settings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg capitalize transition-colors ${
                activeTab === tab 
                  ? 'bg-primary-50 text-primary-700' 
                  : 'text-surface-700 hover:bg-surface-100 hover:text-surface-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-surface-900 capitalize">{activeTab}</h1>
            {activeTab === 'overview' && <p className="text-sm text-surface-500 mt-1">High-level business metrics and recent activity.</p>}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Top Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                <div className="bg-white p-6 rounded-xl border border-surface-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-surface-500 uppercase tracking-wide">Total Sales</p>
                      <p className="text-2xl font-bold text-surface-900 mt-2">{formatCurrency(stats.stats.totalRevenue)}</p>
                    </div>
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><PhilippinePeso className="w-6 h-6" /></div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-surface-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-surface-500 uppercase tracking-wide">Total Orders</p>
                      <p className="text-2xl font-bold text-surface-900 mt-2">{stats.stats.totalOrders}</p>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><ShoppingBag className="w-6 h-6" /></div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-surface-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-surface-500 uppercase tracking-wide">B2B Customers</p>
                      <p className="text-2xl font-bold text-surface-900 mt-2">{stats.stats.totalCustomers}</p>
                    </div>
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-lg"><Users className="w-6 h-6" /></div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-surface-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-surface-500 uppercase tracking-wide">Low Stock Items</p>
                      <p className="text-2xl font-bold text-surface-900 mt-2">{stats.stats.lowStockCount}</p>
                    </div>
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><AlertTriangle className="w-6 h-6" /></div>
                  </div>
                </div>

              </div>

              {/* Status Breakdown & Recent Orders Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Orders by Status */}
                <div className="lg:col-span-1 bg-white rounded-xl border border-surface-200 shadow-sm p-6">
                  <h3 className="text-lg font-bold text-surface-900 mb-6">Orders Pipeline</h3>
                  <div className="space-y-4">
                    {stats.charts.ordersByStatus.map(status => (
                      <div key={status._id} className="flex items-center justify-between">
                        <Badge className={`${getOrderStatusColor(status._id)} capitalize px-3 py-1.5`}>{status._id}</Badge>
                        <span className="font-semibold text-surface-900">{status.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders List */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-surface-200 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-surface-900">Recent Transactions</h3>
                    <button onClick={() => setActiveTab('orders')} className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All</button>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-surface-200">
                      <thead className="bg-surface-50 text-xs font-semibold text-surface-500 uppercase tracking-wider text-left">
                        <tr>
                          <th className="px-6 py-3">Order #</th>
                          <th className="px-6 py-3">Customer</th>
                          <th className="px-6 py-3">Amount</th>
                          <th className="px-6 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-200">
                        {stats.recentOrders.map(order => (
                          <tr key={order._id} className="hover:bg-surface-50 transition-colors">
                            <td className="px-6 py-4 text-sm font-medium text-surface-900">#{order.orderNumber}</td>
                            <td className="px-6 py-4 text-sm text-surface-600">{order.user?.name || 'Guest'}</td>
                            <td className="px-6 py-4 text-sm font-bold text-surface-900">{formatCurrency(order.totalAmount)}</td>
                            <td className="px-6 py-4 text-sm">
                              <Badge className={getOrderStatusColor(order.status)}>{order.status}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeTab !== 'overview' && (
            <AdminDataTable tab={activeTab} />
          )}

        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
