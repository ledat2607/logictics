"use client";

import { useCallback, useEffect, useState } from "react";
import { decryptData, encryptData, useAuth } from "@/hooks/user-auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface AdminOrder {
  id: number | string;
  tracking_code?: string;
  order_code?: string;
  status?: string;
  cod_amount?: number | string;
  shipping_fee?: number | string;
  package_name?: string;
  payer?: string;
  payment_status?: string;
  sender_name?: string;
  sender_phone?: string;
  sender_district?: string;
  sender_address_full?: string;
  receiver_name?: string;
  receiver_phone?: string;
  receiver_district?: string;
  receiver_province?: string;
  receiver_address_full?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface OrdersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UseAdminOrderParams {
  page?: number;
  limit?: number;
  status?: string;
  q?: string;
}

export function useAdminOrder(initialParams: UseAdminOrderParams = {}) {
  const { refreshAccessToken, logoutSession } = useAuth();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<OrdersPagination>({
    page: initialParams.page || 1,
    limit: initialParams.limit || 15,
    total: 0,
    totalPages: 1,
  });
  const [status, setStatus] = useState<string>(initialParams.status || "all");
  const [search, setSearch] = useState<string>(initialParams.q || "");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (overrides?: UseAdminOrderParams) => {
      const targetPage = overrides?.page ?? pagination.page;
      const targetLimit = overrides?.limit ?? pagination.limit;
      const targetStatus = overrides?.status ?? status;
      const targetQuery = overrides?.q ?? search;

      setLoading(true);
      setError(null);

      try {
        const readToken = () => {
          if (typeof window === "undefined") return "";
          const enc = localStorage.getItem("token");
          return enc ? decryptData(enc) || "" : "";
        };

        const buildUrl = () => {
          const params = new URLSearchParams();
          params.set("page", String(targetPage));
          params.set("limit", String(targetLimit));
          if (targetStatus && targetStatus !== "all") {
            params.set("status", targetStatus);
          }
          if (targetQuery.trim()) {
            params.set("q", targetQuery.trim());
          }
          return `${API_URL}/api/admin/orders?${params.toString()}`;
        };

        const doRequest = (token: string) =>
          fetch(buildUrl(), {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });

        let token = readToken();
        let res = await doRequest(token);

        if (res.status === 401) {
          let fresh: string | null = null;
          if (typeof refreshAccessToken === "function") {
            fresh = await refreshAccessToken();
          }
          if (!fresh) {
            const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
            });
            if (refreshRes.ok) {
              const refreshData = await refreshRes.json().catch(() => ({}));
              fresh = refreshData?.accessToken || refreshData?.token || null;
            }
          }

          if (!fresh) {
            logoutSession?.();
            throw new Error("Phiên đăng nhập đã hết hạn!");
          }

          const enc = encryptData(fresh);
          if (enc && typeof window !== "undefined") {
            localStorage.setItem("token", enc);
          }
          res = await doRequest(fresh);
        }

        const json = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(
            json?.message || json?.error || "Không thể tải danh sách đơn hàng!",
          );
        }

        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.orders)
            ? json.orders
            : [];

        setOrders(list);
        setPagination({
          page: json?.pagination?.page || targetPage,
          limit: json?.pagination?.limit || targetLimit,
          total: json?.pagination?.total ?? list.length,
          totalPages: json?.pagination?.totalPages || 1,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Đã xảy ra lỗi khi tải đơn hàng";
        setError(message);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    },
    [
      logoutSession,
      pagination.limit,
      pagination.page,
      refreshAccessToken,
      search,
      status,
    ],
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const changePage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(
        1,
        Math.min(nextPage, pagination.totalPages || 1),
      );
      setPagination((prev) => ({ ...prev, page: safePage }));
    },
    [pagination.totalPages],
  );

  const changeStatus = useCallback((nextStatus: string) => {
    setStatus(nextStatus);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const changeSearch = useCallback((nextSearch: string) => {
    setSearch(nextSearch);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  return {
    orders,
    pagination,
    status,
    search,
    loading,
    error,
    setStatus: changeStatus,
    setSearch: changeSearch,
    setPage: changePage,
    refetch: () => fetchOrders(),
  };
}
