"use client";

import React, { useMemo } from "react";
import {
  Award,
  CheckCircle2,
  Crown,
  Gem,
  Shield,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export type TierKey = "bronze" | "silver" | "gold" | "diamond";

export interface MembershipTier {
  key: TierKey;
  name: string;
  minPoints: number;
  maxPoints: number | null;
  badgeClass: string;
  cardBorderClass: string;
  benefits: string[];
}

export const MEMBERSHIP_TIERS: MembershipTier[] = [
  {
    key: "bronze",
    name: "Bronze",
    minPoints: 0,
    maxPoints: 999,
    badgeClass: "bg-amber-900/15 text-amber-900 border-amber-700/30",
    cardBorderClass:
      "border-amber-600/35 bg-linear-to-br from-amber-100/85 via-orange-50/65 to-white",
    benefits: [
      "Tích 1 điểm cho mỗi 10.000đ phí vận chuyển hoàn tất",
      "Sử dụng đầy đủ sổ địa chỉ giao nhận & tài khoản COD",
      "Hỗ trợ tiêu chuẩn qua hệ thống",
    ],
  },
  {
    key: "silver",
    name: "Silver",
    minPoints: 1000,
    maxPoints: 2999,
    badgeClass: "bg-slate-300/80 text-slate-900 border-slate-500/35",
    cardBorderClass:
      "border-slate-400/45 bg-linear-to-br from-slate-200/80 via-slate-100/65 to-white",
    benefits: [
      "Giảm 5% cước vận chuyển tiêu chuẩn",
      "Tích 1.2x điểm thưởng trên mỗi đơn hàng",
      "Ưu tiên xử lý đối soát COD trong ngày",
    ],
  },
  {
    key: "gold",
    name: "Gold",
    minPoints: 3000,
    maxPoints: 6999,
    badgeClass: "bg-yellow-400/30 text-yellow-950 border-yellow-600/35",
    cardBorderClass:
      "border-yellow-500/45 bg-linear-to-br from-yellow-200/75 via-amber-100/60 to-white",
    benefits: [
      "Giảm 10% cước vận chuyển & miễn phí lấy hàng tận kho",
      "Tích 1.5x điểm thưởng trên mỗi đơn hàng",
      "Hỗ trợ chuyên viên chăm sóc riêng",
    ],
  },
  {
    key: "diamond",
    name: "Diamond",
    minPoints: 7000,
    maxPoints: null,
    badgeClass: "bg-cyan-400/25 text-cyan-950 border-cyan-600/35",
    cardBorderClass:
      "border-cyan-500/45 bg-linear-to-br from-cyan-100/85 via-sky-50/65 to-white",
    benefits: [
      "Giảm 15% cước vận chuyển toàn tuyến",
      "Tích 2x điểm thưởng & chính sách công nợ linh hoạt",
      "Ưu tiên điều phối xe & xử lý sự cố 24/7",
    ],
  },
];

interface MembershipTierSectionProps {
  currentPoints?: number;
  currentTierKey?: TierKey;
}

function getTierIcon(key: TierKey) {
  switch (key) {
    case "diamond":
      return <Gem className="w-5 h-5" />;
    case "gold":
      return <Crown className="w-5 h-5" />;
    case "silver":
      return <Award className="w-5 h-5" />;
    default:
      return <Shield className="w-5 h-5" />;
  }
}

export default function MembershipTierSection({
  currentPoints = 0,
  currentTierKey,
}: MembershipTierSectionProps) {
  const safePoints = Math.max(0, Number(currentPoints) || 0);

  const { currentTier, currentIndex, nextTier, pointsToNext, progressPercent } =
    useMemo(() => {
      const resolvedIndex = currentTierKey
        ? Math.max(
            0,
            MEMBERSHIP_TIERS.findIndex((t) => t.key === currentTierKey),
          )
        : (() => {
            let idx = 0;
            MEMBERSHIP_TIERS.forEach((tier, i) => {
              if (safePoints >= tier.minPoints) idx = i;
            });
            return idx;
          })();

      const activeTier = MEMBERSHIP_TIERS[resolvedIndex];
      const upcomingTier =
        resolvedIndex < MEMBERSHIP_TIERS.length - 1
          ? MEMBERSHIP_TIERS[resolvedIndex + 1]
          : null;

      if (!upcomingTier) {
        return {
          currentTier: activeTier,
          currentIndex: resolvedIndex,
          nextTier: null,
          pointsToNext: 0,
          progressPercent: 100,
        };
      }

      const needed = Math.max(0, upcomingTier.minPoints - safePoints);
      const span = Math.max(1, upcomingTier.minPoints - activeTier.minPoints);
      const pct = Math.min(
        100,
        Math.max(
          0,
          Math.round(((safePoints - activeTier.minPoints) / span) * 100),
        ),
      );

      return {
        currentTier: activeTier,
        currentIndex: resolvedIndex,
        nextTier: upcomingTier,
        pointsToNext: needed,
        progressPercent: pct,
      };
    }, [currentTierKey, safePoints]);

  return (
    <div className="rounded-3xl bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.08)] border border-slate-200/80 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-md lg:text-xl font-bold tracking-tight text-slate-900">
              Bậc thành viên & Ưu đãi
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Theo dõi hạng thành viên hiện tại, điểm cần đạt và quyền lợi theo
              từng cấp.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 self-start sm:self-auto">
          <span className="text-xs font-medium text-slate-500">
            Điểm hiện tại:
          </span>
          <span className="text-sm font-bold text-slate-900">
            {safePoints.toLocaleString("vi-VN")} điểm
          </span>
        </div>
      </div>

      {/* Bậc hiện tại + Tiến độ lên bậc kế tiếp */}
      <div className="rounded-2xl border border-blue-200/80 bg-linear-to-br from-blue-50/60 via-white to-indigo-50/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${currentTier.badgeClass}`}
            >
              {getTierIcon(currentTier.key)}
            </div>
            <div>
              <p className="lg:text-xs text-xs font-semibold uppercase lg:tracking-wider text-slate-500">
                Bậc thành viên hiện tại
              </p>
              <div className="flex items-center gap-2.5 mt-0.5">
                <span className="text-xl font-bold text-slate-900">
                  {currentTier.name}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${currentTier.badgeClass}`}
                >
                  Cấp {currentIndex + 1}/{MEMBERSHIP_TIERS.length}
                </span>
              </div>
            </div>
          </div>

          {nextTier ? (
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Bậc kế tiếp</p>
              <p className="text-sm font-bold text-blue-700 inline-flex items-center gap-1 mt-0.5">
                <TrendingUp className="w-4 h-4" />
                {nextTier.name} ({nextTier.minPoints.toLocaleString("vi-VN")}{" "}
                điểm)
              </p>
            </div>
          ) : (
            <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-3 py-1 text-xs font-bold text-cyan-800">
              Đã đạt bậc cao nhất
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-2">
            {nextTier ? (
              <>
                <span className="font-medium text-slate-600">
                  Còn{" "}
                  <strong className="text-slate-900">
                    {pointsToNext.toLocaleString("vi-VN")} điểm
                  </strong>{" "}
                  để thăng hạng{" "}
                  <strong className="text-blue-700">{nextTier.name}</strong>
                </span>
                <span className="font-semibold text-blue-700">
                  {progressPercent}%
                </span>
              </>
            ) : (
              <>
                <span className="font-medium text-slate-600">
                  Bạn đang hưởng toàn bộ ưu đãi tối đa của hệ thống.
                </span>
                <span className="font-semibold text-cyan-700">100%</span>
              </>
            )}
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-linear-to-r from-blue-600 to-indigo-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quyền lợi từng bậc */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3.5">
          Điều kiện điểm & Quyền lợi các bậc
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MEMBERSHIP_TIERS.map((tier, idx) => {
            const isCurrent = tier.key === currentTier.key;
            const isUnlocked = idx <= currentIndex;

            return (
              <div
                key={tier.key}
                className={`rounded-2xl border p-5 transition flex flex-col justify-between ${
                  tier.cardBorderClass
                } ${isCurrent ? "ring-2 ring-green-500 shadow-sm" : ""}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold ${tier.badgeClass}`}
                      >
                        {getTierIcon(tier.key)}
                        {tier.name}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Hiện tại
                        </span>
                      )}
                      {!isCurrent && isUnlocked && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Đã mở khóa
                        </span>
                      )}
                    </div>

                    <span className="text-xs font-semibold text-slate-600">
                      {tier.maxPoints !== null
                        ? `${tier.minPoints.toLocaleString("vi-VN")} – ${tier.maxPoints.toLocaleString("vi-VN")} điểm`
                        : `Từ ${tier.minPoints.toLocaleString("vi-VN")} điểm`}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {tier.benefits.map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
