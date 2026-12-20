import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchSellerProfile,
  selectSellerLoading,
  selectSellerProfile,
  updateSellerProfile,
} from '../../store/sellerSlice';
import { showToast } from '../../store/uiSlice';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default function SellerSettingsPage() {
  const dispatch = useDispatch();
  const seller = useSelector(selectSellerProfile);
  const loading = useSelector(selectSellerLoading);

  const [storeName, setStoreName] = useState(seller?.store_name || '');
  const [storeSlug, setStoreSlug] = useState(seller?.store_slug || '');
  const [businessEmail, setBusinessEmail] = useState(
    seller?.business_email || ''
  );
  const [phone, setPhone] = useState(seller?.phone || '');
  const [description, setDescription] = useState(seller?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dispatch(fetchSellerProfile());
  }, [dispatch]);

  useEffect(() => {
    if (seller) {
      setStoreName(seller.store_name || '');
      setStoreSlug(seller.store_slug || '');
      setBusinessEmail(seller.business_email || '');
      setPhone(seller.phone || '');
      setDescription(seller.description || '');
    }
  }, [seller]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const name = storeName.trim();
    const slug = storeSlug.trim().toLowerCase();
    const email = businessEmail.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (name.length < 2) {
      setError('Store name must be at least 2 characters.');
      return;
    }
    if (!SLUG_REGEX.test(slug) || slug.length < 2) {
      setError('Store slug must use lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid business email.');
      return;
    }
    if (trimmedPhone && (trimmedPhone.length < 5 || trimmedPhone.length > 20)) {
      setError('Phone number must be between 5 and 20 characters.');
      return;
    }

    setSaving(true);
    try {
      await dispatch(
        updateSellerProfile({
          store_name: name,
          store_slug: slug,
          business_email: email,
          phone: trimmedPhone || undefined,
          description: description.trim() || undefined,
        })
      ).unwrap();
      dispatch(showToast({ message: 'Store settings updated' }));
    } catch (errMessage) {
      setError(
        typeof errMessage === 'string'
          ? errMessage
          : 'Could not update store settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="label-eyebrow">Store Profile</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Store Settings
          </h1>
        </div>
        {seller && (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700">
            Status: {seller.status}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              Store Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="input-editorial"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              Store Slug
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={storeSlug}
              onChange={(e) => setStoreSlug(e.target.value.toLowerCase())}
              className="input-editorial"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              Business Email
            </label>
            <input
              type="email"
              required
              value={businessEmail}
              onChange={(e) => setBusinessEmail(e.target.value)}
              className="input-editorial"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              className="input-editorial"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              Store Description
            </label>
            <textarea
              rows={4}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-editorial resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || loading}
          className="btn-primary mt-6"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
