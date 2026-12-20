import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectAuthInitialized, selectCurrentUser } from '../store/authSlice';

export default function AdminProtectedRoute({ children }) {
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const authInitialized = useSelector(selectAuthInitialized);

  if (!authInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0]">
        <div className="text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#777777]">
            Verifying Admin Access
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}
