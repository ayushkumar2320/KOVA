import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import QuantityStepper from '../components/QuantityStepper';
import {
  clearUserCart,
  fetchCart,
  removeCartItem,
  selectCartCount,
  selectCartError,
  selectCartItems,
  selectCartLoading,
  selectCartMutating,
  selectCartSubtotal,
  updateCartItemQuantity,
} from '../store/cartSlice';
import { selectCurrentUser } from '../store/authSlice';
import { showToast } from '../store/uiSlice';
import { formatPrice } from '../utils/productAdapter';

const FREE_SHIPPING_THRESHOLD = 120;

export default function CartPage() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const items = useSelector(selectCartItems);
  const itemCount = useSelector(selectCartCount);
  const subtotal = useSelector(selectCartSubtotal);
  const loading = useSelector(selectCartLoading);
  const mutating = useSelector(selectCartMutating);
  const error = useSelector(selectCartError);
  const [promoInput, setPromoInput] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
    }
  }, [dispatch, user]);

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

  const handleQuantityChange = async (item, nextQty) => {
    try {
      await dispatch(
        updateCartItemQuantity({
          itemId: item.id,
          key: item.key,
          quantity: nextQty,
        })
      ).unwrap();
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not update quantity',
        })
      );
    }
  };

  const handleRemoveItem = async (item) => {
    try {
      await dispatch(
        removeCartItem({ itemId: item.id, key: item.key })
      ).unwrap();
      dispatch(showToast({ message: `Removed ${item.name} from bag` }));
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not remove item',
        })
      );
    }
  };

  const handleClearCart = async () => {
    try {
      await dispatch(clearUserCart()).unwrap();
      dispatch(showToast({ message: 'Shopping bag cleared' }));
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not clear bag',
        })
      );
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
        <div className="container-editorial space-y-4">
          <div className="h-10 w-56 animate-pulse rounded bg-[#EAE8E2]" />
          <div className="h-36 animate-pulse rounded-[18px] bg-white" />
          <div className="h-36 animate-pulse rounded-[18px] bg-white" />
        </div>
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <p className="text-base font-semibold text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => dispatch(fetchCart())}
          className="btn-secondary mt-5"
        >
          Retry
        </button>
      </div>
    );
  }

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
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-8">
          <div>
            <p className="label-eyebrow">Shopping Bag</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
              Your Bag ({itemCount})
            </h1>
          </div>
          <button
            type="button"
            disabled={mutating}
            onClick={handleClearCart}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#777777] underline underline-offset-4 transition-colors hover:text-[#111111] disabled:opacity-50"
          >
            Clear Bag
          </button>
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
                      <Link
                        to={`/product/${item.slug}`}
                        className="mt-1 block text-base font-bold text-[#111111] hover:opacity-70"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#777777]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          {item.colorName}
                        </span>
                        <span>·</span>
                        <span>Size {item.size}</span>
                        <span>·</span>
                        <span>{formatPrice(item.unitPrice)} each</span>
                      </div>
                      <p
                        className={`mt-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                          item.availableStock <= 0
                            ? 'text-red-600'
                            : item.availableStock <= 5
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {item.availableStock <= 0
                          ? 'Out of stock'
                          : `${item.availableStock} available in stock`}
                      </p>
                    </div>

                    <p className="text-base font-bold text-[#111111]">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <QuantityStepper
                      size="sm"
                      value={item.quantity}
                      min={0}
                      max={Math.min(50, Math.max(1, item.availableStock))}
                      onChange={(nextQty) => handleQuantityChange(item, nextQty)}
                    />

                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => handleRemoveItem(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] transition-colors hover:text-[#111111] disabled:opacity-50"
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
