import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import {
  clearAuthError,
  loginUser,
  logoutUser,
  selectAuthInitialized,
  selectAuthLoading,
  selectCurrentUser,
} from '../store/authSlice';
import { showToast } from '../store/uiSlice';

const ROLE_OPTIONS = [
  {
    id: 'customer',
    label: 'Customer Login',
    eyebrow: 'Member Access',
    heading: 'Welcome back.',
    subtitle: 'Sign in to view your orders, wishlist, and studio profile.',
  },
  {
    id: 'seller',
    label: 'Seller Login',
    eyebrow: 'Seller Studio',
    heading: 'Seller sign in.',
    subtitle: 'Sign in to manage your approved KOVA® store, products, and orders.',
  },
  {
    id: 'admin',
    label: 'Admin Login',
    eyebrow: 'Admin Console',
    heading: 'Admin sign in.',
    subtitle: 'Sign in with an authorized administrator account.',
  },
];

function getInitialRole(searchParams, location) {
  const param = searchParams.get('role');
  if (param === 'seller' || param === 'admin' || param === 'customer') return param;
  const fromPath = location.state?.from?.pathname || '';
  if (fromPath.startsWith('/admin')) return 'admin';
  if (fromPath.startsWith('/seller')) return 'seller';
  return 'customer';
}

function getRedirectTarget(location, actualRole) {
  if (actualRole === 'admin') return '/admin';
  if (actualRole === 'seller') return '/seller';
  const from = location.state?.from;
  if (!from) return '/';
  if (typeof from === 'string') return from;
  return `${from.pathname || '/'}${from.search || ''}${from.hash || ''}`;
}

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const user = useSelector(selectCurrentUser);
  const initialized = useSelector(selectAuthInitialized);
  const authLoading = useSelector(selectAuthLoading);

  const [selectedRole, setSelectedRole] = useState(() =>
    getInitialRole(searchParams, location)
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activeMeta =
    ROLE_OPTIONS.find((item) => item.id === selectedRole) || ROLE_OPTIONS[0];

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    const nextRole = getInitialRole(searchParams, location);
    setSelectedRole(nextRole);
  }, [searchParams, location]);

  useEffect(() => {
    if (initialized && user) {
      navigate(getRedirectTarget(location, user.role), { replace: true });
    }
  }, [initialized, user, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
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
      if (selectedRole === 'admin' && actualRole !== 'admin') {
        await dispatch(logoutUser());
        setError(
          'Unauthorized: This account does not have administrator privileges.'
        );
        return;
      }

      dispatch(showToast({ message: 'Signed in successfully' }));
      navigate(getRedirectTarget(location, actualRole), { replace: true });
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
          <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-full border border-[#E5E5E5] bg-[#F5F4F0] p-1">
            {ROLE_OPTIONS.map((opt) => {
              const active = selectedRole === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedRole(opt.id);
                    setError('');
                  }}
                  className={`rounded-full px-2 py-2 text-[11px] font-semibold tracking-[0.04em] transition-colors ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'text-[#777777] hover:text-[#111111]'
                  }`}
                >
                  {opt.label.replace(' Login', '')}
                </button>
              );
            })}
          </div>

          <p className="label-eyebrow">{activeMeta.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            {activeMeta.heading}
          </h1>
          <p className="mt-2 text-sm text-[#777777]">{activeMeta.subtitle}</p>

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
              {isBusy ? 'Signing In...' : 'Sign In'}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm text-[#777777]">
            <p>
              New to KOVA®?{' '}
              <Link
                to="/register"
                state={location.state}
                className="font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
              >
                Create account
              </Link>
            </p>
            {selectedRole === 'admin' && (
              <p className="text-xs">
                Prefer dedicated portal?{' '}
                <Link
                  to="/admin/login"
                  className="font-semibold text-[#111111] underline underline-offset-4 hover:opacity-70"
                >
                  Open /admin/login
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
