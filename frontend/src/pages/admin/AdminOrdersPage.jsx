import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, ShoppingBag, X } from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatPrice } from '../../utils/productAdapter';

const STATUS_STYLE = {
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  shipped: 'bg-blue-50 text-blue-700 border-blue-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, page_size: 15 };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const { data } = await adminApi.listOrders(params);
      setOrders(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
      setTotalPages(Math.max(1, Number(data?.total_pages ?? 1)));
    } catch {
      setError('Could not load marketplace orders.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Marketplace Orders</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Orders ({total})
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                  : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
              }`}
            >
              {st}
            </button>
          )
        )}
      </div>

      {error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadOrders}
            className="btn-secondary mt-4"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-[18px] border border-[#E5E5E5] bg-white"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <ShoppingBag size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold">No orders found</h2>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => {
              const key = String(order.status || '').toLowerCase();
              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-bold text-[#111111]">
                        Order #{order.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${
                          STATUS_STYLE[key] ||
                          'border-[#E5E5E5] bg-[#F5F4F0] text-[#111111]'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#777777]">
                        Payment: {order.payment_status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#555555]">
                      {order.shipping_address?.full_name || 'Customer'} ·{' '}
                      {formatDate(order.created_at)} ·{' '}
                      {(order.items || []).length} line item(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-base font-extrabold text-[#111111]">
                      {formatPrice(order.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#111111] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#111111] hover:text-white"
                    >
                      <Eye size={13} />
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <span className="px-3 text-xs font-semibold text-[#777777]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[22px] border border-[#E5E5E5] bg-white p-6 shadow-hover sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
              <div>
                <p className="label-eyebrow">Order Detail</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">
                  Order #{selectedOrder.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close modal"
                className="rounded-full p-2 text-[#777777] hover:bg-black/5 hover:text-[#111111]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 text-xs">
              <p>
                <strong>Customer:</strong>{' '}
                {selectedOrder.shipping_address?.full_name || selectedOrder.user_id}
              </p>
              <p>
                <strong>Shipping:</strong>{' '}
                {[
                  selectedOrder.shipping_address?.address_line1,
                  selectedOrder.shipping_address?.city,
                  selectedOrder.shipping_address?.state,
                  selectedOrder.shipping_address?.postal_code,
                  selectedOrder.shipping_address?.country,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p>
                <strong>Status:</strong> {selectedOrder.status} ·{' '}
                <strong>Payment:</strong> {selectedOrder.payment_status}
              </p>
            </div>

            <div className="mt-5 divide-y divide-[#E5E5E5] rounded-2xl border border-[#E5E5E5] px-4">
              {(selectedOrder.items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#111111]">
                      Product #{item.product_id} (Variant #{item.variant_id || '—'})
                    </p>
                    <p className="text-[#777777]">
                      Qty {item.quantity} · Unit {formatPrice(item.price)}
                      {item.seller_id ? ` · Seller ${item.seller_id.slice(0, 8)}...` : ' · KOVA House'}
                    </p>
                  </div>
                  <span className="font-bold text-[#111111]">
                    {formatPrice(Number(item.price) * Number(item.quantity))}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between border-t border-[#E5E5E5] pt-4 text-sm font-extrabold">
              <span>Order Total</span>
              <span>{formatPrice(selectedOrder.total_amount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
