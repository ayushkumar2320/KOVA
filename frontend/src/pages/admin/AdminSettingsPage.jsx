import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { logoutUser, selectCurrentUser } from '../../store/authSlice';
import { clearSellerState } from '../../store/sellerSlice';
import { showToast } from '../../store/uiSlice';

export default function AdminSettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearSellerState());
    dispatch(showToast({ message: 'Signed out' }));
    navigate('/', { replace: true });
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Admin Settings
        </h1>
      </div>

      <div className="rounded-[20px] border border-[#E5E5E5] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#111111] text-[#F5F4F0]">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#111111]">
              {user?.full_name || user?.name || 'KOVA Administrator'}
            </h2>
            <p className="text-xs text-[#777777]">{user?.email}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E5E5] bg-[#FAF9F6] p-5 text-xs sm:grid-cols-2">
          <div>
            <span className="uppercase tracking-[0.12em] text-[#777777]">
              Account ID
            </span>
            <p className="mt-1 break-all font-mono text-[#111111]">
              {user?.id}
            </p>
          </div>
          <div>
            <span className="uppercase tracking-[0.12em] text-[#777777]">
              Assigned Role
            </span>
            <p className="mt-1 font-bold uppercase text-[#111111]">
              {user?.role} (Immutable)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary mt-6"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
