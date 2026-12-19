import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Heart, Plus } from 'lucide-react';
import { addToCart } from '../store/cartSlice';
import { selectWishlistIds, toggleWishlist } from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';
import { formatPrice } from '../data/products';

const QUICK_SIZES = ['S', 'M', 'L', 'XL'];

export default function ProductCard({ product, index = 0 }) {
  const dispatch = useDispatch();
  const wishlistIds = useSelector(selectWishlistIds);
  const isWishlisted = wishlistIds.includes(product.id);
  const [activeColorIdx, setActiveColorIdx] = useState(0);

  const activeColor = product.colors[activeColorIdx] || product.colors[0];
  const displayImage = activeColor?.image || product.image;

  const handleQuickAdd = (e, size = 'L') => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(
      addToCart({
        product,
        color: activeColor,
        size,
        quantity: 1,
      })
    );
    dispatch(
      showToast({
        message: `Added ${product.name} (${size}) to bag`,
      })
    );
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(toggleWishlist(product.id));
    dispatch(
      showToast({
        message: isWishlisted
          ? `Removed from wishlist`
          : `Saved ${product.name} to wishlist`,
      })
    );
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
              {QUICK_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={(e) => handleQuickAdd(e, size)}
                  className="rounded-lg border border-[#E5E5E5] py-1.5 text-[11px] font-semibold text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                >
                  {size}
                </button>
              ))}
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
              onClick={(e) => handleQuickAdd(e, 'L')}
              aria-label={`Quick add ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E5E5E5] text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-white md:hidden"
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
            {product.colors.map((color, idx) => (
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
