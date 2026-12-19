import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, LogOut, Package, User } from 'lucide-react';
import {
  logoutUser,
  selectCurrentUser,
  selectOrders,
  updateProfile,
} from '../store/authSlice';
import { selectWishlistIds } from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const orders = useSelector(selectOrders);
  const wishlistCount = useSelector(selectWishlistIds).length;

  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || '');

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

  const handleSave = (e) => {
    e.preventDefault();
    dispatch(updateProfile({ name: name.trim(), city: city.trim() }));
    dispatch(showToast({ message: 'Profile updated' }));
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-8">
          <div>
            <p className="label-eyebrow">Member Profile</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
              {user.name}
            </h1>
            <p className="mt-2 text-sm text-[#777777]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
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
              {user.memberSince || 'Active Member'}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
              Studio Membership
            </p>
          </div>
        </div>

        {/* Edit Profile Form */}
        <form
          onSubmit={handleSave}
          className="mt-8 rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8"
        >
          <h2 className="text-lg font-extrabold tracking-[-0.02em]">
            Account Details
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                City / Location
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="New York, USA"
                className="input-editorial"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary mt-6">
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
