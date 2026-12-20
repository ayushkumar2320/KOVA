import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, LogOut, Package, User } from 'lucide-react';
import {
  fetchProfile,
  logoutUser,
  selectAuthLoading,
  selectCurrentUser,
  selectOrders,
  selectUserProfile,
  updateUserProfile,
} from '../store/authSlice';
import { selectWishlistIds } from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const profile = useSelector(selectUserProfile);
  const authLoading = useSelector(selectAuthLoading);
  const orders = useSelector(selectOrders);
  const wishlistCount = useSelector(selectWishlistIds).length;

  const [fullName, setFullName] = useState(
    profile?.full_name || user?.full_name || user?.name || ''
  );
  const [phone, setPhone] = useState(profile?.phone || user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (user && !profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, user, profile]);

  useEffect(() => {
    setFullName(profile?.full_name || user?.full_name || user?.name || '');
    setPhone(profile?.phone || user?.phone || '');
  }, [profile, user]);

  if (!user) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5E5E5] bg-white">
          <User size={22} className="text-[#777777]" />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.03em]">
          Sign in to your account
        </h1>
        <p className="mt-2 max-w-sm text-sm text-[#777777]">
          Access your saved details, order tracking, and wishlist across devices.
        </p>
        <div className="mt-7 flex gap-3">
          <Link to="/login" className="btn-primary">
            Sign In
          </Link>
          <Link to="/register" className="btn-secondary">
            Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setFormError('Full name is required.');
      return;
    }

    if (trimmedPhone && (trimmedPhone.length < 5 || trimmedPhone.length > 20)) {
      setFormError('Phone number must be between 5 and 20 characters.');
      return;
    }

    setSaving(true);
    try {
      await dispatch(
        updateUserProfile({
          full_name: trimmedName,
          phone: trimmedPhone || undefined,
        })
      ).unwrap();
      dispatch(showToast({ message: 'Profile updated' }));
    } catch (errMessage) {
      setFormError(
        typeof errMessage === 'string'
          ? errMessage
          : 'Could not update profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/', { replace: true });
  };

  const displayName =
    profile?.full_name || user.full_name || user.name || user.email;
  const currentRole = profile?.role || user.role || 'customer';
  const roleLabel =
    currentRole === 'admin'
      ? 'Studio Admin'
      : currentRole === 'seller'
        ? 'Approved Seller'
        : 'Active Member';

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-8">
          <div>
            <p className="label-eyebrow">Member Profile</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
              {displayName}
            </h1>
            <p className="mt-2 text-sm text-[#777777]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={authLoading}
            className="btn-secondary px-5 py-2.5"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            to="/orders"
            className="rounded-[18px] border border-[#E5E5E5] bg-white p-6 transition-shadow hover:shadow-soft"
          >
            <Package size={18} className="text-[#111111]" />
            <p className="mt-4 text-3xl font-extrabold text-[#111111]">
              {orders.length}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Total Orders
            </p>
          </Link>

          <Link
            to="/wishlist"
            className="rounded-[18px] border border-[#E5E5E5] bg-white p-6 transition-shadow hover:shadow-soft"
          >
            <Heart size={18} className="text-[#111111]" />
            <p className="mt-4 text-3xl font-extrabold text-[#111111]">
              {wishlistCount}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Saved Pieces
            </p>
          </Link>

          <div className="rounded-[18px] border border-[#E5E5E5] bg-white p-6">
            <User size={18} className="text-[#111111]" />
            <p className="mt-4 text-lg font-extrabold text-[#111111]">
              {roleLabel}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Studio Membership
            </p>
          </div>
        </div>

        {/* Role Workspace Shortcut */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
              {currentRole === 'admin'
                ? 'Administration'
                : currentRole === 'seller'
                  ? 'Seller Studio'
                  : 'Sell on KOVA®'}
            </p>
            <p className="mt-1 text-sm text-[#111111]">
              {currentRole === 'admin'
                ? 'Manage sellers, product approvals, orders, customers, and categories.'
                : currentRole === 'seller'
                  ? 'Manage your products, variants, images, and incoming orders.'
                  : 'Apply for a verified seller account to list your streetwear pieces.'}
            </p>
          </div>
          {currentRole === 'admin' ? (
            <Link to="/admin" className="btn-primary px-5 py-2.5">
              Admin Dashboard
            </Link>
          ) : currentRole === 'seller' ? (
            <Link to="/seller" className="btn-primary px-5 py-2.5">
              Seller Dashboard
            </Link>
          ) : (
            <Link to="/seller/apply" className="btn-secondary px-5 py-2.5">
              Apply as Seller
            </Link>
          )}
        </div>

        {/* Edit Profile Form */}
        <form
          onSubmit={handleSave}
          className="mt-8 rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8"
        >
          <h2 className="text-lg font-extrabold tracking-[-0.02em]">
            Account Details
          </h2>
          {formError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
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
                placeholder="+1 555 010 9988"
                className="input-editorial"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary mt-6">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
