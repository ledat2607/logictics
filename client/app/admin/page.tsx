import React from "react";
import Link from "next/link";
import { ArrowRight, Package, Users, ShieldCheck } from "lucide-react";

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/70 px-3 py-1 text-xs font-semibold text-blue-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          Giai đoạn 2 • Bước 1
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Trung tâm quản lý hệ thống Logistics
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-2xl">
          Khung quản trị đã sẵn sàng. Tiếp theo mình sẽ nối dữ liệu thật cho
          quản lý đơn vận chuyển và quản lý người dùng/tài khoản.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/admin/orders"
          className="group rounded-3xl border border-slate-200/80 bg-white p-6 hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Package className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Quản lý Đơn vận chuyển
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Xem danh sách đơn, lọc trạng thái giao hàng/COD và cập nhật tiến
              độ xử lý.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600">
            <span>Đi tới phân hệ đơn hàng</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        <Link
          href="/admin/users"
          className="group rounded-3xl border border-slate-200/80 bg-white p-6 hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Quản lý Người dùng & Tài khoản
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Tra cứu người dùng, sổ địa chỉ, tài khoản nhận COD và điểm/bậc
              thành viên.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
            <span>Đi tới phân hệ người dùng</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>
    </div>
  );
}
