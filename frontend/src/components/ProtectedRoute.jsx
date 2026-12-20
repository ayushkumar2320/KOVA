import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectAuthInitialized, selectCurrentUser } from '../store/authSlice';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const initialized = useSelector(selectAuthInitialized);

  if (!initialized) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#F5F4F0] pt-20">
        <div className="text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#111111] border-t-transparent" />
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#777777]">
            Restoring Session
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}
