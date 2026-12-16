"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Package,
  RefreshCw,
  Search,
} from "lucide-react";
import { AdminOrder, useAdminOrder } from "@/hooks/admin/use-admin-order";
import { OrderDetailModal } from "./components/order-detail";

const STATUS_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ xử lý" },
  { key: "picking", label: "Đang lấy hàng" },
  { key: "in_transit", label: "Đang trung chuyển" },
  { key: "delivering", label: "Đang giao" },
  { key: "delivered", label: "Đã giao" },
  { key: "cancelled", label: "Đã hủy / Hoàn" },
];

interface SplitReceiveAddress {
  street: string | null;
  district: string | null;
  province: string | null;
  full: string | null;
}

function parseReceiveAddress(order: AdminOrder): SplitReceiveAddress {
  const full =
    typeof order.receiver_address_full === "string" &&
    order.receiver_address_full.trim()
      ? order.receiver_address_full.trim()
      : null;

  if (!full) {
    return {
      street: null,
      district: order.receiver_district
        ? String(order.receiver_district)
        : null,
      province: order.receiver_province
        ? String(order.receiver_province)
        : null,
      full: null,
    };
  }

  const parts = full
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const working = [...parts];
  if (working.length > 0 && /^việt nam$/i.test(working[working.length - 1])) {
    working.pop();
  }

  const province =
    (order.receiver_province ? String(order.receiver_province) : null) ||
    (working.length > 1 ? working.pop() || null : null);

  const district =
    (order.receiver_district ? String(order.receiver_district) : null) ||
    (working.length > 1 ? working.pop() || null : null);

  const street = working.length > 0 ? working.join(", ") : full;

  return { street, district, province, full };
}

function formatVND(amount: unknown) {
  const value = Number(amount || 0);
  if (Number.isNaN(value)) return "0 ₫";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);
}

function formatDateTime(raw: unknown) {
  if (!raw) return "—";
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status?: string }) {
  const key = String(status || "pending").toLowerCase();

  const styles: Record<string, { text: string; cls: string }> = {
    pending: {
      text: "Chờ xử lý",
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    },
    picking: {
      text: "Đang lấy hàng",
      cls: "bg-sky-50 text-sky-700 border-sky-200",
    },
    in_transit: {
      text: "Đang trung chuyển",
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    delivering: {
      text: "Đang giao",
      cls: "bg-blue-50 text-blue-700 border-blue-200",
    },
    delivered: {
      text: "Đã giao",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    cancelled: {
      text: "Đã hủy",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    },
    returned: {
      text: "Hoàn hàng",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    },
  };

  const current = styles[key] || {
    text: status || "Chờ xử lý",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${current.cls}`}
    >
      {current.text}
    </span>
  );
}

export default function AdminOrdersPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const {
    orders,
    pagination,
    status,
    search,
    loading,
    error,
    setStatus,
    setSearch,
    setPage,
    refetch,
  } = useAdminOrder({
    page: 1,
    limit: 15,
    status: "all",
    q: initialQuery,
  });

  const [keyword, setKeyword] = useState(initialQuery);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  useEffect(() => {
    const qParam = searchParams.get("q") || "";
    setKeyword((prev) => (prev === qParam ? prev : qParam));
    setSearch(qParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(keyword);
  };

  const handleReset = () => {
    setKeyword("");
    setSearch("");
    setStatus("all");
  };

  const getCode = (order: AdminOrder) =>
    String(order.tracking_code || order.order_code || `#${order.id}`);

  console.log(orders);
  return (
    <div className="space-y-5">
      {/* Top Summary Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Quản lý đơn vận chuyển
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Đang hiển thị{" "}
              <strong className="text-slate-800">{orders.length}</strong> /{" "}
              <strong className="text-slate-800">{pagination.total}</strong> đơn
              hàng.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Làm mới dữ liệu
        </button>
      </div>

      {/* Status Tabs & Search Box */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const isActive = status === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap gap-2 max-w-xl">
          <div className="relative flex-1 min-w-55">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã vận đơn, tên/SĐT người nhận..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none transition"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            Tìm kiếm
          </button>

          {(search || status !== "all") && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              Đặt lại
            </button>
          )}
        </form>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2.5" />
            <p className="text-sm font-medium">
              Đang tải danh sách đơn hàng...
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <AlertCircle className="w-8 h-8 text-rose-500 mb-2" />
            <p className="text-sm font-semibold text-slate-900">{error}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-slate-500">
            <Package className="w-9 h-9 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              Chưa có đơn hàng phù hợp
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Hãy thử đổi trạng thái hoặc từ khóa tìm kiếm.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Mã vận đơn</th>
                  <th className="py-3.5 px-4">Người nhận / Khách</th>
                  <th className="py-3.5 px-4">Địa chỉ giao</th>
                  <th className="py-3.5 px-4 text-right">Thu hộ (COD)</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Ngày tạo</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((order) => (
                  <tr
                    key={String(order.id)}
                    className="hover:bg-slate-50/70 transition"
                  >
                    <td className="py-3.5 px-4 font-semibold text-blue-600 whitespace-nowrap">
                      {getCode(order)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {String(
                          order.recipient_name || order.customer_name || "—",
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {String(
                          order.recipient_phone || order.customer_phone || "—",
                        )}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 min-w-60 max-w-sm space-y-2">
                      {(() => {
                        const receive = parseReceiveAddress(order);
                        const deliveryText = order.receiver_address_full
                          ? String(order.receiver_address_full)
                          : null;

                        return (
                          <>
                            {/* Địa chỉ nhận (màu xanh) - băm từng phần */}
                            <div className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-2.5 py-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                                <span>Địa chỉ nhận</span>
                              </div>

                              {receive.full ||
                              receive.district ||
                              receive.province ? (
                                <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-blue-950">
                                  {receive.street && (
                                    <span className="font-semibold">
                                      {receive.street}
                                    </span>
                                  )}
                                  {receive.district && (
                                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-medium text-blue-800">
                                      {receive.district}
                                    </span>
                                  )}
                                  {receive.province && (
                                    <span className="rounded bg-blue-600/10 px-1.5 py-0.5 text-[11px] font-semibold text-blue-900">
                                      {receive.province}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-0.5 text-xs text-blue-700/70">
                                  Chưa có địa chỉ nhận
                                </p>
                              )}
                            </div>

                            {/* Địa chỉ giao (màu đỏ) */}
                            <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 px-2.5 py-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                                <span>Địa chỉ giao</span>
                              </div>
                              <p className="mt-0.5 text-xs font-medium text-rose-950 line-clamp-2">
                                {deliveryText || "Chưa có địa chỉ giao"}
                              </p>
                            </div>
                          </>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-800 whitespace-nowrap">
                      {formatVND(order.cod_amount)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!loading && !error && pagination.total > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
            <span>
              Trang{" "}
              <strong className="text-slate-900">{pagination.page}</strong> /{" "}
              <strong className="text-slate-900">
                {pagination.totalPages}
              </strong>{" "}
              ({pagination.total} đơn)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Trước
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
              >
                Sau
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
