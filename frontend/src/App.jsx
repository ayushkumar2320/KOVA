import { lazy, Suspense, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SearchOverlay from './components/SearchOverlay';
import Toast from './components/Toast';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import SellerProtectedRoute from './components/SellerProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { setUnauthorizedHandler } from './services/api';
import {
  clearAuth,
  fetchProfile,
  initializeAuth,
  selectAuthInitialized,
  selectCurrentUser,
  selectUserProfile,
  setSessionUser,
} from './store/authSlice';
import { resetCartOnLogout, syncCartOnLogin } from './store/cartSlice';
import { clearSellerState } from './store/sellerSlice';
import {
  resetWishlistOnLogout,
  syncWishlistOnLogin,
} from './store/wishlistSlice';

import HomePage from './pages/HomePage';

const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const SellerApplyPage = lazy(() => import('./pages/seller/SellerApplyPage'));
const SellerApplicationStatusPage = lazy(() =>
  import('./pages/seller/SellerApplicationStatusPage')
);
const SellerDashboardLayout = lazy(() => import('./components/SellerDashboardLayout'));
const SellerDashboardPage = lazy(() => import('./pages/seller/SellerDashboardPage'));
const SellerProductsPage = lazy(() => import('./pages/seller/SellerProductsPage'));
const SellerNewProductPage = lazy(() => import('./pages/seller/SellerNewProductPage'));
const SellerEditProductPage = lazy(() => import('./pages/seller/SellerEditProductPage'));
const SellerOrdersPage = lazy(() => import('./pages/seller/SellerOrdersPage'));
const SellerSettingsPage = lazy(() => import('./pages/seller/SellerSettingsPage'));

const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminSellersPage = lazy(() => import('./pages/admin/AdminSellersPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F5F4F0] text-xs uppercase tracking-[0.2em] text-[#777777]">
      Loading...
    </div>
  );
}

function AdminRouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0] text-xs uppercase tracking-[0.2em] text-[#777777]">
      Loading Admin Console...
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const isSellerWorkspace =
    location.pathname === '/seller' ||
    (location.pathname.startsWith('/seller/') &&
      !location.pathname.startsWith('/seller/apply') &&
      !location.pathname.startsWith('/seller/application'));
  const isAdminWorkspace =
    location.pathname === '/admin' ||
    (location.pathname.startsWith('/admin/') &&
      location.pathname !== '/admin/login');
  const hideStorefrontChrome = isSellerWorkspace || isAdminWorkspace;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4F0] text-[#111111]">
      {!hideStorefrontChrome && <Navbar />}
      {!hideStorefrontChrome && <SearchOverlay />}
      <Toast />

      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<CatalogPage key="all" department="all" />} />
          <Route path="/tees" element={<CatalogPage key="tees" department="tees" />} />
          <Route
            path="/hoodies"
            element={<CatalogPage key="hoodies" department="hoodies" />}
          />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Customer Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/seller/apply" element={<SellerApplyPage />} />
            <Route
              path="/seller/application"
              element={<SellerApplicationStatusPage />}
            />
          </Route>

          {/* Approved Seller Dashboard Routes */}
          <Route element={<SellerProtectedRoute />}>
            <Route path="/seller" element={<SellerDashboardLayout />}>
              <Route index element={<SellerDashboardPage />} />
              <Route path="products" element={<SellerProductsPage />} />
              <Route path="products/new" element={<SellerNewProductPage />} />
              <Route path="products/:id/edit" element={<SellerEditProductPage />} />
              <Route path="orders" element={<SellerOrdersPage />} />
              <Route path="settings" element={<SellerSettingsPage />} />
            </Route>
          </Route>

          {/* KOVA Admin Dashboard Routes */}
          <Route element={<AdminProtectedRoute />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminRouteFallback />}>
                  <AdminLayout />
                </Suspense>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="sellers" element={<AdminSellersPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
        </Routes>
        </Suspense>
      </main>

      {!hideStorefrontChrome && <Footer />}
    </div>
  );
}

export default function App() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const profile = useSelector(selectUserProfile);
  const authInitialized = useSelector(selectAuthInitialized);
  const syncedUserIdRef = useRef(null);

  useEffect(() => {
    if (!authInitialized) return;
    if (user?.id && profile?.id) {
      if (syncedUserIdRef.current !== user.id) {
        syncedUserIdRef.current = user.id;
        dispatch(syncCartOnLogin());
        dispatch(syncWishlistOnLogin());
      }
    } else if (!user?.id && syncedUserIdRef.current !== null) {
      syncedUserIdRef.current = null;
      dispatch(resetCartOnLogout());
      dispatch(resetWishlistOnLogout());
      dispatch(clearSellerState());
    }
  }, [dispatch, authInitialized, user?.id, profile?.id]);

  useEffect(() => {
    dispatch(initializeAuth());

    let handlingUnauthorized = false;
    setUnauthorizedHandler(() => {
      if (handlingUnauthorized) return;
      handlingUnauthorized = true;
      if (supabase) {
        supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      }
      dispatch(clearAuth());
      dispatch(clearSellerState());
      setTimeout(() => {
        handlingUnauthorized = false;
      }, 1500);
    });

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        setUnauthorizedHandler(null);
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') {
        return;
      }
      if (event === 'SIGNED_OUT') {
        dispatch(clearAuth());
        return;
      }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        if (session?.user) {
          dispatch(setSessionUser(session.user));
          dispatch(fetchProfile());
        }
        return;
      }
      if (event === 'TOKEN_REFRESHED' && session?.user) {
        dispatch(setSessionUser(session.user));
      }
    });

    return () => {
      subscription.unsubscribe();
      setUnauthorizedHandler(null);
    };
  }, [dispatch]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppShell />
    </BrowserRouter>
  );
}
