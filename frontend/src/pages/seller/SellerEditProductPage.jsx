import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, ArrowLeft, ImagePlus, Trash2 } from 'lucide-react';
import VariantManager from '../../components/VariantManager';
import { sellerApi } from '../../services/api';
import { fetchCategories, selectCategories } from '../../store/productSlice';
import { showToast } from '../../store/uiSlice';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const APPROVAL_BADGE = {
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending_review: 'border-amber-200 bg-amber-50 text-amber-800',
  rejected: 'border-red-200 bg-red-50 text-red-700',
  draft: 'border-[#E5E5E5] bg-[#F5F4F0] text-[#555555]',
};

const APPROVAL_LABEL = {
  approved: 'Approved',
  pending_review: 'Pending Review',
  rejected: 'Rejected',
  draft: 'Draft',
};

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function SellerEditProductPage() {
  const { id } = useParams();
  const productId = Number(id);
  const dispatch = useDispatch();
  const categories = useSelector(selectCategories);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [fabric, setFabric] = useState('');
  const [fit, setFit] = useState('');
  const [isActive, setIsActive] = useState(false);

  const hydrateForm = (p) => {
    setProduct(p);
    setName(p.name || '');
    setSlug(p.slug || '');
    setCategoryId(p.category_id ? String(p.category_id) : '');
    setDescription(p.description || '');
    setPrice(p.price != null ? String(p.price) : '');
    setDiscountPrice(p.discount_price != null ? String(p.discount_price) : '');
    setFabric(p.fabric || '');
    setFit(p.fit || '');
    setIsActive(Boolean(p.is_active));
  };

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await sellerApi.getProduct(productId);
      hydrateForm(data);
    } catch (err) {
      setError(extractErr(err, 'Could not load product.'));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (categories.length === 0) {
      dispatch(fetchCategories());
    }
    loadProduct();
  }, [dispatch, categories.length, loadProduct]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    const priceNum = Number(price);
    const discountNum = discountPrice.trim() ? Number(discountPrice) : null;
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError('Price must be 0 or greater.');
      return;
    }
    if (discountNum !== null && (Number.isNaN(discountNum) || discountNum > priceNum)) {
      setError('Discount price cannot exceed price.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        category_id: categoryId ? Number(categoryId) : null,
        description: description.trim() || null,
        price: priceNum.toFixed(2),
        discount_price: discountNum !== null ? discountNum.toFixed(2) : null,
        fabric: fabric.trim() || null,
        fit: fit.trim() || null,
      };
      if (product?.approval_status === 'approved') {
        payload.is_active = isActive;
      }

      const { data: updated } = await sellerApi.updateProduct(productId, payload);
      hydrateForm(updated);
      dispatch(
        showToast({
          message:
            updated.approval_status === 'pending_review'
              ? 'Changes saved — listing returned to Pending Review'
              : 'Product updated',
        })
      );
    } catch (err) {
      setError(extractErr(err, 'Could not update product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImages = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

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

    setError('');
    setUploading(true);
    try {
      const uploadedUrls = [];
      for (let i = 0; i < picked.length; i += 1) {
        setUploadProgress(`Uploading ${i + 1} of ${picked.length}...`);
        const { data: up } = await sellerApi.uploadImage(productId, picked[i]);
        uploadedUrls.push(up.url);
      }
      const nextImages = [...(product?.images || []), ...uploadedUrls];
      const { data: updated } = await sellerApi.updateProduct(productId, {
        images: nextImages,
      });
      hydrateForm(updated);
      dispatch(showToast({ message: 'Images uploaded' }));
    } catch (err) {
      setError(extractErr(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleDeleteImage = async (imageUrl) => {
    setError('');
    try {
      const { data: updated } = await sellerApi.deleteImage(productId, imageUrl);
      hydrateForm(updated);
      dispatch(showToast({ message: 'Image removed' }));
    } catch (err) {
      setError(extractErr(err, 'Could not delete image.'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse rounded bg-[#EAE8E2]" />
        <div className="h-64 animate-pulse rounded-[20px] bg-white" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rounded-[20px] border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-medium text-red-700">
          {error || 'Product not found.'}
        </p>
        <Link to="/seller/products" className="btn-secondary mt-4">
          Back to Products
        </Link>
      </div>
    );
  }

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
            <p className="label-eyebrow">Edit Listing</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
              {product.name}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${
                APPROVAL_BADGE[product.approval_status] || APPROVAL_BADGE.draft
              }`}
            >
              {APPROVAL_LABEL[product.approval_status] || product.approval_status}
            </span>
            <span
              className={`rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${
                product.is_active
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#E5E5E5] bg-white text-[#777777]'
              }`}
            >
              {product.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* Re-approval warning */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs text-amber-900">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <p>
          Significant edits (name, slug, category, description, price, discount
          price, fabric, fit, or images) automatically return an approved
          listing to <strong>Pending Review</strong> and deactivate it until
          re-approved by an admin.
        </p>
      </div>

      {product.approval_status === 'rejected' && product.rejection_reason && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-xs text-red-800">
          <strong className="uppercase tracking-[0.1em]">Rejection Reason: </strong>
          {product.rejection_reason}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Details Form */}
      <form
        onSubmit={handleSave}
        className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8"
      >
        <h2 className="text-lg font-extrabold tracking-[-0.02em]">
          Listing Information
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
              onChange={(e) => setName(e.target.value)}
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
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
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
              className="input-editorial resize-none"
            />
          </div>
          {product.approval_status === 'approved' && (
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                Listing is active on public storefront
              </label>
            </div>
          )}
        </div>

        <button type="submit" disabled={saving} className="btn-primary mt-6">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Images Section */}
      <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label-eyebrow">Media</p>
            <h2 className="mt-1 text-lg font-extrabold tracking-[-0.02em]">
              Product Images
            </h2>
          </div>
          <label className="btn-secondary cursor-pointer px-5 py-2.5">
            <ImagePlus size={15} />
            {uploading ? uploadProgress || 'Uploading...' : 'Upload Image'}
            <input
              type="file"
              multiple
              disabled={uploading}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUploadImages}
              className="hidden"
            />
          </label>
        </div>

        {(product.images || []).length === 0 ? (
          <p className="mt-5 text-sm text-[#777777]">
            No images uploaded yet. Upload JPEG, PNG, or WebP images (max 5 MB).
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {product.images.map((imgUrl, idx) => (
              <div
                key={`${imgUrl}-${idx}`}
                className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-[#E5E5E5] bg-[#EAE8E2]"
              >
                <img
                  src={imgUrl}
                  alt={`${product.name} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteImage(imgUrl)}
                  aria-label="Delete image"
                  className="absolute right-2 top-2 rounded-full bg-white/90 p-2 text-[#111111] shadow-soft transition-colors hover:bg-red-600 hover:text-white"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Variant & Stock Manager */}
      <VariantManager productId={productId} />
    </div>
  );
}
