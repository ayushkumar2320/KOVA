import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Eye, Store, X } from 'lucide-react';
import { adminApi } from '../../services/api';
import { showToast } from '../../store/uiSlice';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'suspended', label: 'Suspended' },
];

const BADGE_STYLE = {
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  rejected: 'border-red-200 bg-red-50 text-red-700',
  suspended: 'border-red-200 bg-red-50 text-red-700',
};

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function AdminSellersPage() {
  const dispatch = useDispatch();
  const [sellers, setSellers] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSeller, setSelectedSeller] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [commissionInput, setCommissionInput] = useState('15.00');
  const [reasonInput, setReasonInput] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // 'approve' | 'reject' | 'suspend' | null
  const [reviewing, setReviewing] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadSellers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: 1, page_size: 50 };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const { data } = await adminApi.listSellers(params);
      setSellers(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
    } catch (err) {
      setError(extractErr(err, 'Could not load sellers.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadSellers();
  }, [loadSellers]);

  const openSellerDetail = async (sellerId) => {
    setDetailLoading(true);
    setModalError('');
    setConfirmAction(null);
    setReasonInput('');
    try {
      const { data } = await adminApi.getSeller(sellerId);
      setSelectedSeller(data);
      setCommissionInput(String(data.commission_rate ?? '15.00'));
    } catch (err) {
      dispatch(showToast({ message: extractErr(err, 'Could not load seller') }));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmReview = async () => {
    if (!selectedSeller || !confirmAction || reviewing) return;
    setModalError('');

    if (confirmAction === 'reject' && !reasonInput.trim()) {
      setModalError('A rejection reason is required.');
      return;
    }

    const payload = { action: confirmAction };
    if (confirmAction === 'approve') {
      const rate = Number(commissionInput);
      if (Number.isNaN(rate) || rate < 0 || rate > 100) {
        setModalError('Commission rate must be between 0 and 100.');
        return;
      }
      payload.commission_rate = rate.toFixed(2);
    } else if (reasonInput.trim()) {
      payload.rejection_reason = reasonInput.trim();
    }

    setReviewing(true);
    try {
      const { data } = await adminApi.reviewSeller(selectedSeller.id, payload);
      setSelectedSeller(data);
      setConfirmAction(null);
      setReasonInput('');
      dispatch(
        showToast({
          message: `Seller ${data.store_name} is now ${data.status}`,
        })
      );
      await loadSellers();
    } catch (err) {
      setModalError(extractErr(err, 'Could not complete seller review.'));
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Seller Moderation</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Sellers ({total})
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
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

      {error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadSellers}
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
      ) : sellers.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <Store size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold">No sellers found</h2>
          <p className="mt-1 text-sm text-[#777777]">
            No seller applications match the selected filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sellers.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-bold text-[#111111]">
                    {s.store_name}
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${
                      BADGE_STYLE[s.status] || BADGE_STYLE.pending
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#555555]">
                  {s.business_email}
                  {s.phone ? ` · ${s.phone}` : ''} · Commission:{' '}
                  {Number(s.commission_rate ?? 15).toFixed(2)}%
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#777777]">
                  ID: {s.id} · Applied:{' '}
                  {s.created_at
                    ? new Date(s.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '—'}
                </p>
              </div>

              <button
                type="button"
                disabled={detailLoading}
                onClick={() => openSellerDetail(s.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#111111] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                <Eye size={13} />
                Review
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Seller Detail & Review Modal */}
      {selectedSeller && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => !reviewing && setSelectedSeller(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[22px] border border-[#E5E5E5] bg-white p-6 shadow-hover sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
              <div>
                <p className="label-eyebrow">Seller Detail</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">
                  {selectedSeller.store_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !reviewing && setSelectedSeller(null)}
                aria-label="Close modal"
                className="rounded-full p-2 text-[#777777] hover:bg-black/5 hover:text-[#111111]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="uppercase tracking-[0.12em] text-[#777777]">
                  Status
                </span>
                <p className="mt-0.5 font-bold uppercase text-[#111111]">
                  {selectedSeller.status}
                </p>
              </div>
              <div>
                <span className="uppercase tracking-[0.12em] text-[#777777]">
                  Store Slug
                </span>
                <p className="mt-0.5 font-semibold text-[#111111]">
                  {selectedSeller.store_slug}
                </p>
              </div>
              <div>
                <span className="uppercase tracking-[0.12em] text-[#777777]">
                  Business Email
                </span>
                <p className="mt-0.5 font-medium text-[#111111]">
                  {selectedSeller.business_email}
                </p>
              </div>
              <div>
                <span className="uppercase tracking-[0.12em] text-[#777777]">
                  Phone
                </span>
                <p className="mt-0.5 font-medium text-[#111111]">
                  {selectedSeller.phone || '—'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="uppercase tracking-[0.12em] text-[#777777]">
                  Description
                </span>
                <p className="mt-0.5 text-[#333333]">
                  {selectedSeller.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {modalError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {modalError}
              </div>
            )}

            {/* Review Controls */}
            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Commission Rate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                  className="input-editorial py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Rejection / Suspension Reason
                </label>
                <input
                  type="text"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Required for rejection; optional for suspension"
                  className="input-editorial py-2.5 text-xs"
                />
              </div>

              {!confirmAction ? (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setConfirmAction('approve');
                    }}
                    className="btn-primary px-5 py-2.5 text-[11px]"
                  >
                    Approve Seller
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setConfirmAction('reject');
                    }}
                    className="rounded-full border border-red-300 bg-red-50 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-red-700 hover:bg-red-100"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setConfirmAction('suspend');
                    }}
                    className="rounded-full border border-[#111111] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    Suspend
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#111111] bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold text-[#111111]">
                    {confirmAction === 'approve' &&
                      `Confirm approving "${selectedSeller.store_name}" with ${commissionInput}% commission?`}
                    {confirmAction === 'reject' &&
                      `Confirm rejecting "${selectedSeller.store_name}"?`}
                    {confirmAction === 'suspend' &&
                      `Confirm suspending "${selectedSeller.store_name}"? All seller products will immediately become unavailable publicly.`}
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
