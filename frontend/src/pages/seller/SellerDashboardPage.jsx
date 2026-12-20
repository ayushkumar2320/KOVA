import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  PlusSquare,
  ShoppingBag,
} from 'lucide-react';
import { sellerApi } from '../../services/api';
import { selectSellerProfile } from '../../store/sellerSlice';
import { formatPrice } from '../../utils/productAdapter';

const APPROVAL_BADGE = {
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending_review: 'border-amber-200 bg-amber-50 text-amber-800',
  rejected: 'border-red-200 bg-red-50 text-red-700',
  draft: 'border-[#E5E5E5] bg-[#F5F4F0] text-[#555555]',
};

const APPROVAL_LABEL = {
  approved: 'Approved',
  pending_review: 'Pending Review',
  rejected: 'Rejected',
  draft: 'Draft',
};

export default function SellerDashboardPage() {
  const seller = useSelector(selectSellerProfile);
  const [products, setProducts] = useState([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [orders, setOrders] = useState([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([
      sellerApi.listProducts({ page: 1, page_size: 100 }),
      sellerApi.listOrders({ page: 1, page_size: 5 }),
    ])
      .then(([prodRes, ordRes]) => {
        if (cancelled) return;
        setProducts(Array.isArray(prodRes.data?.items) ? prodRes.data.items : []);
        setProductsTotal(Number(prodRes.data?.total ?? 0));
        setOrders(Array.isArray(ordRes.data?.items) ? ordRes.data.items : []);
        setOrdersTotal(Number(ordRes.data?.total ?? 0));
      })
      .catch(() => {
        if (!cancelled) {
          setError('Could not load dashboard metrics.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeCount = products.filter((p) => p.is_active).length;
  const pendingCount = products.filter(
    (p) => p.approval_status === 'pending_review'
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="label-eyebrow">Seller Overview</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Welcome back, {seller?.store_name || 'Partner'}.
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Manage your catalog, variant stock, and fulfillment queue.
          </p>
        </div>
        <Link to="/seller/products/new" className="btn-primary">
          <PlusSquare size={15} />
          Add Product
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Products',
            value: loading ? '—' : productsTotal,
            icon: Package,
          },
          {
            label: 'Active Products',
            value: loading ? '—' : activeCount,
            icon: CheckCircle2,
          },
          {
            label: 'Pending Approvals',
            value: loading ? '—' : pendingCount,
            icon: Clock,
          },
          {
            label: 'Total Orders',
            value: loading ? '—' : ordersTotal,
            icon: ShoppingBag,
          },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-[18px] border border-[#E5E5E5] bg-white p-6"
          >
            <Icon size={18} className="text-[#111111]" />
            <p className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
              {value}
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
            <h2 className="text-base font-extrabold tracking-[-0.02em]">
              Recent Orders
            </h2>
            <Link
              to="/seller/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
            >
              View All
              <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-14 animate-pulse rounded-xl bg-[#EAE8E2]" />
              <div className="h-14 animate-pulse rounded-xl bg-[#EAE8E2]" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#777777]">
                No seller orders yet.
              </p>
              <p className="mt-1 text-xs text-[#777777]">
                Orders containing your approved products will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E5E5]">
              {orders.map((order) => (
                <div
                  key={order.order_id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#111111]">
                      Order #{order.order_id}
                    </p>
                    <p className="text-xs text-[#777777]">
                      {order.items?.length || 0} item(s) ·{' '}
                      {order.shipping_city || '—'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#111111]">
                      {formatPrice(order.seller_subtotal)}
                    </p>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#777777]">
                      {order.order_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Product Overview */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
            <h2 className="text-base font-extrabold tracking-[-0.02em]">
              Catalog Overview
            </h2>
            <Link
              to="/seller/products"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
            >
              Manage
              <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-14 animate-pulse rounded-xl bg-[#EAE8E2]" />
              <div className="h-14 animate-pulse rounded-xl bg-[#EAE8E2]" />
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#777777]">
                No products submitted yet.
              </p>
              <Link to="/seller/products/new" className="btn-secondary mt-4">
                Create First Product
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E5E5]">
              {products.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  to={`/seller/products/${p.id}/edit`}
                  className="flex items-center justify-between gap-3 py-3.5 transition-opacity hover:opacity-75"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111111]">
                      {p.name}
                    </p>
                    <p className="text-xs text-[#777777]">
                      {formatPrice(p.effective_price)} · Stock {p.total_stock ?? 0}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                      APPROVAL_BADGE[p.approval_status] || APPROVAL_BADGE.draft
                    }`}
                  >
                    {APPROVAL_LABEL[p.approval_status] || p.approval_status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
