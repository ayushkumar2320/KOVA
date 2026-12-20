import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Instagram, X, Youtube, Twitter } from 'lucide-react';

const POLICY_DOCS = {
  about: {
    title: 'About KOVA®',
    body: [
      'Founded on a quiet obsession with silhouette, fabric weight, and longevity, KOVA focuses exclusively on two foundational garments: heavyweight T-shirts and sculpted hoodies.',
      'Rather than chasing weekly micro-trends, every release is milled from 240–480 GSM organic cotton in small numbered batches — designed to look sharper and feel richer years into your wardrobe.',
    ],
  },
  contact: {
    title: 'Contact Studio',
    body: [
      'Client Care: support@kovastudio.com',
      'Press & Collaborations: studio@kovastudio.com',
      'Flagship Showroom: 14 Mercer Street, New York, NY 10013 — Tue to Sun, 11:00–19:00 EST.',
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Orders ship within 24–48 business hours from our fulfillment studio. Complimentary express shipping is automatically applied on orders over $120.',
      'Standard domestic delivery takes 3–5 business days. International DHL Express arrives within 5–8 business days with full tracking provided on dispatch.',
    ],
  },
  returns: {
    title: 'Return Policy',
    body: [
      'Unworn garments with original studio tags intact may be returned or exchanged within 30 days of delivery.',
      'Complimentary size exchanges are processed immediately upon scan of your prepaid return label. Refunds return to your original payment method within 3–5 business days.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'We respect your privacy and collect only the information required to process orders, tailor your account experience, and share studio releases when you opt in.',
      'Your personal data is never sold or traded to third parties. All future payment processing will operate securely via Stripe with end-to-end encryption.',
    ],
  },
};

export default function Footer() {
  const [activeDoc, setActiveDoc] = useState(null);

  return (
    <>
      <footer className="border-t border-[#E5E5E5] bg-[#111111] text-[#F5F4F0]">
        <div className="container-editorial py-16 sm:py-20">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
            {/* Brand Column */}
            <div className="md:col-span-5">
              <Link
                to="/"
                className="text-3xl font-extrabold tracking-[-0.06em] text-white"
              >
                KOVA<span className="align-top text-xs font-semibold">®</span>
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A3A3A3]">
                Minimalist streetwear focused exclusively on heavyweight T-shirts
                and hoodies. Designed for those who don&apos;t follow the crowd.
              </p>

              <div className="mt-7 flex items-center gap-3">
                {[
                  { label: 'Instagram', icon: Instagram },
                  { label: 'Twitter', icon: Twitter },
                  { label: 'YouTube', icon: Youtube },
                ].map(({ label, icon: Icon }) => (
                  <a
                    key={label}
                    href={`https://${label.toLowerCase()}.com`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#F5F4F0] transition-colors hover:border-white hover:bg-white hover:text-[#111111]"
                  >
                    <Icon size={16} strokeWidth={1.7} />
                  </a>
                ))}
              </div>
            </div>

            {/* Shop Links */}
            <div className="md:col-span-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#777777]">
                Shop
              </h4>
              <ul className="mt-5 space-y-3 text-sm text-[#D4D4D4]">
                <li>
                  <Link to="/shop" className="transition-colors hover:text-white">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link to="/tees" className="transition-colors hover:text-white">
                    Tees
                  </Link>
                </li>
                <li>
                  <Link to="/hoodies" className="transition-colors hover:text-white">
                    Hoodies
                  </Link>
                </li>
                <li>
                  <Link
                    to="/shop?sort=new"
                    className="transition-colors hover:text-white"
                  >
                    New Arrivals
                  </Link>
                </li>
              </ul>
            </div>

            {/* Account Links */}
            <div className="md:col-span-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#777777]">
                Account
              </h4>
              <ul className="mt-5 space-y-3 text-sm text-[#D4D4D4]">
                <li>
                  <Link to="/profile" className="transition-colors hover:text-white">
                    Profile
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="transition-colors hover:text-white">
                    My Orders
                  </Link>
                </li>
                <li>
                  <Link to="/wishlist" className="transition-colors hover:text-white">
                    Wishlist
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className="transition-colors hover:text-white">
                    Shopping Bag
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login?role=seller"
                    className="transition-colors hover:text-white"
                  >
                    Seller Login
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/login"
                    className="transition-colors hover:text-white"
                  >
                    Admin Login
                  </Link>
                </li>
              </ul>
            </div>

            {/* Brand & Legal Links */}
            <div className="md:col-span-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#777777]">
                Information
              </h4>
              <ul className="mt-5 space-y-3 text-sm text-[#D4D4D4]">
                {[
                  { key: 'about', label: 'About' },
                  { key: 'contact', label: 'Contact' },
                  { key: 'shipping', label: 'Shipping Policy' },
                  { key: 'returns', label: 'Return Policy' },
                  { key: 'privacy', label: 'Privacy Policy' },
                ].map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => setActiveDoc(item.key)}
                      className="inline-flex items-center gap-1 transition-colors hover:text-white"
                    >
                      {item.label}
                      <ArrowUpRight size={13} className="opacity-50" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#777777] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} KOVA® Studio. All rights reserved.</p>
            <p className="uppercase tracking-[0.16em]">
              Heavyweight Essentials · Engineered to Last
            </p>
          </div>
        </div>
      </footer>

      {/* Policy / Info Modal */}
      <AnimatePresence>
        {activeDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveDoc(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[20px] border border-[#E5E5E5] bg-[#F5F4F0] p-7 text-[#111111] shadow-hover sm:p-9"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="label-eyebrow">KOVA® Studio</span>
                  <h3 className="mt-1.5 text-2xl font-bold tracking-[-0.03em]">
                    {POLICY_DOCS[activeDoc].title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDoc(null)}
                  aria-label="Close modal"
                  className="rounded-full p-2 transition-colors hover:bg-black/5"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#555555]">
                {POLICY_DOCS[activeDoc].body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="btn-primary mt-8 w-full"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
