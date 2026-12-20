import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, ImagePlus, Upload, X } from 'lucide-react';
import { sellerApi } from '../../services/api';
import { fetchCategories, selectCategories } from '../../store/productSlice';
import { showToast } from '../../store/uiSlice';
import { SIZES } from '../../utils/productAdapter';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(val) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function SellerNewProductPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const categories = useSelector(selectCategories);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [fabric, setFabric] = useState('');
  const [fit, setFit] = useState('');

  // Optional initial variant
  const [initColor, setInitColor] = useState('Obsidian');
  const [initSize, setInitSize] = useState('M');
  const [initStock, setInitStock] = useState('10');

  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (categories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, categories.length]);

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(String(categories[0].id));
    }
  }, [categories, categoryId]);

  const handleFilePick = (e) => {
    setError('');
    const picked = Array.from(e.target.files || []);
    for (const f of picked) {
      if (!ALLOWED_TYPES.includes(f.type)) {
        setError(`Unsupported image type (${f.name}). Allowed: JPEG, PNG, WebP.`);
        return;
      }
      if (f.size > MAX_BYTES) {
        setError(`"${f.name}" exceeds the 5 MB limit.`);
        return;
      }
    }
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = '';
  };

  const handleRemoveFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim().toLowerCase();
    const priceNum = Number(price);
    const discountNum = discountPrice.trim() ? Number(discountPrice) : null;
    const stockNum = Number(initStock);

    if (trimmedName.length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (!SLUG_REGEX.test(trimmedSlug) || trimmedSlug.length < 2) {
      setError('Slug must use lowercase letters, numbers, and hyphens only.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError('Price must be 0 or greater.');
      return;
    }
    if (discountNum !== null) {
      if (Number.isNaN(discountNum) || discountNum < 0) {
        setError('Discount price must be 0 or greater.');
        return;
      }
      if (discountNum > priceNum) {
        setError('Discount price cannot exceed price.');
        return;
      }
    }
    if (initColor.trim() && (!Number.isInteger(stockNum) || stockNum < 0)) {
      setError('Initial variant stock must be a non-negative integer.');
      return;
    }

    setSubmitting(true);
    setUploadStatus('');
    try {
      const payload = {
        name: trimmedName,
        slug: trimmedSlug,
        category_id: categoryId ? Number(categoryId) : null,
        description: description.trim() || null,
        price: priceNum.toFixed(2),
        discount_price: discountNum !== null ? discountNum.toFixed(2) : null,
        fabric: fabric.trim() || null,
        fit: fit.trim() || null,
        images: [],
        variants: initColor.trim()
          ? [
              {
                color: initColor.trim(),
                size: initSize,
                stock: stockNum,
              },
            ]
          : [],
      };

      const { data: created } = await sellerApi.createProduct(payload);

      if (files.length > 0) {
        const uploadedUrls = [];
        for (let i = 0; i < files.length; i += 1) {
          const f = files[i];
          setUploadStatus(`Uploading image ${i + 1} of ${files.length}...`);
          const { data: up } = await sellerApi.uploadImage(
            created.id,
            f,
            (evt) => {
              if (evt.total) {
                const pct = Math.round((evt.loaded / evt.total) * 100);
                setUploadStatus(
                  `Uploading image ${i + 1} of ${files.length} (${pct}%)...`
                );
              }
            }
          );
          uploadedUrls.push(up.url);
        }
        setUploadStatus('Linking uploaded images...');
        await sellerApi.updateProduct(created.id, { images: uploadedUrls });
      }

      dispatch(
        showToast({ message: 'Product submitted for admin review (Pending Review)' })
      );
      navigate(`/seller/products/${created.id}/edit`, { replace: true });
    } catch (err) {
      setError(extractErr(err, 'Could not create product.'));
    } finally {
      setSubmitting(false);
      setUploadStatus('');
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <Link
          to="/seller/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#777777] hover:text-[#111111]"
        >
          <ArrowLeft size={14} />
          Back to Products
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label-eyebrow">New Listing</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
              Add Product
            </h1>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-800">
            Starts as Pending Review
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-[-0.02em]">
            Product Details
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Product Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Monolith 300 Oversized Tee"
                className="input-editorial"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="monolith-300-oversized-tee"
                className="input-editorial"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-editorial"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Price (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="68.00"
                  className="input-editorial"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                  Discount Price
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Optional"
                  className="input-editorial"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Fabric
              </label>
              <input
                type="text"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="100% Organic Cotton (300 GSM)"
                className="input-editorial"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Fit
              </label>
              <input
                type="text"
                value={fit}
                onChange={(e) => setFit(e.target.value)}
                placeholder="Boxy Oversized"
                className="input-editorial"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe silhouette, fabric weight, and construction..."
                className="input-editorial resize-none"
              />
            </div>
          </div>
        </section>

        {/* Initial Variant */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-[-0.02em]">
            Initial Variant
          </h2>
          <p className="mt-1 text-xs text-[#777777]">
            You can add more colors and sizes after creating the listing.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Color
              </label>
              <input
                type="text"
                value={initColor}
                onChange={(e) => setInitColor(e.target.value)}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Size
              </label>
              <select
                value={initSize}
                onChange={(e) => setInitSize(e.target.value)}
                className="input-editorial"
              >
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                Stock
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={initStock}
                onChange={(e) => setInitStock(e.target.value)}
                className="input-editorial"
              />
            </div>
          </div>
        </section>

        {/* Product Images */}
        <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                Product Images
              </h2>
              <p className="mt-1 text-xs text-[#777777]">
                JPEG, PNG, or WebP · Max 5 MB per image.
              </p>
            </div>
            <label className="btn-secondary cursor-pointer px-5 py-2.5">
              <ImagePlus size={15} />
              Select Images
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>

          {files.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="relative rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    aria-label={`Remove ${f.name}`}
                    className="absolute right-2 top-2 rounded-full bg-white p-1 text-[#111111] shadow-soft hover:bg-red-50 hover:text-red-700"
                  >
                    <X size={12} />
                  </button>
                  <Upload size={16} className="text-[#777777]" />
                  <p className="mt-2 truncate font-semibold text-[#111111]">
                    {f.name}
                  </p>
                  <p className="text-[11px] text-[#777777]">
                    {(f.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#777777]">
            {uploadStatus ||
              'Listings remain inactive until approved by KOVA® Admin.'}
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary px-9 py-4"
          >
            {submitting ? 'Submitting...' : 'Submit for Review'}
          </button>
        </div>
      </form>
    </div>
  );
}
