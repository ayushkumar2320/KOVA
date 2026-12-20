import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Package,
  PlusSquare,
  Search,
} from 'lucide-react';
import { sellerApi } from '../../services/api';
import { formatPrice } from '../../utils/productAdapter';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'draft', label: 'Draft' },
];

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

export default function SellerProductsPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, page_size: 12 };
      if (statusFilter !== 'all') {
        params.approval_status = statusFilter;
      }
      const { data } = await sellerApi.listProducts(params);
      setProducts(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
      setTotalPages(Math.max(1, Number(data?.total_pages ?? 1)));
    } catch {
      setError('Could not load your products.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="label-eyebrow">Seller Catalog</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Products ({total})
          </h1>
        </div>
        <Link to="/seller/products/new" className="btn-primary">
          <PlusSquare size={15} />
          Add Product
        </Link>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                    : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#777777]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your products..."
            className="input-editorial rounded-full py-2.5 pl-10 pr-4 text-xs"
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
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
              className="h-24 animate-pulse rounded-[18px] border border-[#E5E5E5] bg-white"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <Package size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            No products found
          </h2>
          <p className="mt-1 text-sm text-[#777777]">
            Submit a new garment listing for admin review to get started.
          </p>
          <Link to="/seller/products/new" className="btn-primary mt-6">
            Add Product
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const thumb = product.images?.[0] || '';
              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EAE8E2]">
                      {thumb && (
                        <img
                          src={thumb}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                        {product.category?.name || 'Uncategorized'}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-bold text-[#111111]">
                        {product.name}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#555555]">
                        <span className="font-bold text-[#111111]">
                          {formatPrice(product.effective_price)}
                        </span>
                        <span>·</span>
                        <span>Stock: {product.total_stock ?? 0}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                    <span
                      className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                        APPROVAL_BADGE[product.approval_status] ||
                        APPROVAL_BADGE.draft
                      }`}
                    >
                      {APPROVAL_LABEL[product.approval_status] ||
                        product.approval_status}
                    </span>

                    <span
                      className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                        product.is_active
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-[#E5E5E5] bg-[#F5F4F0] text-[#777777]'
                      }`}
                    >
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>

                    <Link
                      to={`/seller/products/${product.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#111111] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                    >
                      <Edit3 size={12} />
                      Edit
                    </Link>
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
