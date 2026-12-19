import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import QuantityStepper from '../components/QuantityStepper';
import {
  removeFromCart,
  selectCartItems,
  selectCartSubtotal,
  updateQuantity,
} from '../store/cartSlice';
import { showToast } from '../store/uiSlice';
import { formatPrice } from '../data/products';

const FREE_SHIPPING_THRESHOLD = 120;

export default function CartPage() {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const [promoInput, setPromoInput] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 12;
  const discount = discountApplied ? subtotal * 0.1 : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (promoInput.trim().toUpperCase() === 'KOVA10') {
      setDiscountApplied(true);
      dispatch(showToast({ message: 'Promo code KOVA10 applied (10% off)' }));
    } else {
      dispatch(showToast({ message: 'Try code KOVA10 for 10% off' }));
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-editorial flex min-h-[78vh] flex-col items-center justify-center pt-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5E5E5] bg-white">
          <ShoppingBag size={24} className="text-[#777777]" />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Your bag is empty.
        </h1>
        <p className="mt-2 max-w-sm text-sm text-[#777777]">
          Explore our heavyweight T-shirts and sculpted hoodies crafted to anchor
          your everyday uniform.
        </p>
        <Link to="/shop" className="btn-primary mt-7">
          Continue Shopping
          <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Shopping Bag</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Your Bag ({items.reduce((acc, i) => acc + i.quantity, 0)})
          </h1>
        </div>

        {/* Free Shipping Bar */}
        <div className="mt-6 rounded-2xl border border-[#E5E5E5] bg-white px-5 py-4">
          <p className="text-xs font-semibold text-[#111111]">
            {remaining === 0
              ? 'Complimentary express shipping unlocked.'
              : `Add ${formatPrice(remaining)} more to unlock free express shipping.`}
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE8E2]">
            <div
              className="h-full rounded-full bg-[#111111] transition-all duration-500"
              style={{
                width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Items List */}
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 rounded-[18px] border border-[#E5E5E5] bg-white p-4 sm:gap-6 sm:p-5"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#EAE8E2] sm:h-36 sm:w-28"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#777777]">
                        {item.category}
                      </p>
                      <Link
                        to={`/product/${item.slug}`}
                        className="mt-1 block text-base font-bold text-[#111111] hover:opacity-70"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-[#777777]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          {item.colorName}
                        </span>
                        <span>·</span>
                        <span>Size {item.size}</span>
                      </div>
                    </div>

                    <p className="text-base font-bold text-[#111111]">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <QuantityStepper
                      size="sm"
                      value={item.quantity}
                      min={0}
                      onChange={(nextQty) =>
                        dispatch(
                          updateQuantity({
                            key: item.key,
                            quantity: nextQty,
                          })
                        )
                      }
                    />

                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.key))}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] transition-colors hover:text-[#111111]"
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-7">
              <h2 className="text-lg font-extrabold tracking-[-0.02em] text-[#111111]">
                Order Summary
              </h2>

              <form onSubmit={handleApplyPromo} className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (try KOVA10)"
                  className="input-editorial py-2.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-[#111111] px-4 text-xs font-bold uppercase tracking-[0.12em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  Apply
                </button>
              </form>

              <div className="mt-6 space-y-3 border-t border-[#E5E5E5] pt-5 text-sm">
                <div className="flex justify-between text-[#555555]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#111111]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                {discountApplied && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount (KOVA10)</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#555555]">
                  <span>Shipping</span>
                  <span className="font-semibold text-[#111111]">
                    {shipping === 0 ? 'Free' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E5E5] pt-4 text-base font-extrabold text-[#111111]">
                  <span>Estimated Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <Link to="/checkout" className="btn-primary mt-6 w-full py-4">
                Proceed to Checkout
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/shop"
                className="mt-3 block text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#777777] hover:text-[#111111]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
