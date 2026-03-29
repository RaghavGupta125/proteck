import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatCurrency, formatDate, getOrderStatusColor } from '../../utils/helpers';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Package, Truck, Check, Clock, Search, ExternalLink } from 'lucide-react';

const StaffDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dispatch Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [dispatchForm, setDispatchForm] = useState({
    courierName: '',
    trackingNumber: '',
    trackingLink: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/staff/orders');
      setOrders(data?.data?.orders || data?.data?.docs || data?.data || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDispatchModal = (order) => {
    setSelectedOrder(order);
    setDispatchForm({
      courierName: order.dispatchDetails?.courierName || '',
      trackingNumber: order.dispatchDetails?.trackingNumber || '',
      trackingLink: order.dispatchDetails?.trackingLink || ''
    });
    setIsModalOpen(true);
  };

  const handleDispatchUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.put(`/staff/orders/${selectedOrder._id}/dispatch`, dispatchForm);
      setIsModalOpen(false);
      fetchOrders(); // Refresh list
    } catch (error) {
      console.error('Failed to update dispatch status:', error);
      alert('Failed to update dispatch status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredOrders = orders.filter(o => 
    (o.orderNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900">
            Dispatch Center
          </h1>
          <p className="mt-2 text-sm text-surface-500">
            Manage approved orders and update courier tracking information.
          </p>
        </div>

        <div className="relative max-w-xs w-full">
          <Input 
            placeholder="Search Order # or Customer" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
          <Search className="absolute right-3 top-2.5 h-5 w-5 text-surface-400" />
        </div>
      </div>

      <div className="rounded-xl border border-surface-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-surface-200">
            <thead className="bg-surface-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">Order</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">Dispatch Info</th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-surface-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200 bg-white">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-surface-500">
                    No approved orders awaiting dispatch.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-surface-50">
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="text-sm font-medium text-surface-900">#{order.orderNumber}</div>
                      <div className="text-sm text-surface-500">{formatDate(order.createdAt)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-surface-900">{order.user?.name}</div>
                      <div className="text-sm text-surface-500">{order.shippingAddress?.city}, {order.shippingAddress?.state}</div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Badge className={getOrderStatusColor(order.status)}>{order.status}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      {order.dispatchDetails?.courierName ? (
                        <div className="text-sm">
                          <div className="font-medium text-surface-900">{order.dispatchDetails.courierName}</div>
                          <div className="text-surface-500">{order.dispatchDetails.trackingNumber}</div>
                        </div>
                      ) : (
                        <span className="text-sm text-surface-400 italic">Not updated</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <Button variant="outline" size="sm" onClick={() => openDispatchModal(order)}>
                        Update Dispatch
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Dispatch Order #${selectedOrder?.orderNumber}`}>
        <form onSubmit={handleDispatchUpdate} className="space-y-4">
          <div className="rounded-lg bg-amber-50 p-4 border border-amber-200 mb-4">
            <h4 className="text-sm font-semibold text-amber-800">Shipping To:</h4>
            <p className="text-sm text-amber-900 mt-1">
              {selectedOrder?.shippingAddress?.name}<br/>
              {selectedOrder?.shippingAddress?.line1}, {selectedOrder?.shippingAddress?.city}<br/>
              {selectedOrder?.shippingAddress?.state} - {selectedOrder?.shippingAddress?.pincode}
            </p>
          </div>

          <Input
            label="Courier Name *"
            required
            value={dispatchForm.courierName}
            onChange={(e) => setDispatchForm(prev => ({ ...prev, courierName: e.target.value }))}
            placeholder="e.g. BlueDart, VRL Logistics"
          />
          <Input
            label="Tracking Number *"
            required
            value={dispatchForm.trackingNumber}
            onChange={(e) => setDispatchForm(prev => ({ ...prev, trackingNumber: e.target.value }))}
            placeholder="Waybill or LR Number"
          />
          <Input
            label="Tracking Link (Optional)"
            type="url"
            value={dispatchForm.trackingLink}
            onChange={(e) => setDispatchForm(prev => ({ ...prev, trackingLink: e.target.value }))}
            placeholder="https://tracker.com/status"
          />

          <div className="pt-4 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)} type="button">
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Save & Mark Dispatched
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

export default StaffDashboard;
