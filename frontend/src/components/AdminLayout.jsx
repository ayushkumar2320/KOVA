import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Settings,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { logoutUser, selectCurrentUser } from '../store/authSlice';
import { clearSellerState } from '../store/sellerSlice';
import { showToast } from '../store/uiSlice';

const ADMIN_LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Sellers', to: '/admin/sellers', icon: Store, end: true },
  { label: 'Products', to: '/admin/products', icon: PackageCheck, end: true },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag, end: true },
  { label: 'Customers', to: '/admin/customers', icon: Users, end: true },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree, end: true },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: true },
];

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearSellerState());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/', { replace: true });
  };

  const sidebarContent = (onItemClick) => (
    <div className="flex h-full flex-col justify-between p-6">
      <div>
        <Link
          to="/"
          onClick={onItemClick}
          className="text-2xl font-extrabold tracking-[-0.06em] text-[#111111]"
        >
          KOVA<span className="align-top text-[10px] font-semibold">®</span>
        </Link>
        <p className="label-eyebrow mt-2">Admin Console</p>

        <nav className="mt-8 space-y-1">
          {ADMIN_LINKS.map(({ label, to, icon: Icon, end }) => (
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
          <span>View Storefront</span>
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
        {sidebarContent(undefined)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-72 border-r border-[#E5E5E5] bg-white shadow-soft"
          >
            {sidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E5E5] bg-white/95 px-5 backdrop-blur-md sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle admin menu"
              className="rounded-full p-2 text-[#111111] hover:bg-black/5 lg:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#777777]">
              Marketplace Administration
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#111111]">
                {user?.full_name || user?.name || 'Admin'}
              </p>
              <p className="text-[11px] text-[#777777]">{user?.email}</p>
            </div>
            <span className="rounded-full border border-[#111111] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#111111]">
              Admin
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-[#E5E5E5] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#555555] transition-colors hover:border-[#111111] hover:text-[#111111]"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
