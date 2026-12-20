import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { selectSearchOpen, setSearchOpen } from '../store/uiSlice';
import {
  searchProducts,
  selectSearchError,
  selectSearchLoading,
  selectSearchResults,
  selectSearchTotal,
} from '../store/productSlice';
import { formatPrice } from '../utils/productAdapter';

const QUICK_TERMS = ['Oversized', 'Hoodie', 'Graphic', 'Bone', 'Obsidian', 'Basic'];

export default function SearchOverlay() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isOpen = useSelector(selectSearchOpen);
  const results = useSelector(selectSearchResults);
  const total = useSelector(selectSearchTotal);
  const loading = useSelector(selectSearchLoading);
  const error = useSelector(selectSearchError);

  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    dispatch(setSearchOpen(false));
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const delay = query.trim() ? 300 : 0;
    const timer = setTimeout(() => {
      dispatch(searchProducts(query));
    }, delay);
    return () => clearTimeout(timer);
  }, [dispatch, isOpen, query]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) dispatch(setSearchOpen(false));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm"
          onClick={() => dispatch(setSearchOpen(false))}
        >
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full border-b border-[#E5E5E5] bg-[#F5F4F0] pb-10 pt-6 shadow-hover"
          >
            <div className="container-editorial">
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-4 border-b border-[#111111] pb-4"
              >
                <Search size={22} strokeWidth={1.6} className="text-[#777777]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search heavyweight tees, hoodies, colors..."
                  className="w-full bg-transparent text-lg font-medium text-[#111111] placeholder-[#777777] outline-none sm:text-2xl"
                />
                <button
                  type="button"
                  onClick={() => dispatch(setSearchOpen(false))}
                  aria-label="Close search"
                  className="rounded-full p-2 text-[#111111] transition-colors hover:bg-black/5"
                >
                  <X size={20} />
                </button>
              </form>

              {/* Quick Suggestions */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#777777]">
                  Popular:
                </span>
                {QUICK_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111]"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Results */}
              <div className="mt-8">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <p className="label-eyebrow">
                    {loading
                      ? 'Searching...'
                      : query.trim()
                      ? `${total} Result${total === 1 ? '' : 's'}`
                      : 'Featured Pieces'}
                  </p>
                  {query.trim() && results.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:opacity-65"
                    >
                      View all results
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>

                {error ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 py-10 text-center">
                    <p className="text-sm font-medium text-red-700">{error}</p>
                    <button
                      type="button"
                      onClick={() => dispatch(searchProducts(query))}
                      className="btn-secondary mt-4"
                    >
                      Retry Search
                    </button>
                  </div>
                ) : loading && results.length === 0 ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="animate-pulse rounded-2xl border border-[#E5E5E5] bg-white p-3"
                      >
                        <div className="aspect-[4/5] rounded-xl bg-[#EAE8E2]" />
                        <div className="mt-3 h-3 w-1/2 rounded bg-[#EAE8E2]" />
                        <div className="mt-2 h-4 w-3/4 rounded bg-[#EAE8E2]" />
                      </div>
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E5E5] bg-white py-12 text-center">
                    <p className="text-base font-medium text-[#111111]">
                      No garments match “{query}”
                    </p>
                    <p className="mt-1 text-sm text-[#777777]">
                      Try searching for oversized, graphic, tee, or hoodie.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {results.slice(0, 4).map((product) => (
                      <Link
                        key={product.id}
                        to={`/product/${product.slug}`}
                        onClick={() => dispatch(setSearchOpen(false))}
                        className="group rounded-2xl border border-[#E5E5E5] bg-white p-3 transition-shadow duration-300 hover:shadow-soft"
                      >
                        <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#EAE8E2]">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-[#777777]">{product.category}</p>
                            <h4 className="mt-0.5 text-sm font-semibold text-[#111111]">
                              {product.name}
                            </h4>
                          </div>
                          <ArrowUpRight
                            size={15}
                            className="mt-1 shrink-0 text-[#777777] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111111]"
                          />
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-[#111111]">
                          {formatPrice(product.price)}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
