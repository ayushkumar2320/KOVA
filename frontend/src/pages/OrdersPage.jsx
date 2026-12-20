import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { CheckCircle2, Package, XCircle } from 'lucide-react';
import { orderApi, productApi } from '../services/api';
import { showToast } from '../store/uiSlice';
import { adaptProduct, formatPrice } from '../utils/productAdapter';

const STATUS_STYLE = {
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  shipped: 'bg-blue-50 text-blue-700 border-blue-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function formatOrderDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function extractApiError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  return fallback;
}

export default function OrdersPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const newOrderId = location.state?.newOrderId;

  const [orders, setOrders] = useState([]);
  const [productMap, setProductMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const hydrateProducts = useCallback(async (orderList) => {
    const productIds = Array.from(
      new Set(
        orderList.flatMap((o) =>
          (o.items || []).map((i) => Number(i.product_id)).filter(Boolean)
        )
      )
    );
    if (productIds.length === 0) return;

    const entries = await Promise.all(
      productIds.map(async (pid) => {
        try {
          const { data } = await productApi.getById(pid);
          return [pid, adaptProduct(data)];
        } catch {
          return [pid, null];
        }
      })
    );
    setProductMap((prev) => {
      const next = { ...prev };
      entries.forEach(([pid, prod]) => {
        if (prod) next[pid] = prod;
      });
      return next;
    });
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await orderApi.listMine({ page: 1, page_size: 20 });
      const list = Array.isArray(data?.items) ? data.items : [];
      setOrders(list);
      hydrateProducts(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load your orders.'));
    } finally {
      setLoading(false);
    }
  }, [hydrateProducts]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirmCancel = async (orderId) => {
    setCancelError('');
    setCancellingId(orderId);
    try {
      await orderApi.cancel(orderId);
      const { data: refreshed } = await orderApi.getById(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? refreshed : o))
      );
      setConfirmCancelId(null);
      dispatch(
        showToast({
          message: `Order #${orderId} cancelled — stock restored`,
        })
      );
    } catch (err) {
      const msg = extractApiError(err, 'Could not cancel this order.');
      setCancelError(msg);
      dispatch(showToast({ message: msg }));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial max-w-5xl">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Order History</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            My Orders
          </h1>
        </div>

        {newOrderId && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>
              Thank you — order <strong>#{newOrderId}</strong> has been confirmed
              and is being prepared at our studio.
            </span>
          </div>
        )}

        {cancelError && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            <XCircle size={18} className="shrink-0" />
            <span>{cancelError}</span>
          </div>
        )}

        {error ? (
          <div className="mt-12 rounded-[20px] border border-red-200 bg-red-50 py-14 text-center">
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
          <div className="mt-8 space-y-6">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-[20px] border border-[#E5E5E5] bg-white"
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center rounded-[20px] border border-[#E5E5E5] bg-white py-20 text-center">
            <Package size={28} className="text-[#777777]" />
            <h2 className="mt-4 text-xl font-bold">No orders yet</h2>
            <p className="mt-1 text-sm text-[#777777]">
              When you place an order, it will appear here with live status.
            </p>
            <Link to="/shop" className="btn-primary mt-6">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {orders.map((order) => {
              const statusKey = String(order.status || '').toLowerCase();
              const canCancel =
                statusKey === 'pending' || statusKey === 'confirmed';
              const isConfirming = confirmCancelId === order.id;
              const isCancelling = cancellingId === order.id;

              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-[20px] border border-[#E5E5E5] bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] bg-[#FAF9F6] px-6 py-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Order
                        </span>
                        <span className="font-bold text-[#111111]">
                          #{order.id}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Date
                        </span>
                        <span className="font-semibold text-[#111111]">
                          {formatOrderDate(order.created_at)}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase tracking-[0.12em] text-[#777777]">
                          Total
                        </span>
                        <span className="font-bold text-[#111111]">
                          {formatPrice(order.total_amount)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${
                          STATUS_STYLE[statusKey] ||
                          'border-[#E5E5E5] bg-white text-[#111111]'
                        }`}
                      >
                        {order.status}
                      </span>

                      {canCancel && !isConfirming && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelError('');
                            setConfirmCancelId(order.id);
                          }}
                          className="rounded-full border border-[#E5E5E5] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          Cancel Order
                        </button>
                      )}

                      {canCancel && isConfirming && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleConfirmCancel(order.id)}
                            className="rounded-full border border-red-600 bg-red-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#777777] hover:text-[#111111]"
                          >
                            Keep
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-[#E5E5E5] px-6">
                    {(order.items || []).map((item, idx) => {
                      const product = productMap[Number(item.product_id)];
                      const variant = product?.variants?.find(
                        (v) => v.id === Number(item.variant_id)
                      );
                      const unitPrice = Number(item.price ?? 0);

                      return (
                        <div
                          key={`${order.id}-${item.id || idx}`}
                          className="flex items-center gap-4 py-4"
                        >
                          {product?.slug ? (
                            <Link
                              to={`/product/${product.slug}`}
                              className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EAE8E2]"
                            >
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            </Link>
                          ) : (
                            <div className="h-20 w-16 shrink-0 rounded-lg bg-[#EAE8E2]" />
                          )}
                          <div className="min-w-0 flex-1">
                            {product?.slug ? (
                              <Link
                                to={`/product/${product.slug}`}
                                className="text-sm font-bold text-[#111111] hover:opacity-70"
                              >
                                {product.name}
                              </Link>
                            ) : (
                              <p className="text-sm font-bold text-[#111111]">
                                Product #{item.product_id}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-[#777777]">
                              {variant
                                ? `${variant.color} · Size ${variant.size} · `
                                : ''}
                              Qty {item.quantity} · {formatPrice(unitPrice)} each
                            </p>
                          </div>
                          <p className="text-sm font-bold text-[#111111]">
                            {formatPrice(unitPrice * Number(item.quantity || 1))}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] bg-[#FAF9F6] px-6 py-3 text-xs text-[#777777]">
                    <span>
                      Ship to: {order.shipping_address?.full_name}
                      {order.shipping_address?.city
                        ? `, ${order.shipping_address.city}`
                        : ''}
                    </span>
                    <span className="uppercase tracking-[0.1em]">
                      Payment: {order.payment_status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
