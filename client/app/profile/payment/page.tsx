"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CreditCard,
  Plus,
  Pencil,
  Trash2,
  Star,
  Copy,
  Check,
  Eye,
  EyeOff,
  X,
  Loader2,
  ShieldCheck,
  Landmark,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBankCard,
  BankCardItem,
  BankCardPayload,
} from "@/hooks/use-bank";

interface CardFormState {
  bank_name: string;
  account_number: string;
  account_holder: string;
  is_default: boolean;
}

const EMPTY_FORM: CardFormState = {
  bank_name: "",
  account_number: "",
  account_holder: "",
  is_default: false,
};

const QUICK_BANKS = [
  "VCB",
  "Techcombank",
  "MB Bank",
  "ACB",
  "VPBank",
  "BIDV",
  "VietinBank",
  "MoMo",
];

function toUpperAsciiHolder(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase();
}

export default function PaymentPage() {
  const {
    cards,
    loading,
    submitting,
    createCard,
    updateCard,
    setDefaultCard,
    deleteCard,
  } = useBankCard();

  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<BankCardItem | null>(null);
  const [form, setForm] = useState<CardFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmDeleteCard, setConfirmDeleteCard] =
    useState<BankCardItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredCards = useMemo(() => {
    if (!searchQuery.trim()) return cards;
    const q = searchQuery.toLowerCase().trim();
    return cards.filter((item) =>
      [item.bank_name, item.account_number, item.account_holder]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [cards, searchQuery]);

  const openCreateModal = () => {
    setEditingCard(null);
    setForm({
      ...EMPTY_FORM,
      is_default: cards.length === 0,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: BankCardItem) => {
    setEditingCard(item);
    setForm({
      bank_name: item.bank_name || "",
      account_number: item.account_number || "",
      account_holder: item.account_holder || "",
      is_default: Boolean(item.is_default),
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingCard(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !form.bank_name.trim() ||
      !form.account_number.trim() ||
      !form.account_holder.trim()
    ) {
      setFormError(
        "Vui lòng nhập đầy đủ Tên ngân hàng / ví, Số tài khoản / số thẻ và Tên chủ thẻ!",
      );
      return;
    }

    const payload: BankCardPayload = {
      bank_name: form.bank_name.trim(),
      account_number: form.account_number.trim(),
      account_holder: toUpperAsciiHolder(form.account_holder),
      is_default: form.is_default,
    };

    if (editingCard) {
      const updated = await updateCard(editingCard.id, payload);
      if (updated) closeModal();
    } else {
      const created = await createCard(payload);
      if (created) closeModal();
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCard) return;
    setDeletingId(confirmDeleteCard.id);
    try {
      const ok = await deleteCard(confirmDeleteCard.id);
      if (ok) setConfirmDeleteCard(null);
    } finally {
      setDeletingId(null);
    }
  };

  const maskAccountNumber = (num: string, revealed: boolean) => {
    if (revealed || num.length <= 4) return num;
    return `${"•".repeat(Math.max(4, num.length - 4))}${num.slice(-4)}`;
  };

  const handleCopy = async (item: BankCardItem) => {
    try {
      await navigator.clipboard.writeText(
        `${item.bank_name} - ${item.account_number} (${item.account_holder})`,
      );
      setCopiedId(item.id);
      toast.success("Đã sao chép thông tin tài khoản!");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error("Không thể sao chép!");
    }
  };

  return (
    <div className="rounded-3xl bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.08)] border border-slate-200/80">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Thẻ ngân hàng & COD
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {cards.length} tài khoản
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Quản lý tài khoản ngân hàng hoặc ví điện tử nhận tiền đối soát COD
              và thanh toán cước.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thêm tài khoản
        </button>
      </div>

      {/* Search Bar */}
      {cards.length > 0 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo ngân hàng, số tài khoản, tên chủ thẻ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-8 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Cards Grid */}
      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl border border-slate-200/80 bg-slate-50/80 animate-pulse"
              />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-linear-to-b from-slate-50/80 to-white py-14 px-6 text-center">
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Landmark className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Chưa có thẻ hoặc tài khoản ngân hàng nào
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Thêm tài khoản ngân hàng hoặc ví điện tử để nhận tiền thu hộ COD
              và thanh toán cước vận chuyển.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm tài khoản đầu tiên
            </button>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Không tìm thấy tài khoản khớp với "{searchQuery}"
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-2 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Xóa tìm kiếm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredCards.map((item) => {
              const revealed = Boolean(revealedIds[item.id]);
              const isCopied = copiedId === item.id;
              const isWallet = item.bank_name.toLowerCase().includes("momo");

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between ${
                    item.is_default
                      ? "border-blue-400/70 bg-linear-to-br from-blue-50/50 via-white to-indigo-50/30 shadow-sm shadow-blue-900/5"
                      : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            item.is_default
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isWallet ? (
                            <Wallet className="w-4 h-4" />
                          ) : (
                            <Landmark className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">
                            {item.bank_name}
                          </p>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 truncate mt-0.5">
                            {item.account_holder}
                          </p>
                        </div>
                      </div>

                      {item.is_default ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-600/10 border border-blue-600/20 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                          Mặc định
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setDefaultCard(item.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer disabled:opacity-50"
                        >
                          <Star className="w-3 h-3" />
                          Đặt mặc định
                        </button>
                      )}
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50/90 border border-slate-100 px-3.5 py-3 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold tracking-wider text-slate-900">
                        {maskAccountNumber(item.account_number, revealed)}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 transition cursor-pointer"
                          title={
                            revealed ? "Ẩn số tài khoản" : "Hiện số tài khoản"
                          }
                        >
                          {revealed ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(item)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
                          title="Sao chép số tài khoản"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-600">Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Chỉnh sửa
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmDeleteCard(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Portal Modal Thêm / Sửa */}
      {mounted &&
        isModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 bg-linear-to-r from-slate-900 to-slate-800 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold">
                      {editingCard
                        ? "Cập nhật tài khoản ngân hàng"
                        : "Thêm tài khoản ngân hàng / ví"}
                    </h3>
                    <p className="text-xs text-slate-300">
                      Tên chủ thẻ tự động chuẩn hóa IN HOA KHÔNG DẤU
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {formError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {formError}
                  </div>
                )}

                {/* Visual Card Preview */}
                <div className="rounded-2xl bg-linear-to-br from-slate-900 via-slate-800 to-indigo-950 p-4 text-white shadow-md">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-semibold tracking-wide">
                      {form.bank_name.trim() || "TÊN NGÂN HÀNG / VÍ"}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                      COD & PAYMENT
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-base font-bold tracking-widest text-white">
                    {form.account_number.trim() || "•••• •••• ••••"}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-300 truncate">
                    {form.account_holder.trim() || "TEN CHU THE"}
                  </p>
                </div>

                {/* Quick Bank Chips */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Chọn nhanh ngân hàng / ví
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, bank_name: bank }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          form.bank_name.toLowerCase() === bank.toLowerCase()
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tên ngân hàng / Ví{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={form.bank_name}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          bank_name: e.target.value,
                        }))
                      }
                      placeholder="VD: VCB, Techcombank, Momo"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Số tài khoản / Số thẻ{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={form.account_number}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          account_number: e.target.value,
                        }))
                      }
                      placeholder="VD: 1029384756"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tên chủ thẻ (IN HOA KHÔNG DẤU){" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={250}
                    value={form.account_holder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        account_holder: toUpperAsciiHolder(e.target.value),
                      }))
                    }
                    placeholder="VD: LE LUU QUOC DAT"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none transition"
                  />
                </div>

                <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 cursor-pointer select-none">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Đặt làm thẻ mặc định thanh toán / nhận COD
                    </p>
                    <p className="text-xs text-slate-500">
                      Tự động chọn tài khoản này khi đối soát hoặc thanh toán
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.is_default}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        is_default: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={submitting}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 transition cursor-pointer disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingCard ? "Lưu thay đổi" : "Lưu tài khoản"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Portal Modal Xác nhận xóa */}
      {mounted &&
        confirmDeleteCard &&
        createPortal(
          <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Xóa tài khoản ngân hàng?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hành động này không thể hoàn tác
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-sm">
                <p className="font-bold text-slate-900">
                  {confirmDeleteCard.bank_name} •{" "}
                  {confirmDeleteCard.account_number}
                </p>
                <p className="text-xs font-semibold uppercase text-slate-600 mt-1">
                  {confirmDeleteCard.account_holder}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setConfirmDeleteCard(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Giữ lại
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                >
                  {deletingId && <Loader2 className="w-4 h-4 animate-spin" />}
                  Xác nhận xóa
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
