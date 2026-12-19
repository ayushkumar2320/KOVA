import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import { setAuthUser } from '../store/authSlice';
import { showToast } from '../store/uiSlice';
import { authApi, USE_MOCK_DATA } from '../services/api';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!USE_MOCK_DATA) {
        const { data } = await authApi.login({ email, password });
        dispatch(setAuthUser({ user: data.user, token: data.access_token }));
      } else {
        const derivedName = email.split('@')[0].replace(/[._-]/g, ' ');
        const formattedName = derivedName
          .split(' ')
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(' ');
        dispatch(
          setAuthUser({
            user: {
              id: 'demo-user-01',
              name: formattedName || 'KOVA Member',
              email,
              memberSince: 'December 2026',
              city: 'New York, USA',
            },
            token: 'demo-jwt-token',
          })
        );
      }

      dispatch(showToast({ message: 'Signed in successfully' }));
      navigate('/profile');
    } catch (err) {
      setError(
        err?.response?.data?.detail || 'Invalid email or password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-20 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <p className="label-eyebrow">Member Access</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            Welcome back.
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Sign in to view your orders, wishlist, and studio profile.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-editorial"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-editorial"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary mt-2 w-full py-4"
            >
              {loading ? 'Signing In...' : 'Sign In'}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#777777]">
            New to KOVA®?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
