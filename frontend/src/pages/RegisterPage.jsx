import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import { setAuthUser } from '../store/authSlice';
import { showToast } from '../store/uiSlice';
import { authApi, USE_MOCK_DATA } from '../services/api';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (!USE_MOCK_DATA) {
        const { data } = await authApi.register({ name, email, password });
        dispatch(setAuthUser({ user: data.user, token: data.access_token }));
      } else {
        dispatch(
          setAuthUser({
            user: {
              id: `demo-user-${Date.now()}`,
              name: name.trim(),
              email: email.trim(),
              memberSince: new Date().toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              }),
              city: '',
            },
            token: 'demo-jwt-token',
          })
        );
      }

      dispatch(showToast({ message: `Welcome to KOVA®, ${name.trim()}` }));
      navigate('/profile');
    } catch (err) {
      setError(
        err?.response?.data?.detail || 'Could not create account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-20 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <p className="label-eyebrow">Join the Studio</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            Create account.
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Unlock early drop access, order tracking, and saved essentials.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="input-editorial"
              />
            </div>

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
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-editorial"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary mt-2 w-full py-4"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#777777]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
