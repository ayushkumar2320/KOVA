import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  size = 'md',
}) {
  const isCompact = size === 'sm';

  return (
    <div
      className={`inline-flex items-center rounded-full border border-[#E5E5E5] bg-[#F5F4F0] ${
        isCompact ? 'h-9' : 'h-12'
      }`}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={`flex h-full items-center justify-center rounded-l-full text-[#111111] transition-opacity hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-30 ${
          isCompact ? 'px-2.5' : 'px-4'
        }`}
      >
        <Minus size={isCompact ? 13 : 15} />
      </button>

      <span
        className={`text-center font-bold text-[#111111] ${
          isCompact ? 'w-7 text-xs' : 'w-9 text-sm'
        }`}
      >
        {value}
      </span>

      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={`flex h-full items-center justify-center rounded-r-full text-[#111111] transition-opacity hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-30 ${
          isCompact ? 'px-2.5' : 'px-4'
        }`}
      >
        <Plus size={isCompact ? 13 : 15} />
      </button>
    </div>
  );
}
