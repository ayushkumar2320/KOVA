import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { clearToast, selectToast } from '../store/uiSlice';

export default function Toast() {
  const dispatch = useDispatch();
  const toast = useSelector(selectToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dispatch(clearToast()), 2800);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50 flex justify-end">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-[#111111] px-5 py-3 text-xs font-semibold tracking-[0.04em] text-[#F5F4F0] shadow-hover"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
              <Check size={12} strokeWidth={2.5} />
            </span>
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
