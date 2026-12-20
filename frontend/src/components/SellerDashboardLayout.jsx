import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusSquare,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { logoutUser } from '../store/authSlice';
import { clearSellerState, selectSellerProfile } from '../store/sellerSlice';
import { showToast } from '../store/uiSlice';

const SIDEBAR_LINKS = [
  { label: 'Overview', to: '/seller', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/seller/products', icon: Package, end: true },
  { label: 'Add Product', to: '/seller/products/new', icon: PlusSquare, end: true },
  { label: 'Orders', to: '/seller/orders', icon: ShoppingBag, end: true },
  { label: 'Store Settings', to: '/seller/settings', icon: Settings, end: true },
];

export default function SellerDashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const seller = useSelector(selectSellerProfile);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearSellerState());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/', { replace: true });
  };

  const navContent = (onItemClick) => (
    <div className="flex h-full flex-col justify-between p-6">
      <div>
        <Link
          to="/"
          onClick={onItemClick}
          className="text-2xl font-extrabold tracking-[-0.06em] text-[#111111]"
        >
          KOVA<span className="align-top text-[10px] font-semibold">®</span>
        </Link>
        <p className="label-eyebrow mt-2">Seller Studio</p>
        {seller?.store_name && (
          <p className="mt-1 truncate text-sm font-bold text-[#111111]">
            {seller.store_name}
          </p>
        )}

        <nav className="mt-8 space-y-1.5">
          {SIDEBAR_LINKS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onItemClick}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  isActive
                    ? 'bg-[#111111] text-[#F5F4F0]'
                    : 'text-[#555555] hover:bg-[#F5F4F0] hover:text-[#111111]'
                }`
              }
            >
              <Icon size={16} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#E5E5E5] pt-5">
        <Link
          to="/"
          onClick={onItemClick}
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] transition-colors hover:bg-[#F5F4F0] hover:text-[#111111]"
        >
          <ExternalLink size={15} />
          <span>View Store</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-[#555555] transition-colors hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#111111] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E5E5E5] bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent(undefined)}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E5E5] bg-white/95 px-5 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle seller menu"
            className="rounded-full p-2 text-[#111111] hover:bg-black/5"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div>
            <span className="text-lg font-extrabold tracking-[-0.05em]">
              KOVA®
            </span>
            <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#777777]">
              Seller
            </span>
          </div>
        </div>
        <Link
          to="/"
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777] hover:text-[#111111]"
        >
          Storefront
        </Link>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-72 border-r border-[#E5E5E5] bg-white shadow-soft"
            >
              {navContent(() => setMobileOpen(false))}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
