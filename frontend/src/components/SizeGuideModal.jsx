import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SIZE_GUIDES } from '../data/products';

export default function SizeGuideModal({ open, onClose, department = 'tees' }) {
  const [unit, setUnit] = useState('in');
  const guide = SIZE_GUIDES[department] || SIZE_GUIDES.tees;

  const formatVal = (inches) =>
    unit === 'in' ? `${inches}"` : `${Math.round(inches * 2.54)} cm`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-[22px] border border-[#E5E5E5] bg-[#F5F4F0] text-[#111111] shadow-hover"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] bg-white px-6 py-5 sm:px-8">
              <div>
                <p className="label-eyebrow">KOVA® Fit Reference</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">
                  {guide.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close size guide"
                className="rounded-full p-2 text-[#111111] transition-colors hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-md text-xs leading-relaxed text-[#555555]">
                  {guide.note}
                </p>

                {/* Unit toggle */}
                <div className="inline-flex rounded-full border border-[#E5E5E5] bg-white p-1">
                  {['in', 'cm'].map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                        unit === u
                          ? 'bg-[#111111] text-[#F5F4F0]'
                          : 'text-[#777777] hover:text-[#111111]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              {/* Measurements Table */}
              <div className="overflow-x-auto rounded-2xl border border-[#E5E5E5] bg-white">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E5E5] bg-[#FAF9F6] text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777]">
                      <th className="px-5 py-3.5">Size</th>
                      <th className="px-5 py-3.5">Chest</th>
                      <th className="px-5 py-3.5">Length</th>
                      <th className="px-5 py-3.5">Shoulder</th>
                      {guide.hasSleeve && <th className="px-5 py-3.5">Sleeve</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5]">
                    {guide.rows.map((row) => (
                      <tr key={row.size} className="transition-colors hover:bg-[#FAF9F6]">
                        <td className="px-5 py-3.5 font-bold text-[#111111]">
                          {row.size}
                        </td>
                        <td className="px-5 py-3.5 text-[#444444]">
                          {formatVal(row.chest)}
                        </td>
                        <td className="px-5 py-3.5 text-[#444444]">
                          {formatVal(row.length)}
                        </td>
                        <td className="px-5 py-3.5 text-[#444444]">
                          {formatVal(row.shoulder)}
                        </td>
                        {guide.hasSleeve && (
                          <td className="px-5 py-3.5 text-[#444444]">
                            {formatVal(row.sleeve)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="btn-primary mt-6 w-full"
              >
                Got It
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
