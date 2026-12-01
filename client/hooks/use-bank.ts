"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { decryptData, encryptData, useAuth } from "@/hooks/user-auth";

export interface BankCardItem {
  id: string;
  user_id?: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  is_default: boolean;
  created_at?: string;
}

export interface BankCardPayload {
  bank_name: string;
  account_number: string;
  account_holder: string;
  is_default?: boolean;
}

function normalizeAccountHolder(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toUpperCase();
}

export function useBankCard() {
  const { refreshAccessToken, logoutSession } = useAuth();

  const [cards, setCards] = useState<BankCardItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const getDecryptedToken = useCallback(() => {
    if (typeof window === "undefined") return "";
    const encryptedToken = localStorage.getItem("token");
    return encryptedToken ? decryptData(encryptedToken) : "";
  }, []);
  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";


  const requestWithAuth = useCallback(
    async (endpoint: string, init: RequestInit = {}) => {
      const doFetch = async (accessToken: string) => {
        return fetch(`${BASE_URL}${endpoint}`, {
          ...init,
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            ...(init.headers || {}),
          },
        });
      };

      let token = getDecryptedToken();
      let response = await doFetch(token);

      if (response.status === 401) {
        let newToken: string | null = null;

        if (typeof refreshAccessToken === "function") {
          newToken = await refreshAccessToken();
        }

        if (!newToken) {
          const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            newToken = refreshData?.accessToken || refreshData?.token || null;
          }
        }

        if (!newToken) {
          logoutSession?.();
          throw new Error(
            "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!",
          );
        }

        const encryptedNewToken = encryptData(newToken);
        if (encryptedNewToken && typeof window !== "undefined") {
          localStorage.setItem("token", encryptedNewToken);
        }

        response = await doFetch(newToken);
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            "Thao tác tài khoản ngân hàng thất bại!",
        );
      }

      return data;
    },
    [getDecryptedToken, logoutSession, refreshAccessToken],
  );

  // Lấy danh sách thẻ / tài khoản ngân hàng
  const fetchCards = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError(null);

        const data = await requestWithAuth(`/api/banks/all-bank-cards`, {
          method: "GET",
        });

        const list: BankCardItem[] = data?.cards || data?.data || [];
        setCards(list);
        return list;
      } catch (err: any) {
        const msg =
          err?.message || "Không thể tải danh sách tài khoản ngân hàng!";
        setError(msg);
        if (!silent) toast.error(msg);
        return [];
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [requestWithAuth],
  );

  // Thêm tài khoản ngân hàng mới
  const createCard = useCallback(
    async (payload: BankCardPayload) => {
      try {
        setSubmitting(true);
        setError(null);

        const normalizedPayload: BankCardPayload = {
          bank_name: payload.bank_name.trim(),
          account_number: payload.account_number.trim(),
          account_holder: normalizeAccountHolder(payload.account_holder),
          is_default: Boolean(payload.is_default),
        };

        const data = await requestWithAuth("/api/banks/create-bank-card", {
          method: "POST",
          body: JSON.stringify(normalizedPayload),
        });

        toast.success(data?.message || "Thêm tài khoản ngân hàng thành công!");
        await fetchCards(true);
        return data?.card || null;
      } catch (err: any) {
        const msg = err?.message || "Không thể thêm tài khoản ngân hàng!";
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [fetchCards, requestWithAuth],
  );

  // Cập nhật tài khoản ngân hàng theo UUID
  const updateCard = useCallback(
    async (id: string, payload: Partial<BankCardPayload>) => {
      try {
        setSubmitting(true);
        setError(null);

        const normalizedPayload: Partial<BankCardPayload> = {
          ...payload,
          ...(payload.bank_name !== undefined
            ? { bank_name: payload.bank_name.trim() }
            : {}),
          ...(payload.account_number !== undefined
            ? { account_number: payload.account_number.trim() }
            : {}),
          ...(payload.account_holder !== undefined
            ? { account_holder: normalizeAccountHolder(payload.account_holder) }
            : {}),
        };

        const data = await requestWithAuth(`/api/banks/update-bank-card/${id}`, {
          method: "PUT",
          body: JSON.stringify(normalizedPayload),
        });

        toast.success(
          data?.message || "Cập nhật tài khoản ngân hàng thành công!",
        );
        await fetchCards(true);
        return data?.card || null;
      } catch (err: any) {
        const msg = err?.message || "Không thể cập nhật tài khoản ngân hàng!";
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [fetchCards, requestWithAuth],
  );

  // Đặt làm tài khoản mặc định
  const setDefaultCard = useCallback(
    async (id: string) => {
      try {
        setSubmitting(true);
        setError(null);

        const data = await requestWithAuth(`/api/banks/${id}/default-bank-card`, {
          method: "PATCH",
        });

        toast.success(data?.message || "Đã đặt làm tài khoản mặc định!");
        await fetchCards(true);
        return true;
      } catch (err: any) {
        const msg = err?.message || "Không thể đặt tài khoản mặc định!";
        setError(msg);
        toast.error(msg);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [fetchCards, requestWithAuth],
  );

  // Xóa tài khoản ngân hàng theo UUID
  const deleteCard = useCallback(
    async (id: string) => {
      try {
        setSubmitting(true);
        setError(null);

        const data = await requestWithAuth(`/api/delete-bank-card/${id}`, {
          method: "DELETE",
        });

        toast.success(data?.message || "Đã xóa tài khoản ngân hàng!");
        await fetchCards(true);
        return true;
      } catch (err: any) {
        const msg = err?.message || "Không thể xóa tài khoản ngân hàng!";
        setError(msg);
        toast.error(msg);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [fetchCards, requestWithAuth],
  );

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const defaultCard = useMemo(
    () => cards.find((item) => item.is_default) || cards[0] || null,
    [cards],
  );

  return {
    cards,
    defaultCard,
    loading,
    submitting,
    error,
    fetchCards,
    createCard,
    updateCard,
    setDefaultCard,
    deleteCard,
  };
}
