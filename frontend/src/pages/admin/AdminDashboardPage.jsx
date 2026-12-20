import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatPrice } from '../../utils/productAdapter';

const SELLER_BADGE = {
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  rejected: 'border-red-200 bg-red-50 text-red-700',
  suspended: 'border-red-200 bg-red-50 text-red-700',
};

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [sellersTotal, setSellersTotal] = useState(0);
  const [pendingProducts, setPendingProducts] = useState([]);
  const [pendingProductsTotal, setPendingProductsTotal] = useState(0);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, selRes, prodRes, ordRes] = await Promise.all([
        adminApi.summary(),
        adminApi.listSellers({ page: 1, page_size: 100 }),
        adminApi.listPendingProducts({ page: 1, page_size: 5 }),
        adminApi.listOrders({ page: 1, page_size: 5 }),
      ]);
      setSummary(sumRes.data);
      setSellers(Array.isArray(selRes.data?.items) ? selRes.data.items : []);
      setSellersTotal(Number(selRes.data?.total ?? 0));
      setPendingProducts(
        Array.isArray(prodRes.data?.items) ? prodRes.data.items : []
      );
      setPendingProductsTotal(Number(prodRes.data?.total ?? 0));
      setRecentOrders(
        Array.isArray(ordRes.data?.items) ? ordRes.data.items : []
      );
    } catch {
      setError('Could not load admin dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const pendingSellers = sellers.filter((s) => s.status === 'pending').length;
  const approvedSellers = sellers.filter((s) => s.status === 'approved').length;
  const suspendedSellers = sellers.filter((s) => s.status === 'suspended').length;

  const cards = [
    { label: 'Total Products', value: summary?.total_products ?? 0, icon: Package },
    { label: 'Active Products', value: summary?.active_products ?? 0, icon: CheckCircle2 },
    { label: 'Pending Product Approvals', value: pendingProductsTotal, icon: Clock },
    { label: 'Total Sellers', value: sellersTotal, icon: Store },
    { label: 'Pending Applications', value: pendingSellers, icon: Clock },
    { label: 'Approved Sellers', value: approvedSellers, icon: CheckCircle2 },
    { label: 'Suspended Sellers', value: suspendedSellers, icon: Store },
    { label: 'Total Orders', value: summary?.total_orders ?? 0, icon: ShoppingBag },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="label-eyebrow">Admin Overview</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Marketplace Control
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Monitor seller onboarding, product approvals, and marketplace orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/sellers" className="btn-secondary px-5 py-2.5">
            Review Sellers
          </Link>
          <Link to="/admin/products" className="btn-primary px-5 py-2.5">
            Moderate Products
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-bold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-[18px] border border-[#E5E5E5] bg-white p-5 sm:p-6"
          >
            <Icon size={17} className="text-[#111111]" />
            <p className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
              {loading ? '—' : value}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue / Users Bar from /admin/summary */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[18px] border border-[#E5E5E5] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Marketplace Revenue
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#111111]">
              {formatPrice(summary.total_revenue)}
            </p>
          </div>
          <div className="rounded-[18px] border border-[#E5E5E5] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Pending Orders
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#111111]">
              {summary.pending_orders}
            </p>
          </div>
          <div className="rounded-[18px] border border-[#E5E5E5] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Registered Accounts
            </p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-extrabold text-[#111111]">
              <Users size={18} />
              {summary.total_users}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Recent Seller Applications */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
            <h2 className="text-base font-extrabold tracking-[-0.02em]">
              Recent Seller Applications
            </h2>
            <Link
              to="/admin/sellers"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
            >
              Manage
              <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
              <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
            </div>
          ) : sellers.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#777777]">
              No seller applications yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E5E5]">
              {sellers.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111111]">
                      {s.store_name}
                    </p>
                    <p className="truncate text-xs text-[#777777]">
                      {s.business_email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                      SELLER_BADGE[s.status] || SELLER_BADGE.pending
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pending Product Moderation */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
            <h2 className="text-base font-extrabold tracking-[-0.02em]">
              Pending Product Moderation
            </h2>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
            >
              Review Queue
              <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
              <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
            </div>
          ) : pendingProducts.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#777777]">
              All seller submissions have been reviewed.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E5E5]">
              {pendingProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111111]">
                      {p.name}
                    </p>
                    <p className="text-xs text-[#777777]">
                      {formatPrice(p.effective_price)} · {p.category?.name || 'Uncategorized'}
                    </p>
                  </div>
                  <Link
                    to="/admin/products"
                    className="shrink-0 rounded-full border border-[#111111] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Orders */}
      <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
          <h2 className="text-base font-extrabold tracking-[-0.02em]">
            Recent Marketplace Orders
          </h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
          >
            All Orders
            <ArrowRight size={13} />
          </Link>
        </div>
        {loading ? (
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#EAE8E2]" />
        ) : recentOrders.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#777777]">
            No orders placed yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E5E5E5]">
            {recentOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <span className="font-bold text-[#111111]">Order #{o.id}</span>
                  <span className="ml-3 text-xs text-[#777777]">
                    {o.shipping_address?.full_name || 'Customer'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#777777]">
                    {o.status}
                  </span>
                  <span className="font-bold text-[#111111]">
                    {formatPrice(o.total_amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
