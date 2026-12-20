import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  clearAuthError,
  loginUser,
  logoutUser,
  selectAuthInitialized,
  selectAuthLoading,
  selectCurrentUser,
} from '../../store/authSlice';
import { showToast } from '../../store/uiSlice';

export default function AdminLoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const initialized = useSelector(selectAuthInitialized);
  const authLoading = useSelector(selectAuthLoading);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (initialized && user?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [initialized, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await dispatch(
        loginUser({ email: trimmedEmail, password })
      ).unwrap();

      const actualRole = result?.profile?.role || 'customer';
      if (actualRole !== 'admin') {
        await dispatch(logoutUser());
        setError(
          'Unauthorized: This account does not have administrator privileges.'
        );
        return;
      }

      dispatch(showToast({ message: 'Signed in to KOVA Admin Console' }));
      navigate('/admin', { replace: true });
    } catch (errMessage) {
      const msg =
        typeof errMessage === 'string'
          ? errMessage
          : 'Invalid email or password. Please try again.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        setError(
          'Please confirm your email address before signing in. Check your inbox for the verification link.'
        );
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setError('Invalid email or password. Please check your credentials and try again.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || authLoading;

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-20 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <div className="flex items-center justify-between">
            <span className="text-lg font-extrabold tracking-[-0.06em] text-[#111111]">
              KOVA<span className="align-top text-[9px] font-semibold">®</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-[#F5F4F0] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#111111]">
              <ShieldCheck size={12} />
              Admin Portal
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            Admin Login
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Sign in with an authorized KOVA® administrator account to manage
            sellers, products, and marketplace operations.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kovastudio.com"
                className="input-editorial"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-editorial pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#777777] transition-colors hover:text-[#111111]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="btn-primary mt-2 w-full py-4"
            >
              {isBusy ? 'Verifying Admin...' : 'Sign In as Admin'}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#777777]">
            Customer or Seller?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
            >
              Standard Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
