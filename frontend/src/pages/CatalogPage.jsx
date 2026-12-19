import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import {
  PRICE_RANGES,
  PRODUCTS,
  SIZES,
  SUBCATEGORIES,
} from '../data/products';

export default function CatalogPage({ department = 'all' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSort = searchParams.get('sort') === 'new' ? 'new' : 'featured';
  const urlQuery = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [sortBy, setSortBy] = useState(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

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

  const scopedProducts = useMemo(() => {
    if (department === 'all') return PRODUCTS;
    return PRODUCTS.filter((p) => p.department === department);
  }, [department]);

  const availableCategories = useMemo(() => {
    if (department === 'tees') {
      return ['All', 'Oversized Tees', 'Regular Fit Tees', 'Graphic Tees'];
    }
    if (department === 'hoodies') {
      return ['All', 'Oversized Hoodies', 'Printed Hoodies', 'Basic Hoodies'];
    }
    return ['All', ...SUBCATEGORIES];
  }, [department]);

  const availableColors = useMemo(() => {
    const map = new Map();
    scopedProducts.forEach((product) => {
      product.colors.forEach((color) => {
        if (!map.has(color.name)) {
          map.set(color.name, color);
        }
      });
    });
    return Array.from(map.values());
  }, [scopedProducts]);

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (selectedPrice !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setSelectedSize(null);
    setSelectedColor(null);
    setSelectedPrice('all');
    setSearchQuery('');
    if (searchParams.has('q')) {
      const next = new URLSearchParams(searchParams);
      next.delete('q');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set('q', value);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    let list = [...scopedProducts];

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (selectedSize) {
      list = list.filter((p) => p.sizes.includes(selectedSize));
    }

    if (selectedColor) {
      list = list.filter((p) =>
        p.colors.some((c) => c.name === selectedColor)
      );
    }

    const range = PRICE_RANGES.find((r) => r.id === selectedPrice);
    if (range && range.id !== 'all') {
      list = list.filter((p) => p.price >= range.min && p.price <= range.max);
    }

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'new') {
      list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }

    return list;
  }, [
    scopedProducts,
    searchQuery,
    selectedCategory,
    selectedSize,
    selectedColor,
    selectedPrice,
    sortBy,
  ]);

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
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.06em] transition-all duration-200 ${
                    active
                      ? 'border-[#111111] bg-[#111111] text-[#F5F4F0]'
                      : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-[#777777]">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'piece' : 'pieces'}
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
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="bg-transparent pr-1 text-xs font-semibold text-[#111111] outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="new">Sort: Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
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
                            onClick={() =>
                              setSelectedSize(active ? null : size)
                            }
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
                            onClick={() =>
                              setSelectedColor(active ? null : color.name)
                            }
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
                            onClick={() => setSelectedPrice(range.id)}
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
        {filteredProducts.length === 0 ? (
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
