export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: null, max: null },
  { id: 'under-60', label: 'Under $60', min: 0, max: 59.99 },
  { id: '60-120', label: '$60 – $120', min: 60, max: 120 },
  { id: 'over-120', label: '$120+', min: 120.01, max: null },
];

export const SIZE_GUIDES = {
  tees: {
    title: 'Tees Size Guide',
    note: 'Measured flat across the garment. For a closer regular fit on Oversized styles, size down once.',
    hasSleeve: false,
    rows: [
      { size: 'XS', chest: 20.5, length: 26.5, shoulder: 19.5 },
      { size: 'S', chest: 21.5, length: 27.5, shoulder: 20.5 },
      { size: 'M', chest: 22.5, length: 28.5, shoulder: 21.5 },
      { size: 'L', chest: 23.5, length: 29.5, shoulder: 22.5 },
      { size: 'XL', chest: 25.0, length: 30.5, shoulder: 23.5 },
      { size: 'XXL', chest: 26.5, length: 31.5, shoulder: 24.5 },
    ],
  },
  hoodies: {
    title: 'Hoodies Size Guide',
    note: 'Heavyweight fleece sits slightly boxy at the hip with generous drop-shoulder room. True to size for intended drape.',
    hasSleeve: true,
    rows: [
      { size: 'XS', chest: 22.5, length: 25.5, shoulder: 21.5, sleeve: 22.0 },
      { size: 'S', chest: 23.5, length: 26.5, shoulder: 22.5, sleeve: 22.5 },
      { size: 'M', chest: 24.5, length: 27.5, shoulder: 23.5, sleeve: 23.5 },
      { size: 'L', chest: 26.0, length: 28.5, shoulder: 24.5, sleeve: 24.0 },
      { size: 'XL', chest: 27.5, length: 29.5, shoulder: 25.5, sleeve: 24.5 },
      { size: 'XXL', chest: 29.0, length: 30.5, shoulder: 26.5, sleeve: 25.0 },
    ],
  },
};

const COLOR_HEX_MAP = {
  obsidian: '#141414',
  black: '#111111',
  bone: '#EBE7DF',
  'off-white': '#F5F4F0',
  offwhite: '#F5F4F0',
  charcoal: '#3D3E40',
  sage: '#7F8D7E',
  graphite: '#4A4B4E',
  mocha: '#4C3C34',
  ash: '#B8B6B0',
  stone: '#C5C0B6',
  slate: '#5A6065',
};

export function getColorHex(colorName) {
  if (!colorName) return '#111111';
  const normalized = String(colorName).trim().toLowerCase();
  return COLOR_HEX_MAP[normalized] || '#111111';
}

export function deriveDepartment(category) {
  const slug = String(category?.slug || '').toLowerCase();
  const name = String(category?.name || '').toLowerCase();
  if (slug.includes('tee') || name.includes('tee')) return 'tees';
  if (slug.includes('hoodie') || name.includes('hoodie')) return 'hoodies';
  return 'all';
}

export function formatPrice(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function adaptProduct(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = Number(raw.id);
  const priceNum = Number(raw.price ?? 0);
  const discountNum =
    raw.discount_price !== null && raw.discount_price !== undefined
      ? Number(raw.discount_price)
      : null;
  const effectiveNum =
    raw.effective_price !== null && raw.effective_price !== undefined
      ? Number(raw.effective_price)
      : discountNum !== null
      ? discountNum
      : priceNum;

  const gallery = Array.isArray(raw.images)
    ? raw.images.filter((img) => typeof img === 'string' && img.trim())
    : [];
  const primaryImage = gallery[0] || '';

  const variants = Array.isArray(raw.variants)
    ? raw.variants.map((v) => ({
        id: Number(v.id),
        product_id: Number(v.product_id ?? id),
        color: String(v.color || '').trim(),
        size: String(v.size || '').trim().toUpperCase(),
        stock: Number(v.stock ?? 0),
      }))
    : [];

  const colorMap = new Map();
  variants.forEach((v) => {
    if (!v.color) return;
    const key = v.color.toLowerCase();
    if (!colorMap.has(key)) {
      colorMap.set(key, {
        name: v.color,
        hex: getColorHex(v.color),
        image: primaryImage,
      });
    }
  });
  const colors = Array.from(colorMap.values());

  const sizeSet = new Set(variants.map((v) => v.size).filter(Boolean));
  const orderedSizes = SIZES.filter((s) => sizeSet.has(s));
  const extraSizes = Array.from(sizeSet).filter((s) => !SIZES.includes(s));
  const sizes = [...orderedSizes, ...extraSizes];

  const computedTotalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const totalStock =
    raw.total_stock !== null && raw.total_stock !== undefined
      ? Number(raw.total_stock)
      : computedTotalStock;

  const categoryObj = raw.category || null;
  const categoryName = categoryObj?.name || '';
  const categorySlug = categoryObj?.slug || '';

  return {
    id,
    slug: raw.slug || '',
    name: raw.name || '',
    description: raw.description || '',
    categoryId: raw.category_id ?? categoryObj?.id ?? null,
    category: categoryName,
    categorySlug,
    categoryObj,
    department: deriveDepartment(categoryObj),
    price: effectiveNum,
    originalPrice: priceNum,
    discountPrice: discountNum,
    effectivePrice: effectiveNum,
    compareAtPrice:
      discountNum !== null && discountNum < priceNum ? priceNum : null,
    fabric: raw.fabric || '',
    fit: raw.fit || '',
    image: primaryImage,
    gallery,
    colors,
    sizes,
    variants,
    totalStock,
    stock: totalStock,
    isActive: raw.is_active !== false,
    createdAt: raw.created_at || null,
  };
}

export function findVariant(product, colorName, size) {
  if (!product || !Array.isArray(product.variants)) return null;
  const targetColor = String(colorName || '').trim().toLowerCase();
  const targetSize = String(size || '').trim().toUpperCase();
  if (!targetSize) return null;

  return (
    product.variants.find((v) => {
      const colorMatches = targetColor
        ? v.color.toLowerCase() === targetColor
        : true;
      return colorMatches && v.size === targetSize;
    }) || null
  );
}

export function getVariantStock(product, colorName, size) {
  const variant = findVariant(product, colorName, size);
  return variant ? variant.stock : 0;
}
