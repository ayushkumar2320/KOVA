import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearAuth } from '../store/authSlice';
import { showToast } from '../store/uiSlice';

export default function ResetPasswordPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [linkError, setLinkError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    let active = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const urlError =
      hashParams.get('error_description') ||
      queryParams.get('error_description') ||
      hashParams.get('error') ||
      queryParams.get('error');

    if (urlError) {
      setLinkError(
        'This password recovery link is invalid or has expired. Please request a new one.'
      );
      setCheckingSession(false);
      return () => {
        active = false;
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      setLinkError('Authentication service is not configured.');
      setCheckingSession(false);
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' && session) {
        setHasRecoverySession(true);
        setLinkError('');
        setCheckingSession(false);
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data?.session) {
          setHasRecoverySession(false);
          setLinkError(
            'Your recovery session is missing or expired. Please request a new password reset link.'
          );
        } else {
          setHasRecoverySession(true);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!hasRecoverySession || !supabase) {
      setFormError('Unauthorized or expired recovery session. Please request a new link.');
      return;
    }

    if (password.length < 8) {
      setFormError('New password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError(error.message || 'Unable to update password.');
        return;
      }

      await supabase.auth.signOut();
      dispatch(clearAuth());
      setUpdated(true);
      dispatch(showToast({ message: 'Password updated. Please sign in.' }));
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch {
      setFormError('Network error while updating password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-20 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <p className="label-eyebrow">Security Update</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            Set new password.
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Choose a strong password of at least 8 characters for your KOVA® account.
          </p>

          {checkingSession ? (
            <div className="mt-8 py-6 text-center text-xs uppercase tracking-[0.18em] text-[#777777]">
              Verifying recovery session...
            </div>
          ) : updated ? (
            <div className="mt-6 rounded-xl border border-[#111111]/15 bg-[#F5F4F0] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-sm font-semibold text-[#111111]">
                    Password updated
                  </p>
                  <p className="mt-1 text-xs text-[#555555]">
                    Redirecting you to sign in with your new password...
                  </p>
                </div>
              </div>
            </div>
          ) : linkError || !hasRecoverySession ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{linkError || 'Invalid or expired recovery link.'}</span>
              </div>
              <Link to="/forgot-password" className="btn-primary w-full py-3.5 text-center">
                Request New Reset Link
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="input-editorial"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-2 w-full py-4"
              >
                {submitting ? 'Updating Password...' : 'Update Password'}
                <ArrowRight size={15} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
