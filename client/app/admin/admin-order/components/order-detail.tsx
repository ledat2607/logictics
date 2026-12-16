"use client";

import React from "react";
import { AdminOrder } from "@/hooks/admin/use-admin-order";

export interface OrderDetailModalProps {
  order: AdminOrder | null;
  onClose: () => void;
}

interface ParsedAddressDetail {
  street: string | null;
  ward: string | null;
  district: string | null;
  province: string | null;
  full: string | null;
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

function getOrderCode(order: AdminOrder) {
  return String(order.tracking_code || order.order_code || `#${order.id}`);
}

function parseAddressDetail(
  fullAddress?: unknown,
  fallbackDistrict?: unknown,
  fallbackProvince?: unknown,
): ParsedAddressDetail {
  const full =
    typeof fullAddress === "string" && fullAddress.trim()
      ? fullAddress.trim()
      : null;

  const extraDistrict =
    typeof fallbackDistrict === "string" && fallbackDistrict.trim()
      ? fallbackDistrict.trim()
      : null;

  const extraProvince =
    typeof fallbackProvince === "string" && fallbackProvince.trim()
      ? fallbackProvince.trim()
      : null;

  if (!full) {
    return {
      street: null,
      ward: null,
      district: extraDistrict,
      province: extraProvince,
      full: null,
    };
  }

  const parts = full
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const working = [...parts];

  if (working.length > 0 && /^việt nam$/i.test(working[working.length - 1])) {
    working.pop();
  }

  let province = extraProvince;
  if (!province && working.length > 0) {
    province = working.pop() || null;
  } else if (
    province &&
    working.length > 0 &&
    working[working.length - 1].toLowerCase() === province.toLowerCase()
  ) {
    working.pop();
  }

  let district = extraDistrict;
  if (!district) {
    const dIdx = working.findIndex((p) =>
      /^(quận|huyện|thị xã|tp\.?\s*|thành phố)\b/i.test(p),
    );
    if (dIdx !== -1) {
      district = working.splice(dIdx, 1)[0];
    } else if (working.length > 1) {
      district = working.pop() || null;
    }
  } else {
    const matchedIdx = working.findIndex(
      (p) => p.toLowerCase() === district!.toLowerCase(),
    );
    if (matchedIdx !== -1) {
      working.splice(matchedIdx, 1);
    }
  }

  let ward: string | null = null;
  const wIdx = working.findIndex((p) => /^(phường|xã|thị trấn)\b/i.test(p));
  if (wIdx !== -1) {
    ward = working.splice(wIdx, 1)[0];
  }

  const street = working.length > 0 ? working.join(", ") : null;

  return {
    street,
    ward,
    district,
    province,
    full,
  };
}

function OrderStatusBadge({ status }: { status?: string }) {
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

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  if (!order) return null;

  const receiveAddr = parseAddressDetail(
    order.receiver_address_full,
    order.receiver_district,
    order.receiver_province,
  );

  const deliveryAddr = parseAddressDetail(
    order.receiver_address_full,
    order.receiver_district,
    order.receiver_province,
  );

  const senderAddr = parseAddressDetail(
    order.sender_address_full,
    order.sender_district,
    order.sender_province,
  );

  const senderName = String(order.sender_name || order.customer_name || "—");
  const senderPhone = String(order.sender_phone || order.customer_phone || "—");
  const receiverName = String(
    order.receiver_name || order.recipient_name || "—",
  );
  const receiverPhone = String(
    order.receiver_phone || order.recipient_phone || "—",
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Chi tiết vận đơn
            </p>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              {getOrderCode(order)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ngày tạo: {formatDateTime(order.created_at)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            {order.payment_status && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                TT: {String(order.payment_status)}
              </span>
            )}
          </div>
        </div>

        {/* Hàng hóa & Tiền nong */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <p className="text-slate-400 font-medium">Gói hàng</p>
            <p className="font-bold text-slate-900 text-sm mt-1">
              {String(order.package_name || "—")}
            </p>
            <p className="text-slate-500 mt-1">
              Người trả cước:{" "}
              <span className="font-semibold text-slate-700">
                {String(order.payer || "—")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <p className="text-slate-400 font-medium">Thu hộ (COD)</p>
            <p className="font-bold text-slate-900 text-sm mt-1">
              {formatVND(order.cod_amount)}
            </p>
            <p className="text-slate-500 mt-1">
              Trạng thái:{" "}
              <span className="font-semibold text-slate-700">
                {String(order.payment_status || "unpaid")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <p className="text-slate-400 font-medium">Phí vận chuyển</p>
            <p className="font-bold text-slate-900 text-sm mt-1">
              {order.shipping_fee !== undefined && order.shipping_fee !== null
                ? formatVND(order.shipping_fee)
                : "—"}
            </p>
            <p className="text-slate-500 mt-1">
              Mã đơn: <span className="font-mono">{getOrderCode(order)}</span>
            </p>
          </div>
        </div>

        {/* Người gửi & Người nhận */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Người gửi
            </p>
            <p className="font-bold text-slate-900 text-sm mt-1">
              {senderName}
            </p>
            <p className="text-slate-600 mt-0.5">SĐT: {senderPhone}</p>
            {senderAddr.full && (
              <p className="text-slate-500 mt-1.5 leading-relaxed">
                Lấy tại: {senderAddr.full}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Người nhận
            </p>
            <p className="font-bold text-slate-900 text-sm mt-1">
              {receiverName}
            </p>
            <p className="text-slate-600 mt-0.5">SĐT: {receiverPhone}</p>
          </div>
        </div>

        {/* Địa chỉ nhận (Xanh) & Địa chỉ giao (Đỏ) */}
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-800">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              <span>Địa chỉ nhận (băm chi tiết)</span>
            </div>

            <p className="text-xs font-medium text-blue-950">
              {receiveAddr.full || "Chưa có dữ liệu địa chỉ nhận"}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
              <div className="rounded-lg bg-white/80 border border-blue-100 px-2.5 py-1.5">
                <span className="text-blue-500 block">Đường / Số nhà</span>
                <span className="font-semibold text-blue-950">
                  {receiveAddr.street || "—"}
                </span>
              </div>
              <div className="rounded-lg bg-white/80 border border-blue-100 px-2.5 py-1.5">
                <span className="text-blue-500 block">Phường / Xã</span>
                <span className="font-semibold text-blue-950">
                  {receiveAddr.ward || "—"}
                </span>
              </div>
              <div className="rounded-lg bg-white/80 border border-blue-100 px-2.5 py-1.5">
                <span className="text-blue-500 block">Quận / Huyện</span>
                <span className="font-semibold text-blue-950">
                  {receiveAddr.district || "—"}
                </span>
              </div>
              <div className="rounded-lg bg-white/80 border border-blue-100 px-2.5 py-1.5">
                <span className="text-blue-500 block">Tỉnh / Thành</span>
                <span className="font-semibold text-blue-950">
                  {receiveAddr.province || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              <span>Địa chỉ giao hàng</span>
            </div>

            <p className="text-xs font-semibold text-rose-950">
              {deliveryAddr.full || "Chưa có dữ liệu địa chỉ giao hàng"}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
              {deliveryAddr.street && (
                <span className="rounded-md bg-white/80 border border-rose-100 px-2 py-1 font-medium text-rose-900">
                  {deliveryAddr.street}
                </span>
              )}
              {deliveryAddr.district && (
                <span className="rounded-md bg-rose-100/80 px-2 py-1 font-semibold text-rose-800">
                  {deliveryAddr.district}
                </span>
              )}
              {deliveryAddr.province && (
                <span className="rounded-md bg-rose-600/10 px-2 py-1 font-semibold text-rose-900">
                  {deliveryAddr.province}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
