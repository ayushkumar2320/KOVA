import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Store,
  XCircle,
} from 'lucide-react';
import {
  fetchSellerProfile,
  selectSellerChecked,
  selectSellerError,
  selectSellerLoading,
  selectSellerProfile,
} from '../../store/sellerSlice';

export default function SellerApplicationStatusPage() {
  const dispatch = useDispatch();
  const seller = useSelector(selectSellerProfile);
  const checked = useSelector(selectSellerChecked);
  const loading = useSelector(selectSellerLoading);
  const error = useSelector(selectSellerError);

  useEffect(() => {
    dispatch(fetchSellerProfile());
  }, [dispatch]);

  if (loading && !checked) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-[#F5F4F0] pt-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
      </div>
    );
  }

  if (error && !seller) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => dispatch(fetchSellerProfile())}
          className="btn-secondary mt-5"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5E5E5] bg-white">
          <Store size={22} className="text-[#777777]" />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.03em]">
          No seller application found
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#777777]">
          Interested in selling on KOVA®? Submit a store application to get started.
        </p>
        <Link to="/seller/apply" className="btn-primary mt-7">
          Apply as a Seller
          <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  const statusConfig = {
    pending: {
      icon: Clock,
      badge: 'Pending Review',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      title: 'Application submitted.',
      description:
        'Our curation team is reviewing your store application. The Seller Dashboard remains unavailable until your account is approved.',
    },
    approved: {
      icon: CheckCircle2,
      badge: 'Approved',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      title: 'Your store is approved.',
      description:
        'Welcome to KOVA® Seller Studio. You can now upload products, manage variant inventory, and track fulfillment.',
    },
    rejected: {
      icon: XCircle,
      badge: 'Rejected',
      badgeClass: 'border-red-200 bg-red-50 text-red-700',
      title: 'Application not approved.',
      description:
        'Your seller application was not approved at this time. Review the feedback below and contact studio@kovastudio.com if you would like to appeal.',
    },
    suspended: {
      icon: AlertTriangle,
      badge: 'Suspended',
      badgeClass: 'border-red-200 bg-red-50 text-red-700',
      title: 'Seller account suspended.',
      description:
        'Your seller dashboard and public product listings are currently unavailable. Please contact KOVA® Partner Support for assistance.',
    },
  }[seller.status] || {
    icon: Clock,
    badge: seller.status,
    badgeClass: 'border-[#E5E5E5] bg-[#F5F4F0] text-[#111111]',
    title: 'Application status',
    description: '',
  };

  const StatusIcon = statusConfig.icon;

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial max-w-2xl">
        <div className="rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="label-eyebrow">Seller Application Status</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${statusConfig.badgeClass}`}
            >
              <StatusIcon size={13} />
              {statusConfig.badge}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-4xl">
            {statusConfig.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#555555]">
            {statusConfig.description}
          </p>

          {(seller.status === 'rejected' || seller.status === 'suspended') &&
            seller.rejection_reason && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <span className="font-bold uppercase tracking-[0.1em]">
                  Reason:{' '}
                </span>
                {seller.rejection_reason}
              </div>
            )}

          <div className="mt-7 grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Store Name
              </p>
              <p className="mt-1 font-bold text-[#111111]">
                {seller.store_name}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Store Slug
              </p>
              <p className="mt-1 font-semibold text-[#111111]">
                {seller.store_slug}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Business Email
              </p>
              <p className="mt-1 font-medium text-[#111111]">
                {seller.business_email}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Submitted
              </p>
              <p className="mt-1 font-medium text-[#111111]">
                {seller.created_at
                  ? new Date(seller.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {seller.status === 'approved' ? (
              <Link to="/seller" className="btn-primary">
                Open Seller Dashboard
                <ArrowRight size={15} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => dispatch(fetchSellerProfile())}
                disabled={loading}
                className="btn-secondary"
              >
                {loading ? 'Refreshing...' : 'Refresh Status'}
              </button>
            )}
            <Link to="/" className="btn-secondary">
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
