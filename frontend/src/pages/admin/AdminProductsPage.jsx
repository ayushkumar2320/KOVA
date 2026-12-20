import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Eye, PackageCheck, X } from 'lucide-react';
import { adminApi } from '../../services/api';
import { showToast } from '../../store/uiSlice';
import { formatPrice } from '../../utils/productAdapter';

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function AdminProductsPage() {
  const dispatch = useDispatch();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [sellerInfo, setSellerInfo] = useState(null);
  const [reasonInput, setReasonInput] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // 'approve' | 'reject' | null
  const [reviewing, setReviewing] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await adminApi.listPendingProducts({
        page: 1,
        page_size: 50,
      });
      setProducts(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
    } catch (err) {
      setError(extractErr(err, 'Could not load pending products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const openPreview = async (product) => {
    setSelectedProduct(product);
    setSellerInfo(null);
    setReasonInput('');
    setConfirmAction(null);
    setModalError('');
    if (product.seller_id) {
      try {
        const { data } = await adminApi.getSeller(product.seller_id);
        setSellerInfo(data);
      } catch {
        setSellerInfo(null);
      }
    }
  };

  const handleConfirmReview = async () => {
    if (!selectedProduct || !confirmAction || reviewing) return;
    setModalError('');

    if (confirmAction === 'reject' && !reasonInput.trim()) {
      setModalError('Please provide a rejection reason.');
      return;
    }

    setReviewing(true);
    try {
      const payload = { action: confirmAction };
      if (confirmAction === 'reject') {
        payload.rejection_reason = reasonInput.trim();
      }
      await adminApi.reviewProduct(selectedProduct.id, payload);
      dispatch(
        showToast({
          message:
            confirmAction === 'approve'
              ? `Approved "${selectedProduct.name}"`
              : `Rejected "${selectedProduct.name}"`,
        })
      );
      setSelectedProduct(null);
      setConfirmAction(null);
      await loadPending();
    } catch (err) {
      setModalError(extractErr(err, 'Could not complete product review.'));
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Product Moderation</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Pending Products ({total})
        </h1>
      </div>

      {error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadPending}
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
      ) : products.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <PackageCheck size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold">Moderation queue is clear</h2>
          <p className="mt-1 text-sm text-[#777777]">
            There are no pending seller products awaiting review.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const thumb = product.images?.[0] || '';
            return (
              <div
                key={product.id}
                className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-5 sm:flex-row sm:items-center"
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
                      {product.category?.name || 'Uncategorized'} ·{' '}
                      {product.seller_id ? `Seller ${product.seller_id.slice(0, 8)}...` : 'KOVA House'}
                    </p>
                    <h3 className="mt-0.5 truncate text-base font-bold text-[#111111]">
                      {product.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#555555]">
                      Price: <strong>{formatPrice(product.price)}</strong>
                      {product.discount_price != null && (
                        <> · Discount: <strong>{formatPrice(product.discount_price)}</strong></>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-800">
                    {product.approval_status}
                  </span>
                  <button
                    type="button"
                    onClick={() => openPreview(product)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#111111] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                  >
                    <Eye size={13} />
                    Inspect
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product Preview & Moderation Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => !reviewing && setSelectedProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[22px] border border-[#E5E5E5] bg-white p-6 shadow-hover sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
              <div>
                <p className="label-eyebrow">Product Moderation</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">
                  {selectedProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !reviewing && setSelectedProduct(null)}
                aria-label="Close modal"
                className="rounded-full p-2 text-[#777777] hover:bg-black/5 hover:text-[#111111]"
              >
                <X size={18} />
              </button>
            </div>

            {(selectedProduct.images || []).length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-3">
                {selectedProduct.images.map((img, i) => (
                  <div
                    key={`${img}-${i}`}
                    className="aspect-[4/5] overflow-hidden rounded-xl border border-[#E5E5E5] bg-[#EAE8E2]"
                  >
                    <img
                      src={img}
                      alt={`${selectedProduct.name} ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 space-y-2 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 text-xs">
              <p>
                <strong className="uppercase tracking-[0.1em] text-[#777777]">
                  Seller:{' '}
                </strong>
                {sellerInfo
                  ? `${sellerInfo.store_name} (${sellerInfo.business_email})`
                  : selectedProduct.seller_id || 'KOVA House'}
              </p>
              <p>
                <strong className="uppercase tracking-[0.1em] text-[#777777]">
                  Price:{' '}
                </strong>
                {formatPrice(selectedProduct.price)}
                {selectedProduct.discount_price != null &&
                  ` (Discount: ${formatPrice(selectedProduct.discount_price)})`}
              </p>
              <p>
                <strong className="uppercase tracking-[0.1em] text-[#777777]">
                  Description:{' '}
                </strong>
                {selectedProduct.description || '—'}
              </p>
            </div>

            {modalError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {modalError}
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Rejection Reason (required if rejecting)
                </label>
                <input
                  type="text"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="e.g. Low-resolution photos or missing fabric details"
                  className="input-editorial py-2.5 text-xs"
                />
              </div>

              {!confirmAction ? (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setConfirmAction('approve');
                    }}
                    className="btn-primary px-6 py-2.5 text-[11px]"
                  >
                    Approve & Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setConfirmAction('reject');
                    }}
                    className="rounded-full border border-red-300 bg-red-50 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-red-700 hover:bg-red-100"
                  >
                    Reject Listing
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#111111] bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold text-[#111111]">
                    {confirmAction === 'approve'
                      ? `Confirm approving and publishing "${selectedProduct.name}" to the storefront?`
                      : `Confirm rejecting "${selectedProduct.name}"?`}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={handleConfirmReview}
                      className="btn-primary px-5 py-2 text-[11px]"
                    >
                      {reviewing ? 'Submitting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={() => setConfirmAction(null)}
                      className="btn-secondary px-5 py-2 text-[11px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
