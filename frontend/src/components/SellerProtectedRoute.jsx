import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectAuthInitialized, selectCurrentUser } from '../store/authSlice';
import {
  fetchSellerProfile,
  selectSellerChecked,
  selectSellerLoading,
  selectSellerProfile,
} from '../store/sellerSlice';

export default function SellerProtectedRoute({ children }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const authInitialized = useSelector(selectAuthInitialized);
  const sellerProfile = useSelector(selectSellerProfile);
  const sellerChecked = useSelector(selectSellerChecked);
  const sellerLoading = useSelector(selectSellerLoading);

  useEffect(() => {
    if (authInitialized && user && !sellerChecked && !sellerLoading) {
      dispatch(fetchSellerProfile());
    }
  }, [dispatch, authInitialized, user, sellerChecked, sellerLoading]);

  if (!authInitialized || (user && !sellerChecked)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0]">
        <div className="text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#777777]">
            Verifying Seller Access
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!sellerProfile) {
    return <Navigate to="/seller/apply" replace />;
  }

  if (sellerProfile.status !== 'approved' || user.role !== 'seller') {
    return <Navigate to="/seller/application" replace />;
  }

  return children || <Outlet />;
}
