import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CreditCard, Lock, Truck } from 'lucide-react';
import {
  clearCart,
  selectCartItems,
  selectCartSubtotal,
} from '../store/cartSlice';
import { addOrder, selectCurrentUser } from '../store/authSlice';
import { showToast } from '../store/uiSlice';
import { formatPrice } from '../data/products';

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const user = useSelector(selectCurrentUser);

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
  });

  const shipping = subtotal >= 120 || subtotal === 0 ? 0 : 12;
  const tax = +(subtotal * 0.08).toFixed(2);
  const total = +(subtotal + shipping + tax).toFixed(2);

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

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    setSubmitting(true);

    const newOrder = {
      id: `KOVA-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'Processing',
      paymentMethod:
        paymentMethod === 'card' ? 'Card •••• 4242 (Demo)' : 'Cash on Delivery',
      shippingAddress: {
        fullName: form.fullName,
        line1: form.line1,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country,
      },
      subtotal,
      shipping,
      tax,
      total,
      items: items.map((item) => ({
        productId: item.productId,
        slug: item.slug,
        name: item.name,
        image: item.image,
        colorName: item.colorName,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
      })),
    };

    setTimeout(() => {
      dispatch(addOrder(newOrder));
      dispatch(clearCart());
      dispatch(
        showToast({ message: `Order ${newOrder.id} placed successfully` })
      );
      navigate('/orders', { state: { newOrderId: newOrder.id } });
    }, 600);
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
          {/* Left: Shipping & Payment */}
          <div className="space-y-8 lg:col-span-7">
            <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
              <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                1. Contact & Shipping
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Jordan Alvarez"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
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
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+1 (555) 234-5678"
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
                    value={form.country}
                    onChange={handleChange}
                    className="input-editorial"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                  2. Payment Method
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  <Lock size={12} /> Stripe Ready
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                    paymentMethod === 'card'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  <CreditCard size={18} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.1em]">
                      Credit / Debit Card
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-70">
                      Demo mode — no charge
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  <Truck size={18} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.1em]">
                      Cash on Delivery
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-70">
                      Pay upon arrival
                    </p>
                  </div>
                </button>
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
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-3 border-t border-[#E5E5E5] pt-5 text-sm">
                <div className="flex justify-between text-[#555555]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#111111]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#555555]">
                  <span>Shipping</span>
                  <span className="font-semibold text-[#111111]">
                    {shipping === 0 ? 'Free' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-[#555555]">
                  <span>Estimated Tax (8%)</span>
                  <span className="font-semibold text-[#111111]">
                    ${tax.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E5E5] pt-4 text-base font-extrabold text-[#111111]">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-7 w-full py-4"
              >
                {submitting ? 'Confirming Order...' : `Place Order — $${total.toFixed(2)}`}
              </button>
              <p className="mt-3 text-center text-[11px] text-[#777777]">
                Demo checkout — order saves immediately to My Orders.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
