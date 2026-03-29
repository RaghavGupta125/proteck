import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Loader2 } from 'lucide-react';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const AdminDataTable = ({ tab }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTab = async (endpoint) => {
    try {
      const res = await api.get(`/admin/${endpoint}`);
      let results = res.data?.data?.docs || res.data?.data || [];
      if (!Array.isArray(results) && Object.keys(results).length > 0) results = [results];
      
      // Flatten nested user details so dynamic columns pick them up
      if (endpoint === 'orders' && results.length > 0) {
        results = results.map(o => ({
          orderNumber: o.orderNumber,
          customerName: o.user?.name || '-',
          contactNumber: o.user?.phone || '-',
          ...o
        }));
      }

      setData(results);
    } catch (err) {
      console.error(`Failed to fetch:`, err);
    }
  };

  const handleUpdateStock = async (productId, currentStock) => {
    const newStock = window.prompt('Enter new physical stock count:', currentStock);
    if (newStock === null || newStock.trim() === '') return;
    
    const parsedStock = parseInt(newStock, 10);
    if (isNaN(parsedStock) || parsedStock < 0) {
      alert('Please enter a valid positive number for stock.');
      return;
    }

    try {
      setLoading(true);
      await api.put(`/admin/inventory/${productId}`, { stock: parsedStock });
      await fetchTab('inventory');
    } catch(err) {
      alert('Failed to update stock: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTax = async (productId, currentTax) => {
    const newTax = window.prompt('Enter new Tax Rate % (e.g. 18):', currentTax);
    if (newTax === null || newTax.trim() === '') return;
    
    const parsedTax = parseFloat(newTax);
    if (isNaN(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      alert('Please enter a valid percentage between 0 and 100.');
      return;
    }

    try {
      setLoading(true);
      await api.put(`/admin/products/${productId}`, { taxRate: parsedTax });
      await fetchTab('inventory');
    } catch(err) {
      alert('Failed to update tax: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveOrder = async (orderId) => {
    try {
      setLoading(true);
      await api.put(`/admin/orders/${orderId}/approve`);
      await fetchTab('orders');
    } catch(err) {
      alert('Failed to approve order: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let endpoint = tab;
    if (tab === 'products') endpoint = 'inventory';
    if (tab === 'settings') endpoint = 'config';

    const fetchData = async () => {
      setLoading(true);
      await fetchTab(endpoint);
      setLoading(false);
    };
    fetchData();
  }, [tab]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center bg-white rounded-xl border border-surface-200">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center bg-white rounded-xl border border-surface-200 text-surface-500">
        No records found for {tab}.
      </div>
    );
  }

  // Extract columns dynamically from the first object
  const rawKeys = Object.keys(data[0] || {}).filter(k => 
    !k.startsWith('_') && k !== 'password' && typeof data[0][k] !== 'object' && !Array.isArray(data[0][k])
  );

  return (
    <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-surface-200">
          <thead className="bg-surface-50">
            <tr>
              {rawKeys.map(key => (
                <th key={key} className="px-6 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-200">
            {data.map((row, i) => (
              <tr key={i} className="hover:bg-surface-50 transition-colors">
                {rawKeys.map(key => {
                  let val = row[key];
                  
                  // Format value
                  if (typeof val === 'boolean') {
                    return <td key={key} className="px-6 py-4 whitespace-nowrap text-sm"><Badge variant={val ? 'success' : 'default'}>{val ? 'Yes' : 'No'}</Badge></td>;
                  }
                  
                  if (key.toLowerCase().includes('status')) {
                    const isPendingOrder = tab === 'orders' && val === 'pending';
                    return (
                      <td key={key} className="px-6 py-4 whitespace-nowrap text-sm flex gap-3 items-center">
                        <Badge className={`
                          ${val === 'pending' ? 'bg-amber-100 text-amber-800 border-amber-200' : ''}
                          ${val === 'approved' ? 'bg-blue-100 text-blue-800 border-blue-200' : ''}
                          ${val === 'delivered' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : ''}
                        `}>{val}</Badge>
                        {isPendingOrder && (
                          <Button size="sm" onClick={() => handleApproveOrder(row._id)}>Approve</Button>
                        )}
                      </td>
                    );
                  }

                  // Inline Stock Updater
                  if (tab === 'products' && key === 'stock') {
                    return (
                      <td key={key} className="px-6 py-4 whitespace-nowrap text-sm flex gap-3 items-center">
                        <span className="font-semibold">{val}</span>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateStock(row._id, val)}>
                          Update
                        </Button>
                      </td>
                    );
                  }

                  // Inline Tax Updater
                  if (tab === 'products' && key === 'taxRate') {
                    return (
                      <td key={key} className="px-6 py-4 whitespace-nowrap text-sm flex gap-3 items-center">
                        <span className="font-semibold">{val}%</span>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateTax(row._id, val)}>
                          Update
                        </Button>
                      </td>
                    );
                  }

                  if (typeof val === 'string' && (key.toLowerCase().includes('date') || key.toLowerCase().includes('at'))) {
                    val = formatDate(val);
                  }
                  
                  if (typeof val === 'number' && (key.toLowerCase().includes('price') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('revenue'))) {
                    val = formatCurrency(val);
                  }

                  return (
                    <td key={key} className="px-6 py-4 whitespace-nowrap text-sm text-surface-700">
                      {val != null ? String(val) : '-'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
