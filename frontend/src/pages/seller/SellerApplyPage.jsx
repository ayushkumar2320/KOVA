import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import { selectCurrentUser } from '../../store/authSlice';
import {
  applyAsSeller,
  clearSellerError,
  fetchSellerProfile,
  selectSellerChecked,
  selectSellerLoading,
  selectSellerProfile,
} from '../../store/sellerSlice';
import { showToast } from '../../store/uiSlice';

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default function SellerApplyPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const sellerProfile = useSelector(selectSellerProfile);
  const sellerChecked = useSelector(selectSellerChecked);
  const sellerLoading = useSelector(selectSellerLoading);

  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [businessEmail, setBusinessEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dispatch(clearSellerError());
    if (user && !sellerChecked) {
      dispatch(fetchSellerProfile());
    }
  }, [dispatch, user, sellerChecked]);

  useEffect(() => {
    if (sellerChecked && sellerProfile) {
      navigate('/seller/application', { replace: true });
    }
  }, [sellerChecked, sellerProfile, navigate]);

  const handleStoreNameChange = (val) => {
    setStoreName(val);
    if (!slugTouched) {
      setStoreSlug(slugify(val));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const name = storeName.trim();
    const slug = storeSlug.trim().toLowerCase();
    const email = businessEmail.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedDesc = description.trim();

    if (name.length < 2) {
      setError('Store name must be at least 2 characters.');
      return;
    }
    if (!SLUG_REGEX.test(slug) || slug.length < 2) {
      setError('Store URL slug must use lowercase letters, numbers, and hyphens only.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid business email address.');
      return;
    }
    if (trimmedPhone && (trimmedPhone.length < 5 || trimmedPhone.length > 20)) {
      setError('Phone number must be between 5 and 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await dispatch(
        applyAsSeller({
          store_name: name,
          store_slug: slug,
          business_email: email,
          phone: trimmedPhone || undefined,
          description: trimmedDesc || undefined,
        })
      ).unwrap();
      dispatch(showToast({ message: 'Seller application submitted' }));
      navigate('/seller/application', { replace: true });
    } catch (errMessage) {
      setError(
        typeof errMessage === 'string'
          ? errMessage
          : 'Could not submit seller application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!sellerChecked && sellerLoading) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-[#F5F4F0] pt-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-xl rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <p className="label-eyebrow">KOVA® Partner Program</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-4xl">
            Apply as a Seller.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#777777]">
            Submit your label for curation. Approved partners gain access to the
            KOVA® Seller Studio to list heavyweight tees and hoodies.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Store Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={storeName}
                onChange={(e) => handleStoreNameChange(e.target.value)}
                placeholder="Nocturne Studio"
                className="input-editorial"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Store URL / Slug
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={storeSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setStoreSlug(e.target.value.toLowerCase());
                }}
                placeholder="nocturne-studio"
                className="input-editorial"
              />
              <p className="mt-1 text-[11px] text-[#777777]">
                Lowercase letters, numbers, and hyphens only.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Business Email
                </label>
                <input
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="studio@label.com"
                  className="input-editorial"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 234 5678"
                  className="input-editorial"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Store Description
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell us about your label, fabric weights, and silhouettes..."
                className="input-editorial resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary mt-2 w-full py-4"
            >
              {submitting ? 'Submitting Application...' : 'Submit Application'}
              <ArrowRight size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
