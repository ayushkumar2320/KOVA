import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { CheckCircle2, Package } from 'lucide-react';
import { selectOrders } from '../store/authSlice';

const STATUS_STYLE = {
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Processing: 'bg-amber-50 text-amber-700 border-amber-200',
  Shipped: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function OrdersPage() {
  const location = useLocation();
  const orders = useSelector(selectOrders);
  const newOrderId = location.state?.newOrderId;

  return (
    <div className="min-h-screen bg-[#F5F4F0] pb-24 pt-28 sm:pt-36">
      <div className="container-editorial max-w-5xl">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="label-eyebrow">Order History</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            My Orders
          </h1>
        </div>

        {newOrderId && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>
              Thank you — order <strong>{newOrderId}</strong> has been confirmed
              and is being prepared at our studio.
            </span>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center rounded-[20px] border border-[#E5E5E5] bg-white py-20 text-center">
            <Package size={28} className="text-[#777777]" />
            <h2 className="mt-4 text-xl font-bold">No orders yet</h2>
            <p className="mt-1 text-sm text-[#777777]">
              When you place an order, it will appear here with live status.
            </p>
            <Link to="/shop" className="btn-primary mt-6">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="overflow-hidden rounded-[20px] border border-[#E5E5E5] bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] bg-[#FAF9F6] px-6 py-4">
                  <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                    <div>
                      <span className="block uppercase tracking-[0.12em] text-[#777777]">
                        Order
                      </span>
                      <span className="font-bold text-[#111111]">{order.id}</span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-[0.12em] text-[#777777]">
                        Date
                      </span>
                      <span className="font-semibold text-[#111111]">
                        {order.date}
                      </span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-[0.12em] text-[#777777]">
                        Total
                      </span>
                      <span className="font-bold text-[#111111]">
                        ${Number(order.total).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${
                      STATUS_STYLE[order.status] ||
                      'border-[#E5E5E5] bg-white text-[#111111]'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="divide-y divide-[#E5E5E5] px-6">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}-${item.productId}-${idx}`}
                      className="flex items-center gap-4 py-4"
                    >
                      <Link
                        to={`/product/${item.slug}`}
                        className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EAE8E2]"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/product/${item.slug}`}
                          className="text-sm font-bold text-[#111111] hover:opacity-70"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-1 text-xs text-[#777777]">
                          {item.colorName} · Size {item.size} · Qty{' '}
                          {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#111111]">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] bg-[#FAF9F6] px-6 py-3 text-xs text-[#777777]">
                  <span>
                    Ship to: {order.shippingAddress?.fullName},{' '}
                    {order.shippingAddress?.city}
                  </span>
                  <span>{order.paymentMethod}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
