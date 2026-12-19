import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  RefreshCcw,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { PRODUCTS, SIZES, formatPrice } from '../data/products';
import { addToCart } from '../store/cartSlice';
import { selectWishlistIds, toggleWishlist } from '../store/wishlistSlice';
import { showToast } from '../store/uiSlice';
import ProductCard from '../components/ProductCard';
import QuantityStepper from '../components/QuantityStepper';
import SizeGuideModal from '../components/SizeGuideModal';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const wishlistIds = useSelector(selectWishlistIds);

  const product = PRODUCTS.find((p) => p.slug === slug);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('L');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('details');

  useEffect(() => {
    if (product) {
      setSelectedColorIdx(0);
      setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
      setQuantity(1);
      setActiveImage(product.colors[0]?.image || product.image);
      setOpenAccordion('details');
    }
  }, [product]);

  if (!product) {
    return (
      <div className="container-editorial flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
        <p className="label-eyebrow">404</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em]">
          Piece not found.
        </h1>
        <Link to="/shop" className="btn-primary mt-6">
          Back to Shop
        </Link>
      </div>
    );
  }

  const activeColor = product.colors[selectedColorIdx] || product.colors[0];
  const isWishlisted = wishlistIds.includes(product.id);
  const related = PRODUCTS.filter(
    (p) => p.id !== product.id && p.department === product.department
  ).slice(0, 4);

  const handleSelectColor = (idx) => {
    setSelectedColorIdx(idx);
    if (product.colors[idx]?.image) {
      setActiveImage(product.colors[idx].image);
    }
  };

  const handleAddToCart = () => {
    dispatch(
      addToCart({
        product,
        color: activeColor,
        size: selectedSize,
        quantity,
      })
    );
    setAddedFeedback(true);
    dispatch(
      showToast({
        message: `Added ${quantity}× ${product.name} (${selectedSize}) to bag`,
      })
    );
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    dispatch(
      addToCart({
        product,
        color: activeColor,
        size: selectedSize,
        quantity,
      })
    );
    navigate('/checkout');
  };

  const galleryImages = Array.from(
    new Set([activeColor?.image || product.image, ...product.gallery])
  );

  const currentImgIdx = Math.max(0, galleryImages.indexOf(activeImage));
  const stepGallery = (dir) => {
    const next = (currentImgIdx + dir + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[next]);
  };

  const accordionSections = [
    {
      id: 'details',
      title: 'Product Information & Care',
      content: (
        <>
          <p className="text-xs font-medium text-[#777777]">
            {product.gsm} · {product.composition} · Fit: {product.fit}
          </p>
          <ul className="mt-3.5 space-y-2 text-sm text-[#444444]">
            {product.details.map((detail) => (
              <li key={detail} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111111]" />
                {detail}
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-[#E5E5E5] pt-3 text-xs text-[#777777]">
            Care: Machine wash cold inside out with similar colors. Do not
            bleach. Lay flat to dry to preserve fabric density and fit.
          </p>
        </>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping & Delivery',
      content: (
        <ul className="space-y-2 text-sm text-[#444444]">
          <li>• Orders ship within 24–48 business hours from our studio.</li>
          <li>• Complimentary express shipping on orders over $120 ($12 flat rate below).</li>
          <li>• Standard delivery takes 3–5 business days with full tracking.</li>
          <li>• Express international shipping arrives in 5–8 business days.</li>
        </ul>
      ),
    },
    {
      id: 'returns',
      title: 'Returns & Size Exchanges',
      content: (
        <ul className="space-y-2 text-sm text-[#444444]">
          <li>• Unworn items with studio tags may be returned within 30 days.</li>
          <li>• Free instant size exchanges using our prepaid return label.</li>
          <li>• Refunds are processed back to your original payment method in 3–5 days.</li>
        </ul>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-24 sm:pt-32">
      <div className="container-editorial">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-3 text-xs font-medium text-[#777777]">
          <Link
            to={`/${product.department}`}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#111111]"
          >
            <ArrowLeft size={14} />
            {product.department === 'tees' ? 'Tees' : 'Hoodies'}
          </Link>
          <span>/</span>
          <span className="text-[#111111]">{product.name}</span>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Gallery */}
          <div className="lg:col-span-7">
            <div className="group relative aspect-[4/5] overflow-hidden rounded-[22px] border border-[#E5E5E5] bg-[#EAE8E2]">
              <motion.img
                key={activeImage}
                src={activeImage || product.image}
                alt={product.name}
                initial={{ opacity: 0.72 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="h-full w-full object-cover object-center"
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepGallery(-1)}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111111] shadow-soft backdrop-blur-sm transition-all hover:bg-[#111111] hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepGallery(1)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111111] shadow-soft backdrop-blur-sm transition-all hover:bg-[#111111] hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            <div className="mt-4 grid grid-cols-4 gap-3 sm:gap-4">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`aspect-[4/5] overflow-hidden rounded-xl border transition-all ${
                    activeImage === img
                      ? 'border-[#111111] ring-1 ring-[#111111]'
                      : 'border-[#E5E5E5] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Details & Purchase */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="flex items-center justify-between gap-4">
                <span className="label-eyebrow">{product.category}</span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                  <Star size={13} fill="currentColor" />
                  <span>{product.rating.toFixed(1)}</span>
                  <span className="font-normal text-[#777777]">
                    ({product.reviewCount})
                  </span>
                </div>
              </div>

              <h1 className="mt-2.5 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-bold text-[#111111]">
                  {formatPrice(product.price)}
                </span>
                {product.compareAtPrice && (
                  <span className="text-base text-[#777777] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
                <span className="ml-auto text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
                  {product.stock > 10 ? 'In Stock' : `Only ${product.stock} left`}
                </span>
              </div>

              <p className="mt-6 text-sm leading-relaxed text-[#555555] sm:text-[15px]">
                {product.description}
              </p>

              {/* Color Selector */}
              <div className="mt-8">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#777777]">
                    Color
                  </span>
                  <span className="font-semibold text-[#111111]">
                    {activeColor.name}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  {product.colors.map((color, idx) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => handleSelectColor(idx)}
                      aria-label={`Select color ${color.name}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                        idx === selectedColorIdx
                          ? 'ring-2 ring-[#111111] ring-offset-2 ring-offset-[#F5F4F0]'
                          : 'hover:scale-105'
                      }`}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-black/15"
                        style={{ backgroundColor: color.hex }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selector */}
              <div className="mt-8">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#777777]">
                    Size — <strong className="text-[#111111]">{selectedSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#111111] underline underline-offset-4 transition-opacity hover:opacity-65"
                  >
                    <Ruler size={13} />
                    Size Guide
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-6 gap-2">
                  {SIZES.map((size) => {
                    const available = product.sizes.includes(size);
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!available}
                        onClick={() => setSelectedSize(size)}
                        className={`rounded-xl border py-3 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                            : available
                            ? 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                            : 'cursor-not-allowed border-[#E5E5E5] bg-[#EAE8E2]/60 text-[#A3A3A3] line-through'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="mt-6 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#777777]">
                  Quantity
                </span>
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  max={Math.min(10, product.stock)}
                />
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-col gap-3">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="btn-primary flex-1 py-4"
                  >
                    {addedFeedback ? (
                      <>
                        <Check size={16} />
                        Added to Bag
                      </>
                    ) : (
                      `Add to Bag — ${formatPrice(product.price * quantity)}`
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(toggleWishlist(product.id));
                      dispatch(
                        showToast({
                          message: isWishlisted
                            ? 'Removed from wishlist'
                            : 'Saved to wishlist',
                        })
                      );
                    }}
                    aria-label="Toggle wishlist"
                    className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isWishlisted
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#111111] bg-transparent text-[#111111] hover:bg-[#111111] hover:text-white'
                    }`}
                  >
                    <Heart
                      size={18}
                      fill={isWishlisted ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="btn-secondary w-full py-4"
                >
                  Buy Now
                </button>
              </div>

              {/* Product Info & Shipping Accordions */}
              <div className="mt-9 divide-y divide-[#E5E5E5] overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white">
                {accordionSections.map((section) => {
                  const isOpen = openAccordion === section.id;
                  return (
                    <div key={section.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenAccordion(isOpen ? null : section.id)
                        }
                        className="flex w-full items-center justify-between px-6 py-4 text-left text-xs font-bold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span>{section.title}</span>
                        <ChevronDown
                          size={16}
                          className={`transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-5">{section.content}</div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Service Guarantees */}
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                {[
                  { icon: Truck, label: 'Free ship $120+' },
                  { icon: RefreshCcw, label: '30-day returns' },
                  { icon: ShieldCheck, label: 'Secure checkout' },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-[#E5E5E5] bg-white px-2 py-3.5"
                  >
                    <Icon size={16} className="mx-auto text-[#111111]" />
                    <p className="mt-1.5 text-[11px] font-semibold text-[#555555]">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-24 border-t border-[#E5E5E5] pt-16">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <p className="label-eyebrow">Complete the Uniform</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                  You May Also Like
                </h2>
              </div>
              <Link
                to={`/${product.department}`}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] hover:opacity-65"
              >
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, idx) => (
                <ProductCard key={item.id} product={item} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        department={product.department}
      />
    </div>
  );
}
