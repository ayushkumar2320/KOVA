import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import { productApi } from '../services/api';
import { selectCurrentUser } from '../store/authSlice';
import { addCartItem } from '../store/cartSlice';
import {
  fetchWishlist,
  removeWishlistItem,
  selectWishlistError,
  selectWishlistIds,
  selectWishlistItems,
  selectWishlistLoading,
} from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';
import {
  adaptProduct,
  findVariant,
  formatPrice,
  getColorHex,
  SIZES,
} from '../utils/productAdapter';

function WishlistCard({ item }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [variants, setVariants] = useState(item.variants || []);
  const [variantsLoaded, setVariantsLoaded] = useState(
    Array.isArray(item.variants) && item.variants.length > 0
  );
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState('L');
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (variantsLoaded || !item.productId) return undefined;

    productApi
      .getVariants(item.productId)
      .then(({ data }) => {
        if (cancelled) return;
        const normalized = Array.isArray(data)
          ? data.map((v) => ({
              id: Number(v.id),
              product_id: Number(v.product_id ?? item.productId),
              color: String(v.color || '').trim(),
              size: String(v.size || '').trim().toUpperCase(),
              stock: Number(v.stock ?? 0),
            }))
          : [];
        setVariants(normalized);
        setVariantsLoaded(true);

        const firstInStock =
          normalized.find((v) => v.size === 'L' && v.stock > 0) ||
          normalized.find((v) => v.stock > 0);
        if (firstInStock) {
          setSize(firstInStock.size);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVariantsLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item.productId, variantsLoaded]);

  const colors = useMemo(() => {
    const map = new Map();
    variants.forEach((v) => {
      if (!v.color) return;
      const key = v.color.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: v.color,
          hex: getColorHex(v.color),
          image: item.image,
        });
      }
    });
    return Array.from(map.values());
  }, [variants, item.image]);

  const sizes = useMemo(() => {
    const set = new Set(variants.map((v) => v.size).filter(Boolean));
    return SIZES.filter((s) => set.has(s));
  }, [variants]);

  const activeColor = colors[colorIdx] || colors[0] || null;
  const pseudoProduct = useMemo(
    () => ({
      id: item.productId,
      slug: item.slug,
      name: item.name,
      price: item.price,
      effectivePrice: item.price,
      image: item.image,
      colors,
      variants,
    }),
    [item, colors, variants]
  );

  const selectedVariant = activeColor
    ? findVariant(pseudoProduct, activeColor.name, size)
    : null;
  const hasStock = Boolean(selectedVariant && selectedVariant.stock > 0);

  const handleRemove = async () => {
    try {
      await dispatch(removeWishlistItem(item.productId)).unwrap();
      dispatch(showToast({ message: `Removed ${item.name} from wishlist` }));
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not remove from wishlist',
        })
      );
    }
  };

  const handleMoveToBag = async () => {
    if (!selectedVariant) {
      navigate(`/product/${item.slug}`);
      return;
    }
    if (!hasStock) {
      dispatch(showToast({ message: 'Selected variant is out of stock' }));
      return;
    }

    setMoving(true);
    try {
      await dispatch(
        addCartItem({
          product: pseudoProduct,
          color: activeColor,
          size,
          variantId: selectedVariant.id,
          availableStock: selectedVariant.stock,
          quantity: 1,
        })
      ).unwrap();
      await dispatch(removeWishlistItem(item.productId)).unwrap();
      dispatch(
        showToast({
          message: `Moved ${item.name} (${size}) to bag`,
        })
      );
    } catch (errMessage) {
      dispatch(
        showToast({
          message:
            typeof errMessage === 'string'
              ? errMessage
              : 'Could not move item to bag',
        })
      );
    } finally {
      setMoving(false);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[#EAE8E2]">
        <Link to={`/product/${item.slug}`}>
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />
        </Link>
        <button
          type="button"
          onClick={handleRemove}
          aria-label={`Remove ${item.name} from wishlist`}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
        >
          <X size={14} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <Link
            to={`/product/${item.slug}`}
            className="mt-1 block text-[15px] font-semibold text-[#111111] hover:opacity-70"
          >
            {item.name}
          </Link>
          <div className="mt-1.5 flex items-baseline gap-2">
            {item.compareAtPrice && (
              <span className="text-xs text-[#777777] line-through">
                {formatPrice(item.compareAtPrice)}
              </span>
            )}
            <p className="text-sm font-bold text-[#111111]">
              {formatPrice(item.price)}
            </p>
          </div>

          {/* Color & Size Selector */}
          {colors.length > 0 && sizes.length > 0 ? (
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {colors.map((color, idx) => (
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
                {sizes.map((s) => (
                  <option key={s} value={s}>
                    Size {s}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {variantsLoaded && !selectedVariant ? (
          <Link
            to={`/product/${item.slug}`}
            className="btn-secondary mt-5 w-full py-3"
          >
            Select Options
            <ArrowRight size={14} />
          </Link>
        ) : (
          <button
            type="button"
            disabled={moving || !variantsLoaded || !hasStock}
            onClick={handleMoveToBag}
            className="btn-primary mt-5 w-full py-3 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShoppingBag size={14} />
            {!variantsLoaded
              ? 'Loading...'
              : !hasStock
              ? 'Out of Stock'
              : moving
              ? 'Moving...'
              : 'Move to Bag'}
          </button>
        )}
      </div>
    </motion.article>
  );
}

export default function WishlistPage() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const wishlistIds = useSelector(selectWishlistIds);
  const authWishlistItems = useSelector(selectWishlistItems);
  const loading = useSelector(selectWishlistLoading);
  const error = useSelector(selectWishlistError);

  const [guestItems, setGuestItems] = useState([]);
  const [guestLoading, setGuestLoading] = useState(false);

  useEffect(() => {
    if (user) {
      dispatch(fetchWishlist());
    }
  }, [dispatch, user]);

  useEffect(() => {
    let cancelled = false;
    if (user) {
      setGuestItems([]);
      return undefined;
    }
    if (wishlistIds.length === 0) {
      setGuestItems([]);
      return undefined;
    }

    setGuestLoading(true);
    Promise.all(
      wishlistIds.map((id) =>
        productApi
          .getById(id)
          .then(({ data }) => adaptProduct(data))
          .catch(() => null)
      )
    ).then((loaded) => {
      if (cancelled) return;
      const mapped = loaded
        .filter(Boolean)
        .map((p) => ({
          id: p.id,
          productId: p.id,
          name: p.name,
          slug: p.slug,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          image: p.image,
          variants: p.variants,
        }));
      setGuestItems(mapped);
      setGuestLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [user, wishlistIds]);

  const items = user ? authWishlistItems : guestItems;
  const isLoading = user ? loading : guestLoading;

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Saved Pieces</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Wishlist ({items.length})
          </h1>
        </div>

        {error && items.length === 0 ? (
          <div className="mt-10 rounded-[20px] border border-red-200 bg-red-50 py-14 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => dispatch(fetchWishlist())}
              className="btn-secondary mt-4"
            >
              Retry
            </button>
          </div>
        ) : isLoading && items.length === 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="animate-pulse overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white"
              >
                <div className="aspect-[4/5] bg-[#EAE8E2]" />
                <div className="p-4 sm:p-5">
                  <div className="h-4 w-3/4 rounded bg-[#EAE8E2]" />
                  <div className="mt-2 h-4 w-1/4 rounded bg-[#EAE8E2]" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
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
              <WishlistCard key={product.productId} item={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
