import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { selectCartCount } from '../store/cartSlice';
import { selectWishlistIds } from '../store/wishlistSlice';
import { selectCurrentUser } from '../store/authSlice';
import { setSearchOpen } from '../store/uiSlice';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop All', to: '/shop' },
  { label: 'Tees', to: '/tees' },
  { label: 'Hoodies', to: '/hoodies' },
];

export default function Navbar() {
  const dispatch = useDispatch();
  const location = useLocation();
  const cartCount = useSelector(selectCartCount);
  const wishlistCount = useSelector(selectWishlistIds).length;
  const user = useSelector(selectCurrentUser);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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

            <Link
              to={user ? '/profile' : '/login'}
              aria-label={user ? 'Profile' : 'Sign in'}
              className="relative rounded-full p-2.5 text-[#111111] transition-colors hover:bg-black/5"
            >
              <User size={18} strokeWidth={1.75} />
              {user && (
                <span className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-600" />
              )}
            </Link>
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
                <Link to="/orders" className="hover:text-[#111111]">
                  My Orders
                </Link>
                <Link to="/wishlist" className="hover:text-[#111111]">
                  Wishlist ({wishlistCount})
                </Link>
                <Link to={user ? '/profile' : '/login'} className="hover:text-[#111111]">
                  {user ? `Account — ${user.name}` : 'Sign In / Register'}
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
