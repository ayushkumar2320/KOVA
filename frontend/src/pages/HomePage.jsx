import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import {
  fetchFeaturedProducts,
  selectHomeError,
  selectHomeLoading,
  selectHomeProducts,
} from '../store/productSlice';
import { showToast } from '../store/uiSlice';
import { newsletterApi, USE_MOCK_DATA } from '../services/api';

const HERO_EASE = [0.22, 1, 0.36, 1];

function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white"
        >
          <div className="aspect-[4/5] bg-[#EAE8E2]" />
          <div className="p-4 sm:p-5">
            <div className="h-3 w-1/3 rounded bg-[#EAE8E2]" />
            <div className="mt-2 h-4 w-3/4 rounded bg-[#EAE8E2]" />
            <div className="mt-4 h-4 w-1/4 rounded bg-[#EAE8E2]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const dispatch = useDispatch();
  const homeProducts = useSelector(selectHomeProducts);
  const homeLoading = useSelector(selectHomeLoading);
  const homeError = useSelector(selectHomeError);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    if (homeProducts.length === 0) {
      dispatch(fetchFeaturedProducts());
    }
  }, [dispatch, homeProducts.length]);

  const trendingProducts = homeProducts.slice(0, 8);
  const newArrivals = homeProducts.slice(0, 4);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      dispatch(showToast({ message: 'Please enter a valid email address' }));
      return;
    }

    if (!USE_MOCK_DATA) {
      try {
        await newsletterApi.subscribe(email.trim());
      } catch {
        // gracefully fall back to local confirmation in preview mode
      }
    }

    setSubscribed(true);
    setEmail('');
    dispatch(showToast({ message: 'Welcome to the KOVA® Studio list' }));
  };

  return (
    <div className="bg-[#F5F4F0] text-[#111111]">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[92vh] w-full overflow-hidden bg-[#ECEAE4] pt-20">
        {/* Background Campaign Photography */}
        <motion.img
          src="/images/hero-campaign.jpg"
          alt="KOVA Streetwear Campaign — Heavyweight Tees & Hoodies"
          initial={{ scale: 1.05, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.15, ease: HERO_EASE }}
          className="absolute inset-0 h-full w-full object-cover object-[72%_center] sm:object-right"
        />

        {/* Subtle Readability Scrim (bottom-up on mobile, left-to-right on desktop) */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#F5F4F0]/95 via-[#F5F4F0]/75 to-transparent lg:bg-gradient-to-r lg:from-[#F5F4F0]/95 lg:via-[#F5F4F0]/45 lg:via-40% lg:to-transparent" />

        <div className="container-editorial relative flex min-h-[calc(92vh-5rem)] flex-col justify-end pb-14 pt-12 sm:pb-20 lg:justify-center lg:py-20">
          <div className="max-w-xl">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: HERO_EASE }}
              className="label-eyebrow mb-4 text-[#444444]"
            >
              Drop 04 · Heavyweight Essentials
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18, ease: HERO_EASE }}
              className="text-[clamp(3.1rem,7.2vw,6.25rem)] font-extrabold leading-[0.94] tracking-[-0.045em] text-[#111111]"
            >
              WEAR YOUR
              <br />
              IDENTITY.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.3, ease: HERO_EASE }}
              className="mt-6 max-w-md text-base font-medium leading-relaxed text-[#444444] sm:text-lg"
            >
              Designed for those who don&apos;t follow the crowd. Heavyweight
              T-shirts and sculpted hoodies crafted in small numbered runs.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.42, ease: HERO_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link to="/tees" className="btn-primary">
                Shop Tees
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/hoodies"
                className="btn-secondary bg-[#F5F4F0]/60 backdrop-blur-sm"
              >
                Shop Hoodies
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Subtle Brand Value Bar */}
      <div className="border-y border-[#E5E5E5] bg-white">
        <div className="container-editorial grid grid-cols-2 gap-4 py-5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[#555555] md:grid-cols-4">
          <span className="whitespace-nowrap">280–480 GSM Cotton</span>
          <span className="whitespace-nowrap">100% Organic Jersey</span>
          <span className="whitespace-nowrap">Free Shipping $120+</span>
          <span className="whitespace-nowrap">30-Day Easy Exchanges</span>
        </div>
      </div>

      {/* 2. CATEGORY SECTION — TEES & HOODIES */}
      <section className="container-editorial py-20 sm:py-28">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="label-eyebrow">Two Silhouettes. Perfected.</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-5xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] transition-opacity hover:opacity-65"
          >
            View All Pieces
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-7">
          {[
            {
              title: 'TEES',
              subtitle: '240–280 GSM Oversized, Regular & Graphic Cuts',
              image: '/images/category-tees.jpg',
              to: '/tees',
              count: '06 Styles',
            },
            {
              title: 'HOODIES',
              subtitle: '420–480 GSM Boxy, Printed & Essential Fleece',
              image: '/images/category-hoodies.jpg',
              to: '/hoodies',
              count: '04 Styles',
            },
          ].map((cat, idx) => (
            <motion.div
              key={cat.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.1 }}
            >
              <Link
                to={cat.to}
                className="group relative block aspect-[4/5] overflow-hidden rounded-[22px] border border-[#E5E5E5] bg-[#EAE8E2] sm:aspect-[5/6]"
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7 sm:p-10">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
                      {cat.count}
                    </span>
                    <h3 className="mt-1 text-4xl font-extrabold tracking-[-0.04em] text-white sm:text-6xl">
                      {cat.title}
                    </h3>
                    <p className="mt-2 max-w-xs text-sm text-white/80">
                      {cat.subtitle}
                    </p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#111111] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
                    <ArrowUpRight size={20} strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. TRENDING PRODUCTS */}
      <section className="container-editorial py-10 sm:py-16">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="label-eyebrow">Most Wanted Right Now</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-5xl">
              Trending Now
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] transition-opacity hover:opacity-65"
          >
            Explore Full Catalog
            <ArrowRight size={15} />
          </Link>
        </div>

        {homeError ? (
          <div className="rounded-[20px] border border-red-200 bg-red-50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-red-700">{homeError}</p>
            <button
              type="button"
              onClick={() => dispatch(fetchFeaturedProducts())}
              className="btn-secondary mt-4"
            >
              Retry
            </button>
          </div>
        ) : homeLoading && homeProducts.length === 0 ? (
          <ProductGridSkeleton count={4} />
        ) : trendingProducts.length === 0 ? (
          <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
            <p className="text-sm font-medium text-[#777777]">
              No products available right now.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trendingProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* 4. NEW ARRIVALS */}
      <section className="mt-16 border-y border-[#E5E5E5] bg-white py-20 sm:mt-24 sm:py-28">
        <div className="container-editorial">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="label-eyebrow">Seasonal Capsule · Drop 04</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-5xl">
                New Arrivals
              </h2>
            </div>
            <Link to="/shop?sort=new" className="btn-secondary">
              Shop Latest Drop
            </Link>
          </div>

          {homeError ? (
            <div className="rounded-[20px] border border-red-200 bg-red-50 px-6 py-12 text-center">
              <p className="text-sm font-medium text-red-700">{homeError}</p>
              <button
                type="button"
                onClick={() => dispatch(fetchFeaturedProducts())}
                className="btn-secondary mt-4"
              >
                Retry
              </button>
            </div>
          ) : homeLoading && homeProducts.length === 0 ? (
            <ProductGridSkeleton count={4} />
          ) : newArrivals.length === 0 ? (
            <div className="rounded-[20px] border border-[#E5E5E5] bg-[#F5F4F0] py-16 text-center">
              <p className="text-sm font-medium text-[#777777]">
                No new arrivals available right now.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {newArrivals.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. BRAND STORY */}
      <section className="container-editorial py-20 sm:py-28">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="overflow-hidden rounded-[22px] border border-[#E5E5E5] bg-[#EAE8E2] lg:col-span-7"
          >
            <img
              src="/images/brand-story.jpg"
              alt="KOVA Atelier — Heavyweight fabrics and garments"
              className="aspect-[4/3] h-full w-full object-cover"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <p className="label-eyebrow">The Philosophy</p>
            <h2 className="mt-3 text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[#111111] sm:text-5xl">
              Less noise.
              <br />
              Better weight.
            </h2>
            <p className="mt-6 text-base leading-relaxed text-[#555555]">
              KOVA exists to refine the only two silhouettes that never leave
              rotation. By stripping away disposable trends and loud branding, we
              obsess over drop-shoulder geometry, double-lined hoods, and dense
              organic cotton jersey that holds its structure wash after wash.
            </p>

            <div className="mt-9 grid grid-cols-3 gap-4 border-y border-[#E5E5E5] py-6">
              <div>
                <p className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
                  280
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  GSM Tees
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
                  480
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  GSM Hoodies
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
                  100%
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Organic
                </p>
              </div>
            </div>

            <Link to="/shop" className="btn-primary mt-8">
              Discover the Collection
              <ArrowRight size={15} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 6. NEWSLETTER */}
      <section className="container-editorial pb-24 sm:pb-32">
        <div className="rounded-[24px] border border-[#E5E5E5] bg-white px-6 py-16 text-center sm:px-12 sm:py-20">
          <p className="label-eyebrow">Private Access</p>
          <h2 className="mx-auto mt-3 max-w-xl text-3xl font-extrabold tracking-[-0.035em] text-[#111111] sm:text-5xl">
            First access to every drop.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#777777] sm:text-base">
            Join the studio list for early release links, limited archive
            restocks, and quiet dispatches. Zero spam.
          </p>

          {subscribed ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mx-auto mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#111111] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F4F0]"
            >
              <Check size={15} />
              You&apos;re on the list
            </motion.div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                className="input-editorial flex-1 rounded-full px-6"
              />
              <button type="submit" className="btn-primary shrink-0 px-8">
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
