import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSent(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Authentication service is not configured.');
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        { redirectTo }
      );
      if (resetError) {
        if (resetError.message?.toLowerCase().includes('rate limit')) {
          setError(
            'Too many reset requests. Please wait a few minutes before trying again.'
          );
        } else {
          setError(resetError.message || 'Unable to send recovery email.');
        }
        return;
      }
      setSent(true);
    } catch {
      setError('Network error while requesting password reset. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-20 pt-28 sm:pt-36">
      <div className="container-editorial flex justify-center">
        <div className="w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-7 shadow-soft sm:p-10">
          <p className="label-eyebrow">Account Recovery</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111]">
            Reset password.
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Enter the email associated with your KOVA® account and we will send a
            secure recovery link.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {sent ? (
            <div className="mt-6 rounded-xl border border-[#111111]/15 bg-[#F5F4F0] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-sm font-semibold text-[#111111]">
                    Recovery link sent
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#555555]">
                    If an account exists for <span className="font-semibold">{email.trim()}</span>,
                    check your inbox and open the link to set a new password.
                  </p>
                </div>
              </div>
              <Link to="/login" className="btn-primary mt-5 w-full py-3.5 text-center">
                <ArrowLeft size={14} />
                Back to Sign In
              </Link>
            </div>
          ) : (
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

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-2 w-full py-4"
              >
                {submitting ? 'Sending Link...' : 'Send Recovery Link'}
                <ArrowRight size={15} />
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#777777]">
            Remembered your password?{' '}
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
