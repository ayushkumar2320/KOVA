import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import { PRODUCTS, formatPrice } from '../data/products';
import { removeFromWishlist, selectWishlistIds } from '../store/wishlistSlice';
import { addToCart } from '../store/cartSlice';
import { showToast } from '../store/uiSlice';

function WishlistCard({ product }) {
  const dispatch = useDispatch();
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState(
    product.sizes.includes('L') ? 'L' : product.sizes[0]
  );

  const activeColor = product.colors[colorIdx] || product.colors[0];

  const handleMoveToBag = () => {
    dispatch(
      addToCart({
        product,
        color: activeColor,
        size,
        quantity: 1,
      })
    );
    dispatch(removeFromWishlist(product.id));
    dispatch(
      showToast({
        message: `Moved ${product.name} (${size}) to bag`,
      })
    );
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[#EAE8E2]">
        <Link to={`/product/${product.slug}`}>
          <img
            src={activeColor?.image || product.image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />
        </Link>
        <button
          type="button"
          onClick={() => dispatch(removeFromWishlist(product.id))}
          aria-label={`Remove ${product.name} from wishlist`}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
        >
          <X size={14} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#777777]">
            {product.category}
          </p>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block text-[15px] font-semibold text-[#111111] hover:opacity-70"
          >
            {product.name}
          </Link>
          <p className="mt-1.5 text-sm font-bold text-[#111111]">
            {formatPrice(product.price)}
          </p>

          {/* Color & Size Selector */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {product.colors.map((color, idx) => (
                <button
                  key={color.name}
                  type="button"
                  title={color.name}
                  aria-label={`Select color ${color.name}`}
                  onClick={() => setColorIdx(idx)}
                  className={`flex h-5 w-5 items-center justify-center rounded-full ${
                    idx === colorIdx
                      ? 'ring-1 ring-[#111111] ring-offset-1'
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

            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              aria-label="Select size"
              className="rounded-lg border border-[#E5E5E5] bg-[#F5F4F0] px-2.5 py-1 text-xs font-bold text-[#111111] outline-none focus:border-[#111111]"
            >
              {product.sizes.map((s) => (
                <option key={s} value={s}>
                  Size {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleMoveToBag}
          className="btn-primary mt-5 w-full py-3"
        >
          <ShoppingBag size={14} />
          Move to Bag
        </button>
      </div>
    </motion.article>
  );
}

export default function WishlistPage() {
  const wishlistIds = useSelector(selectWishlistIds);
  const items = PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Saved Pieces</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Wishlist ({items.length})
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5E5E5] bg-white">
              <Heart size={22} className="text-[#777777]" />
            </div>
            <h2 className="mt-6 text-2xl font-bold tracking-[-0.02em]">
              No saved items yet.
            </h2>
            <p className="mt-2 max-w-sm text-sm text-[#777777]">
              Tap the heart icon on any piece to build your personal rotation.
            </p>
            <Link to="/shop" className="btn-primary mt-7">
              Browse Collection
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((product) => (
              <WishlistCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
