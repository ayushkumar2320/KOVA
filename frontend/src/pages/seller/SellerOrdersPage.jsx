import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { sellerApi } from '../../services/api';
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

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await sellerApi.listOrders({ page, page_size: 10 });
      setOrders(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
      setTotalPages(Math.max(1, Number(data?.total_pages ?? 1)));
    } catch {
      setError('Could not load seller orders.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Fulfillment</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Seller Orders ({total})
        </h1>
        <p className="mt-1 text-sm text-[#777777]">
          Showing only line items belonging to your store.
        </p>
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
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-[20px] border border-[#E5E5E5] bg-white"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <ShoppingBag size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            No orders yet
          </h2>
          <p className="mt-1 text-sm text-[#777777]">
            When customers purchase your approved pieces, fulfillment details
            will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {orders.map((order) => {
              const statusKey = String(order.order_status || '').toLowerCase();
              const destination = [
                order.shipping_city,
                order.shipping_state,
                order.shipping_country,
              ]
                .filter(Boolean)
                .join(', ');

              return (
                <div
                  key={order.order_id}
                  className="overflow-hidden rounded-[20px] border border-[#E5E5E5] bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] bg-[#FAF9F6] px-6 py-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Order
                        </span>
                        <span className="font-bold text-[#111111]">
                          #{order.order_id}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Date
                        </span>
                        <span className="font-semibold text-[#111111]">
                          {formatDate(order.created_at)}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Your Subtotal
                        </span>
                        <span className="font-bold text-[#111111]">
                          {formatPrice(order.seller_subtotal)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${
                        STATUS_STYLE[statusKey] ||
                        'border-[#E5E5E5] bg-white text-[#111111]'
                      }`}
                    >
                      {order.order_status}
                    </span>
                  </div>

                  <div className="divide-y divide-[#E5E5E5] px-6">
                    {(order.items || []).map((item) => (
                      <div
                        key={item.item_id}
                        className="flex flex-wrap items-center justify-between gap-3 py-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#111111]">
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-[#777777]">
                            {item.color || '—'} · Size {item.size || '—'} · Qty{' '}
                            {item.quantity} · {formatPrice(item.unit_price)} each
                          </p>
                        </div>
                        <p className="text-sm font-bold text-[#111111]">
                          {formatPrice(item.line_total)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#E5E5E5] bg-[#FAF9F6] px-6 py-3 text-xs text-[#777777]">
                    Destination: {destination || '—'}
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
    </div>
  );
}
