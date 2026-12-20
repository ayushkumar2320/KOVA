import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import {
  fetchCart,
  selectCartItems,
  selectCartLoading,
  selectCartSubtotal,
} from '../store/cartSlice';
import { selectCurrentUser } from '../store/authSlice';
import { showToast } from '../store/uiSlice';
import { orderApi } from '../services/api';
import { formatPrice } from '../utils/productAdapter';

function extractOrderError(err) {
  const status = err?.response?.status;
  if (status === 401) {
    return 'Your session has expired. Please sign in again to place your order.';
  }
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const field = Array.isArray(detail[0]?.loc)
      ? detail[0].loc[detail[0].loc.length - 1]
      : '';
    return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
  }
  return 'Could not place your order. Please verify your details and try again.';
}

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const cartLoading = useSelector(selectCartLoading);
  const user = useSelector(selectCurrentUser);

  const submitLockRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  const [form, setForm] = useState({
    fullName: user?.full_name || user?.name || '',
    phone: user?.phone || '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    deliveryInstructions: '',
  });

  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.full_name || user.name || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [dispatch, user]);

  if (createdOrder) {
    return (
      <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
        <div className="container-editorial max-w-2xl">
          <div className="rounded-[22px] border border-[#E5E5E5] bg-white p-8 text-center shadow-soft sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={28} />
            </div>
            <p className="label-eyebrow mt-5 text-emerald-700">
              Order Confirmed
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-4xl">
              Order #{createdOrder.id}
            </h1>
            <p className="mt-3 text-sm text-[#555555]">
              Thank you — your order has been placed and is currently{' '}
              <span className="font-semibold uppercase text-[#111111]">
                {createdOrder.status}
              </span>
              . Total charged:{' '}
              <span className="font-bold text-[#111111]">
                ${Number(createdOrder.total_amount).toFixed(2)}
              </span>
              .
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/orders"
                state={{ newOrderId: createdOrder.id }}
                className="btn-primary"
              >
                View My Orders
                <ArrowRight size={15} />
              </Link>
              <Link to="/shop" className="btn-secondary">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cartLoading && items.length === 0) {
    return (
      <div className="container-editorial flex min-h-[75vh] items-center justify-center pt-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <h1 className="text-3xl font-extrabold tracking-[-0.03em]">
          Nothing to check out yet.
        </h1>
        <Link to="/shop" className="btn-primary mt-6">
          Shop Collection
        </Link>
      </div>
    );
  }

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const validateForm = () => {
    if (form.fullName.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (form.phone.trim().length < 5) {
      return 'Please enter a valid phone number (at least 5 characters).';
    }
    if (form.line1.trim().length < 4) {
      return 'Street address must be at least 4 characters.';
    }
    if (form.city.trim().length < 2) {
      return 'Please enter your city.';
    }
    if (form.state.trim().length < 2) {
      return 'Please enter your state or province.';
    }
    if (form.postalCode.trim().length < 3) {
      return 'Please enter a valid postal code.';
    }
    if (form.country.trim().length < 2) {
      return 'Please enter your country.';
    }
    return '';
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    submitLockRef.current = true;
    setSubmitting(true);

    const payload = {
      shipping_address: {
        full_name: form.fullName.trim(),
        phone: form.phone.trim(),
        address_line1: form.line1.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postal_code: form.postalCode.trim(),
        country: form.country.trim(),
      },
    };
    const instructions = form.deliveryInstructions.trim();
    if (instructions) {
      payload.delivery_instructions = instructions;
    }

    try {
      const { data } = await orderApi.checkout(payload);
      await dispatch(fetchCart());
      setCreatedOrder(data);
      dispatch(
        showToast({ message: `Order #${data.id} placed successfully` })
      );
    } catch (err) {
      const msg = extractOrderError(err);
      setError(msg);
      dispatch(showToast({ message: msg }));
      submitLockRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Secure Checkout</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Checkout
          </h1>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
        >
          {/* Left: Shipping & Delivery Instructions */}
          <div className="space-y-8 lg:col-span-7">
            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                  1. Contact & Shipping
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  <Lock size={12} /> Verified Cart
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    minLength={2}
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Aarav Mehta"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Phone
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    minLength={5}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+1 555 234 5678"
                    className="input-editorial"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Street Address
                  </label>
                  <input
                    type="text"
                    name="line1"
                    required
                    minLength={4}
                    value={form.line1}
                    onChange={handleChange}
                    placeholder="14 Mercer Street, Apt 4B"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    City
                  </label>
                  <input
                    type="text"
                    name="city"
                    required
                    minLength={2}
                    value={form.city}
                    onChange={handleChange}
                    placeholder="New York"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    State / Province
                  </label>
                  <input
                    type="text"
                    name="state"
                    required
                    minLength={2}
                    value={form.state}
                    onChange={handleChange}
                    placeholder="NY"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    name="postalCode"
                    required
                    minLength={3}
                    value={form.postalCode}
                    onChange={handleChange}
                    placeholder="10013"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Country
                  </label>
                  <input
                    type="text"
                    name="country"
                    required
                    minLength={2}
                    value={form.country}
                    onChange={handleChange}
                    className="input-editorial"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Delivery Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    name="deliveryInstructions"
                    maxLength={500}
                    value={form.deliveryInstructions}
                    onChange={handleChange}
                    placeholder="Leave with concierge or ring bell"
                    className="input-editorial"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
              <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                Order Summary
              </h2>

              <div className="mt-5 max-h-80 space-y-4 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center gap-3.5">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-[#EAE8E2]">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111111]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#777777]">
                        {item.colorName} · {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-[#111111]">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-3 border-t border-[#E5E5E5] pt-5 text-sm">
                <div className="flex justify-between text-[#555555]">
                  <span>Bag Subtotal</span>
                  <span className="font-semibold text-[#111111]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E5E5] pt-4 text-base font-extrabold text-[#111111]">
                  <span>Authoritative Total</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-7 w-full py-4 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? 'Confirming Order...'
                  : `Place Order — ${formatPrice(subtotal)}`}
              </button>
              <p className="mt-3 text-center text-[11px] text-[#777777]">
                Final prices and stock are verified server-side on submission.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
