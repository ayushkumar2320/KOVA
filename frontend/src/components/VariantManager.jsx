import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Trash2 } from 'lucide-react';
import { sellerApi } from '../services/api';
import { showToast } from '../store/uiSlice';
import { SIZES } from '../utils/productAdapter';

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function VariantManager({ productId }) {
  const dispatch = useDispatch();
  const [variants, setVariants] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [newColor, setNewColor] = useState('');
  const [newSize, setNewSize] = useState('M');
  const [newStock, setNewStock] = useState('10');
  const [adding, setAdding] = useState(false);

  const loadVariants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await sellerApi.listVariants(productId);
      const list = Array.isArray(data) ? data : [];
      setVariants(list);
      const drafts = {};
      list.forEach((v) => {
        drafts[v.id] = String(v.stock ?? 0);
      });
      setStockDrafts(drafts);
    } catch (err) {
      setError(extractErr(err, 'Could not load variants.'));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadVariants();
  }, [loadVariants]);

  const handleAddVariant = async (e) => {
    e.preventDefault();
    setError('');
    const color = newColor.trim();
    const stockNum = Number(newStock);
    if (!color) {
      setError('Color name is required.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setError('Stock must be a non-negative whole number.');
      return;
    }

    setAdding(true);
    try {
      const { data } = await sellerApi.addVariant(productId, {
        color,
        size: newSize,
        stock: stockNum,
      });
      setVariants((prev) => [...prev, data]);
      setStockDrafts((prev) => ({ ...prev, [data.id]: String(data.stock) }));
      setNewColor('');
      setNewStock('10');
      dispatch(showToast({ message: `Added ${color} (${newSize}) variant` }));
    } catch (err) {
      setError(extractErr(err, 'Could not add variant.'));
    } finally {
      setAdding(false);
    }
  };

  const handleSaveStock = async (variant) => {
    setError('');
    const parsed = Number(stockDrafts[variant.id]);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setError('Stock must be 0 or greater.');
      return;
    }
    setBusyId(variant.id);
    try {
      const { data } = await sellerApi.updateVariant(productId, variant.id, {
        stock: parsed,
      });
      setVariants((prev) => prev.map((v) => (v.id === variant.id ? data : v)));
      setStockDrafts((prev) => ({ ...prev, [variant.id]: String(data.stock) }));
      dispatch(showToast({ message: `Updated ${variant.color} (${variant.size}) stock` }));
    } catch (err) {
      setError(extractErr(err, 'Could not update variant stock.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteVariant = async (variant) => {
    setError('');
    setBusyId(variant.id);
    try {
      await sellerApi.deleteVariant(productId, variant.id);
      setVariants((prev) => prev.filter((v) => v.id !== variant.id));
      dispatch(showToast({ message: `Removed ${variant.color} (${variant.size})` }));
    } catch (err) {
      setError(extractErr(err, 'Could not delete variant.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="label-eyebrow">Inventory</p>
          <h2 className="mt-1 text-lg font-extrabold tracking-[-0.02em]">
            Variants & Stock
          </h2>
        </div>
        <span className="text-xs font-semibold text-[#777777]">
          Total Stock: {variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)}
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Add Variant Form */}
      <form
        onSubmit={handleAddVariant}
        className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
            Color
          </label>
          <input
            type="text"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            placeholder="Obsidian"
            className="input-editorial py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
            Size
          </label>
          <select
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            className="input-editorial py-2.5 text-xs"
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
            Stock
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            className="input-editorial py-2.5 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="btn-primary py-2.5 text-[11px]"
        >
          <Plus size={14} />
          {adding ? 'Adding...' : 'Add Variant'}
        </button>
      </form>

      {/* Variants List */}
      {loading ? (
        <div className="mt-5 space-y-2">
          <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
          <div className="h-12 animate-pulse rounded-xl bg-[#EAE8E2]" />
        </div>
      ) : variants.length === 0 ? (
        <p className="mt-5 text-sm text-[#777777]">
          No variants added yet. Add at least one color and size combination above.
        </p>
      ) : (
        <div className="mt-5 divide-y divide-[#E5E5E5] rounded-2xl border border-[#E5E5E5]">
          {variants.map((variant) => {
            const isBusy = busyId === variant.id;
            const draftVal = stockDrafts[variant.id] ?? String(variant.stock);
            const dirty = Number(draftVal) !== Number(variant.stock);

            return (
              <div
                key={variant.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-[#F5F4F0] px-2.5 py-1 text-xs font-bold text-[#111111]">
                    {variant.size}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">
                      {variant.color}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        variant.stock === 0
                          ? 'text-red-600'
                          : variant.stock <= 5
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {variant.stock === 0
                        ? 'Out of stock'
                        : `${variant.stock} in stock`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={draftVal}
                    onChange={(e) =>
                      setStockDrafts((prev) => ({
                        ...prev,
                        [variant.id]: e.target.value,
                      }))
                    }
                    aria-label={`Stock for ${variant.color} ${variant.size}`}
                    className="w-20 rounded-lg border border-[#E5E5E5] bg-[#F5F4F0] px-3 py-1.5 text-xs font-bold text-[#111111] outline-none focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    disabled={isBusy || !dirty}
                    onClick={() => handleSaveStock(variant)}
                    className="rounded-full border border-[#111111] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeleteVariant(variant)}
                    aria-label={`Delete ${variant.color} ${variant.size}`}
                    className="rounded-full p-2 text-[#777777] transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
