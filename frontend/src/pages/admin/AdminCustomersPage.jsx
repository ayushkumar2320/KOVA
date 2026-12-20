import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { adminApi } from '../../services/api';

const ROLE_BADGE = {
  admin: 'border-[#111111] bg-[#111111] text-[#F5F4F0]',
  seller: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  customer: 'border-[#E5E5E5] bg-[#F5F4F0] text-[#555555]',
};

export default function AdminCustomersPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await adminApi.listUsers({ page, page_size: 20 });
      setUsers(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total ?? 0));
      setTotalPages(Math.max(1, Number(data?.total_pages ?? 1)));
    } catch {
      setError('Could not load registered accounts.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Accounts</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Customers & Users ({total})
        </h1>
      </div>

      {error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadUsers}
            className="btn-secondary mt-4"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-[18px] border border-[#E5E5E5] bg-white"
            />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E5E5] bg-white py-16 text-center">
          <Users size={28} className="mx-auto text-[#777777]" />
          <h2 className="mt-4 text-lg font-bold">No users found</h2>
        </div>
      ) : (
        <>
          <div className="divide-y divide-[#E5E5E5] overflow-hidden rounded-[20px] border border-[#E5E5E5] bg-white">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#111111]">
                    {u.full_name || 'KOVA Member'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#777777]">
                    Joined:{' '}
                    {u.created_at
                      ? new Date(u.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '—'}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                    ROLE_BADGE[u.role] || ROLE_BADGE.customer
                  }`}
                >
                  {u.role}
                </span>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <span className="px-3 text-xs font-semibold text-[#777777]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
