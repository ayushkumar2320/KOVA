import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, LogOut, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { selectCartCount } from '../store/cartSlice';
import { selectWishlistIds } from '../store/wishlistSlice';
import { logoutUser, selectCurrentUser } from '../store/authSlice';
import { setSearchOpen, showToast } from '../store/uiSlice';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop All', to: '/shop' },
  { label: 'Tees', to: '/tees' },
  { label: 'Hoodies', to: '/hoodies' },
];

function getRoleMenuLinks(role) {
  if (role === 'admin') {
    return [
      { label: 'Admin Dashboard', to: '/admin' },
      { label: 'Manage Sellers', to: '/admin/sellers' },
      { label: 'Manage Products', to: '/admin/products' },
      { label: 'Manage Orders', to: '/admin/orders' },
      { label: 'Manage Customers', to: '/admin/customers' },
      { label: 'Categories', to: '/admin/categories' },
    ];
  }
  if (role === 'seller') {
    return [
      { label: 'Seller Dashboard', to: '/seller' },
      { label: 'My Products', to: '/seller/products' },
      { label: 'Add Product', to: '/seller/products/new' },
      { label: 'Seller Orders', to: '/seller/orders' },
      { label: 'Seller Settings', to: '/seller/settings' },
      { label: 'My Account', to: '/profile' },
    ];
  }
  return [
    { label: 'My Account', to: '/profile' },
    { label: 'My Orders', to: '/orders' },
    { label: 'Wishlist', to: '/wishlist' },
    { label: 'Cart', to: '/cart' },
    { label: 'Become a Seller', to: '/seller/apply' },
  ];
}

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const cartCount = useSelector(selectCartCount);
  const wishlistCount = useSelector(selectWishlistIds).length;
  const user = useSelector(selectCurrentUser);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountMenuRef = useRef(null);

  const isHome = location.pathname === '/';
  const roleLinks = user ? getRoleMenuLinks(user.role) : [];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [accountOpen]);

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await dispatch(logoutUser());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/', { replace: true });
  };

  const solidHeader = scrolled || !isHome || mobileOpen;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          solidHeader
            ? 'border-b border-[#E5E5E5] bg-[#F5F4F0]/90 backdrop-blur-md'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="container-editorial flex h-16 items-center justify-between sm:h-20">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="rounded-full p-2 text-[#111111] transition-colors hover:bg-black/5 md:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link
              to="/"
              className="text-xl font-extrabold tracking-[-0.06em] text-[#111111] transition-colors sm:text-2xl"
            >
              KOVA<span className="align-top text-[10px] font-semibold">®</span>
            </Link>
          </div>

          {/* Center: Minimal Navigation Links */}
          <nav className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `relative text-[12px] font-semibold uppercase tracking-[0.14em] text-[#111111] transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute -bottom-1.5 left-0 right-0 h-[1.5px] bg-[#111111]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right: Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => dispatch(setSearchOpen(true))}
              aria-label="Search products"
              className="rounded-full p-2.5 text-[#111111] transition-colors hover:bg-black/5"
            >
              <Search size={18} strokeWidth={1.75} />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative rounded-full p-2.5 text-[#111111] transition-colors hover:bg-black/5"
            >
              <Heart size={18} strokeWidth={1.75} />
              {wishlistCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#111111] px-1 text-[9px] font-bold text-[#F5F4F0]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping bag"
              className="relative rounded-full p-2.5 text-[#111111] transition-colors hover:bg-black/5"
            >
              <ShoppingBag size={18} strokeWidth={1.75} />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#111111] px-1 text-[9px] font-bold text-[#F5F4F0]">
                  {cartCount}
                </span>
              )}
            </Link>

            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-label={user ? 'Account menu' : 'Sign in options'}
                aria-expanded={accountOpen}
                className="relative rounded-full p-2.5 text-[#111111] transition-colors hover:bg-black/5"
              >
                <User size={18} strokeWidth={1.75} />
                {user && (
                  <span className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-600" />
                )}
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white py-2 shadow-soft"
                  >
                    {user ? (
                      <>
                        <div className="border-b border-[#E5E5E5] px-4 py-2.5">
                          <p className="truncate text-xs font-bold text-[#111111]">
                            {user.name}
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
                            {user.role === 'admin'
                              ? 'Admin'
                              : user.role === 'seller'
                                ? 'Approved Seller'
                                : 'Customer'}
                          </p>
                        </div>

                        <div className="py-1">
                          {roleLinks.map((item) => (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setAccountOpen(false)}
                              className="block px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F4F0]"
                            >
                              {item.label}
                            </Link>
                          ))}
                        </div>

                        <div className="border-t border-[#E5E5E5] pt-1">
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                          >
                            <LogOut size={13} />
                            Logout
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="border-b border-[#E5E5E5] px-4 py-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
                            Sign In As
                          </p>
                        </div>
                        <div className="py-1">
                          <Link
                            to="/login?role=customer"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F4F0]"
                          >
                            Customer Login
                          </Link>
                          <Link
                            to="/login?role=seller"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F4F0]"
                          >
                            Seller Login
                          </Link>
                          <Link
                            to="/admin/login"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F4F0]"
                          >
                            Admin Login
                          </Link>
                        </div>
                        <div className="border-t border-[#E5E5E5] pt-1">
                          <Link
                            to="/register"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#F5F4F0]"
                          >
                            Create Account
                          </Link>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-x-0 top-16 z-30 border-b border-[#E5E5E5] bg-[#F5F4F0] px-6 py-8 shadow-soft md:hidden"
          >
            <nav className="flex flex-col gap-5">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `text-2xl font-bold tracking-[-0.03em] ${
                      isActive ? 'text-[#111111]' : 'text-[#777777]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-4 flex flex-col gap-3 border-t border-[#E5E5E5] pt-5 text-sm font-medium text-[#777777]">
                {user ? (
                  <>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#111111]">
                      {user.name} ({user.role})
                    </p>
                    {roleLinks.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="hover:text-[#111111]"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex items-center gap-2 text-left font-semibold text-red-700 hover:opacity-80"
                    >
                      <LogOut size={14} />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/orders" className="hover:text-[#111111]">
                      My Orders
                    </Link>
                    <Link to="/wishlist" className="hover:text-[#111111]">
                      Wishlist ({wishlistCount})
                    </Link>
                    <Link to="/login?role=customer" className="hover:text-[#111111]">
                      Customer Login
                    </Link>
                    <Link to="/login?role=seller" className="hover:text-[#111111]">
                      Seller Login
                    </Link>
                    <Link to="/admin/login" className="hover:text-[#111111]">
                      Admin Login
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
