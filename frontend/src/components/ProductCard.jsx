import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Heart, Plus } from 'lucide-react';
import { addCartItem } from '../store/cartSlice';
import { selectWishlistIds, toggleWishlistItem } from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';
import { findVariant, formatPrice } from '../utils/productAdapter';

const QUICK_SIZES = ['S', 'M', 'L', 'XL'];

export default function ProductCard({ product, index = 0 }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const wishlistIds = useSelector(selectWishlistIds);
  const isWishlisted = wishlistIds.includes(product.id);
  const [activeColorIdx, setActiveColorIdx] = useState(0);

  const colors = product.colors || [];
  const activeColor = colors[activeColorIdx] ||
    colors[0] || { name: 'Default', hex: '#111111', image: product.image };
  const displayImage = activeColor?.image || product.image;

  const handleQuickAdd = async (e, size) => {
    e.preventDefault();
    e.stopPropagation();
    const variant = findVariant(product, activeColor?.name, size);
    if (!variant || variant.stock <= 0) {
      dispatch(
        showToast({ message: `Select options on ${product.name} to add to bag` })
      );
      navigate(`/product/${product.slug}`);
      return;
    }

    try {
      await dispatch(
        addCartItem({
          product,
          color: activeColor,
          size,
          variantId: variant.id,
          availableStock: variant.stock,
          quantity: 1,
        })
      ).unwrap();
      dispatch(
        showToast({
          message: `Added ${product.name} (${size}) to bag`,
        })
      );
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not add item to bag',
        })
      );
    }
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const result = await dispatch(toggleWishlistItem(product.id)).unwrap();
      dispatch(
        showToast({
          message: result.inWishlist
            ? `Saved ${product.name} to wishlist`
            : 'Removed from wishlist',
        })
      );
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not update wishlist',
        })
      );
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25) }}
      className="group flex flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white transition-all duration-300 hover:border-[#d2d1cd] hover:shadow-soft"
    >
      {/* Image Area */}
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[4/5] overflow-hidden bg-[#EAE8E2]"
      >
        <img
          src={displayImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />

        {/* Top Row: Badge + Wishlist */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between">
          {product.badge ? (
            <span className="rounded-full bg-[#FFFFFF]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#111111] backdrop-blur-sm">
              {product.badge}
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition-all duration-200 ${
              isWishlisted
                ? 'bg-[#111111] text-white'
                : 'bg-white/85 text-[#111111] hover:bg-[#111111] hover:text-white'
            }`}
          >
            <Heart
              size={15}
              strokeWidth={1.8}
              fill={isWishlisted ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {/* Hover Quick Add Bar */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
          <div className="rounded-xl bg-[#FFFFFF]/95 p-2 shadow-soft backdrop-blur-md">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
                Quick Add
              </span>
              <span className="text-[10px] font-medium text-[#777777]">
                {activeColor.name}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_SIZES.map((size) => {
                const variant = findVariant(product, activeColor?.name, size);
                const inStock = variant
                  ? variant.stock > 0
                  : Boolean(product.sizes?.includes(size));
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!inStock}
                    onClick={(e) => handleQuickAdd(e, size)}
                    className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                      inStock
                        ? 'border-[#E5E5E5] text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-white'
                        : 'cursor-not-allowed border-[#E5E5E5] bg-[#F5F4F0] text-[#A3A3A3] line-through'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#777777]">
              {product.category}
            </span>
            <button
              type="button"
              disabled={product.totalStock === 0}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate(`/product/${product.slug}`);
              }}
              aria-label={`Select options for ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E5E5E5] text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 md:hidden"
            >
              <Plus size={14} />
            </button>
          </div>

          <Link to={`/product/${product.slug}`} className="mt-1 block">
            <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[#111111] transition-opacity hover:opacity-70">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          {/* Color Swatches */}
          <div className="flex items-center gap-1.5">
            {colors.map((color, idx) => (
              <button
                key={color.name}
                type="button"
                title={color.name}
                aria-label={`Select color ${color.name}`}
                onClick={() => setActiveColorIdx(idx)}
                className={`flex h-5 w-5 items-center justify-center rounded-full transition-transform ${
                  idx === activeColorIdx
                    ? 'ring-1 ring-[#111111] ring-offset-2'
                    : 'hover:scale-110'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: color.hex }}
                />
              </button>
            ))}
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2">
            {product.compareAtPrice && (
              <span className="text-xs text-[#777777] line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
            <span className="text-[15px] font-bold text-[#111111]">
              {formatPrice(product.price)}
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
