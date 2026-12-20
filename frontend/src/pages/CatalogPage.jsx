import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import {
  fetchCatalogProducts,
  fetchCategories,
  selectCatalogError,
  selectCatalogItems,
  selectCatalogLoading,
  selectCatalogTotal,
  selectCatalogTotalPages,
  selectCategories,
} from '../store/productSlice';
import {
  deriveDepartment,
  getColorHex,
  PRICE_RANGES,
  SIZES,
} from '../utils/productAdapter';

const FALLBACK_COLORS = ['Obsidian', 'Bone', 'Charcoal', 'Sage', 'Graphite', 'Mocha'];

const SORT_MAP = {
  newest: 'newest',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  'name-asc': 'name_asc',
};

export default function CatalogPage({ department = 'all' }) {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSort = searchParams.get('sort') === 'new' ? 'newest' : 'newest';
  const urlQuery = searchParams.get('q') || '';

  const categories = useSelector(selectCategories);
  const catalogItems = useSelector(selectCatalogItems);
  const catalogTotal = useSelector(selectCatalogTotal);
  const catalogTotalPages = useSelector(selectCatalogTotalPages);
  const catalogLoading = useSelector(selectCatalogLoading);
  const catalogError = useSelector(selectCatalogError);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(urlQuery.trim());
  const [sortBy, setSortBy] = useState(initialSort);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchQuery(urlQuery);
    setDebouncedSearch(urlQuery.trim());
    setPage(1);
  }, [urlQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (categories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, categories.length]);

  useEffect(() => {
    setSelectedCategory('all');
    setPage(1);
  }, [department]);

  const meta = {
    all: {
      eyebrow: 'Complete Archive',
      title: 'Shop All',
      subtitle:
        'Heavyweight T-shirts and sculpted hoodies crafted in monochrome tones and engineered for daily rotation.',
    },
    tees: {
      eyebrow: '240–280 GSM Organic Cotton',
      title: 'Tees',
      subtitle:
        'Drop-shoulder oversized cuts, refined regular fits, and restrained monochrome graphic tees.',
    },
    hoodies: {
      eyebrow: '420–480 GSM Brushed Fleece',
      title: 'Hoodies',
      subtitle:
        'Self-standing double-layer hoods, dense loopback warmth, and minimal architectural prints.',
    },
  }[department];

  const availableCategories = useMemo(() => {
    const scoped =
      department === 'all'
        ? categories
        : categories.filter((cat) => deriveDepartment(cat) === department);
    return [{ slug: 'all', name: 'All' }, ...scoped];
  }, [categories, department]);

  const isDepartmentScopedAll =
    department !== 'all' && selectedCategory === 'all';

  const loadProducts = useCallback(() => {
    const range = PRICE_RANGES.find((r) => r.id === selectedPrice);
    const params = {
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      search: debouncedSearch || undefined,
      size: selectedSize || undefined,
      color: selectedColor || undefined,
      min_price:
        range && range.id !== 'all' && range.min !== null ? range.min : undefined,
      max_price:
        range && range.id !== 'all' && range.max !== null ? range.max : undefined,
      sort: SORT_MAP[sortBy] || 'newest',
      page: isDepartmentScopedAll ? 1 : page,
      page_size: isDepartmentScopedAll ? 50 : 12,
    };
    dispatch(fetchCatalogProducts(params));
  }, [
    dispatch,
    selectedCategory,
    debouncedSearch,
    selectedSize,
    selectedColor,
    selectedPrice,
    sortBy,
    isDepartmentScopedAll,
    page,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const displayedProducts = useMemo(() => {
    if (!isDepartmentScopedAll) return catalogItems;
    return catalogItems.filter((p) => p.department === department);
  }, [catalogItems, isDepartmentScopedAll, department]);

  const totalCount = isDepartmentScopedAll
    ? displayedProducts.length
    : catalogTotal;
  const totalPages = isDepartmentScopedAll ? 1 : Math.max(1, catalogTotalPages);

  const availableColors = useMemo(() => {
    const map = new Map();
    displayedProducts.forEach((product) => {
      (product.colors || []).forEach((color) => {
        if (!map.has(color.name)) {
          map.set(color.name, color);
        }
      });
    });
    if (map.size === 0) {
      FALLBACK_COLORS.forEach((name) => {
        map.set(name, { name, hex: getColorHex(name) });
      });
    } else if (selectedColor && !map.has(selectedColor)) {
      map.set(selectedColor, {
        name: selectedColor,
        hex: getColorHex(selectedColor),
      });
    }
    return Array.from(map.values());
  }, [displayedProducts, selectedColor]);

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (selectedPrice !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSize(null);
    setSelectedColor(null);
    setSelectedPrice('all');
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(1);
    if (searchParams.has('q')) {
      const next = new URLSearchParams(searchParams);
      next.delete('q');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set('q', value);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E5E5E5] pb-10 lg:flex-row lg:items-end">
          <div>
            <p className="label-eyebrow">{meta.eyebrow}</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] text-[#111111] sm:text-6xl">
              {meta.title}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#777777] sm:text-base">
              {meta.subtitle}
            </p>
          </div>

          {/* Inline Catalog Search */}
          <div className="relative w-full lg:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#777777]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search name or category..."
              aria-label="Search products"
              className="input-editorial rounded-full py-3 pl-11 pr-10 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#777777] hover:bg-black/5 hover:text-[#111111]"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills + Filter Toggle + Sort */}
        <div className="flex flex-col justify-between gap-4 py-7 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {availableCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setPage(1);
                  }}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.06em] transition-all duration-200 ${
                    active
                      ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                      : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-[#777777]">
              {totalCount} {totalCount === 1 ? 'piece' : 'pieces'}
            </span>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                  : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F5F4F0] px-1 text-[10px] font-bold text-[#111111]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="relative flex items-center rounded-full border border-[#E5E5E5] bg-white px-4 py-2">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="bg-transparent pr-1 text-xs font-semibold text-[#111111] outline-none"
              >
                <option value="newest">Sort: Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Collapsible Multi-Facet Filter Panel */}
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mb-8 rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-7">
                <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
                  {/* Size Filter */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#777777]">
                      Size
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {SIZES.map((size) => {
                        const active = selectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => {
                              setSelectedSize(active ? null : size);
                              setPage(1);
                            }}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                              active
                                ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                                : 'border-[#E5E5E5] bg-[#F5F4F0] text-[#111111] hover:border-[#111111]'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Filter */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#777777]">
                      Color
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {availableColors.map((color) => {
                        const active = selectedColor === color.name;
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => {
                              setSelectedColor(active ? null : color.name);
                              setPage(1);
                            }}
                            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                                : 'border-[#E5E5E5] bg-[#F5F4F0] text-[#111111] hover:border-[#111111]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-black/20"
                              style={{ backgroundColor: color.hex }}
                            />
                            {color.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price Filter */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#777777]">
                      Price Range
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {PRICE_RANGES.map((range) => {
                        const active = selectedPrice === range.id;
                        return (
                          <button
                            key={range.id}
                            type="button"
                            onClick={() => {
                              setSelectedPrice(range.id);
                              setPage(1);
                            }}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                                : 'border-[#E5E5E5] bg-[#F5F4F0] text-[#111111] hover:border-[#111111]'
                            }`}
                          >
                            {range.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <div className="mt-6 flex justify-end border-t border-[#E5E5E5] pt-4">
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] underline underline-offset-4 hover:opacity-65"
                    >
                      Clear All Filters
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Filter Pills (shown when panel is collapsed) */}
        {!filtersOpen && activeFilterCount > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {selectedSize && (
              <button
                type="button"
                onClick={() => setSelectedSize(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-semibold text-[#111111]"
              >
                Size: {selectedSize}
                <X size={12} />
              </button>
            )}
            {selectedColor && (
              <button
                type="button"
                onClick={() => setSelectedColor(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-semibold text-[#111111]"
              >
                Color: {selectedColor}
                <X size={12} />
              </button>
            )}
            {selectedPrice !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedPrice('all')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-semibold text-[#111111]"
              >
                {PRICE_RANGES.find((r) => r.id === selectedPrice)?.label}
                <X size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-1 text-xs font-semibold text-[#777777] underline underline-offset-4 hover:text-[#111111]"
            >
              Reset all
            </button>
          </div>
        )}

        {/* Product Grid */}
        {catalogError ? (
          <div className="rounded-[20px] border border-red-200 bg-red-50 py-16 text-center">
            <p className="text-base font-semibold text-red-700">
              {catalogError}
            </p>
            <button
              type="button"
              onClick={loadProducts}
              className="btn-secondary mt-5"
            >
              Retry
            </button>
          </div>
        ) : catalogLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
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
        ) : displayedProducts.length === 0 ? (
          <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-20 text-center">
            <p className="text-lg font-semibold text-[#111111]">
              No pieces match your current filters.
            </p>
            <p className="mt-1 text-sm text-[#777777]">
              Try clearing a filter or broadening your search query.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn-secondary mt-5"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                        pageNum === page
                          ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                          : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
