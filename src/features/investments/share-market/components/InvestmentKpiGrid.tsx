"use client";

import { KpiData } from "../api/investments-api";

interface Props {
  kpis: KpiData | null;
}

function fmt(n: number): string {
  return n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtGain(n: number): string {
  return `${n >= 0 ? "+" : "-"}₹${fmt(Math.abs(n))}`;
}

interface KpiCardSpec {
  id: string;
  label: string;
  value: string;
  valueClass: string;
  subline: React.ReactNode;
  footer: React.ReactNode;
}

export function InvestmentKpiGrid({ kpis }: Props) {
  if (!kpis) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`p-${i}`}
              className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-slate-100 dark:border-white/[0.08] dark:bg-[#121629]"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`s-${i}`}
              className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-slate-100 dark:border-white/[0.08] dark:bg-[#121629]"
            />
          ))}
        </div>
      </div>
    );
  }

  const totalReturnsPositive = kpis.totalReturns >= 0;
  const todaysPnlPositive = (kpis.todaysPnl ?? 0) >= 0;
  const realizedPositive = kpis.realizedPnl >= 0;
  const unrealizedPositive = kpis.unrealizedPnl >= 0;
  const netReturnsAfterCosts = kpis.netReturnsAfterCosts ?? kpis.totalReturns;
  const portfolioDeltaPct =
    kpis.totalInvestment > 0
      ? ((kpis.portfolioValue - kpis.totalInvestment) / kpis.totalInvestment) * 100
      : 0;

  const primaryCards: KpiCardSpec[] = [
    {
      id: "total-investment",
      label: "TOTAL INVESTMENT",
      value: `₹${fmt(kpis.totalInvestment)}`,
      valueClass: "text-slate-900 dark:text-white",
      subline: (
        <span className="whitespace-nowrap">
          {kpis.activePositionsCount} active positions
        </span>
      ),
      footer: "Avg deployed capital",
    },
    {
      id: "portfolio-value",
      label: "PORTFOLIO VALUE",
      value: `₹${fmt(kpis.portfolioValue)}`,
      valueClass: "text-slate-900 dark:text-white",
      subline: (
        <span
          className={`whitespace-nowrap font-medium tabular-nums ${
            portfolioDeltaPct >= 0
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {portfolioDeltaPct >= 0 ? "+" : ""}
          {portfolioDeltaPct.toFixed(1)}% vs invested
        </span>
      ),
      footer: "Stored valuation",
    },
    {
      id: "total-returns",
      label: "TOTAL RETURNS",
      value: fmtGain(kpis.totalReturns),
      valueClass: totalReturnsPositive
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
      subline: (
        <span className="flex flex-wrap items-center gap-x-1 text-slate-500 dark:text-slate-400">
          <span>Net after costs:</span>
          <span
            className={`whitespace-nowrap font-medium tabular-nums ${
              netReturnsAfterCosts >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {fmtGain(netReturnsAfterCosts)}
          </span>
        </span>
      ),
      footer: "All-time P&L",
    },
    {
      id: "realized-pnl",
      label: "REALIZED P&L",
      value: fmtGain(kpis.realizedPnl),
      valueClass: realizedPositive
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
      subline: (
        <span className="whitespace-nowrap">
          {kpis.closedPositionsCount} closed trades
        </span>
      ),
      footer: "Booked P&L",
    },
    {
      id: "unrealized-pnl",
      label: "UNREALIZED P&L",
      value: fmtGain(kpis.unrealizedPnl),
      valueClass: unrealizedPositive
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
      subline: (
        <span className="whitespace-nowrap">
          {kpis.activePositionsCount} open holdings
        </span>
      ),
      footer: "Open holdings P&L",
    },
  ];

  const secondaryCards: KpiCardSpec[] = [
    {
      id: "todays-pnl",
      label: "TODAY'S P&L",
      value: kpis.todaysPnl === null ? "No live quote" : fmtGain(kpis.todaysPnl),
      valueClass:
        kpis.todaysPnl === null
          ? "text-sm font-medium text-slate-400 dark:text-slate-500"
          : todaysPnlPositive
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-rose-600 dark:text-rose-400",
      subline:
        kpis.todaysPnl === null ? (
          <span className="text-slate-400 dark:text-slate-500">
            Market feed disconnected
          </span>
        ) : todaysPnlPositive ? (
          <span className="text-emerald-600 dark:text-emerald-400">
            Gainers today
          </span>
        ) : (
          <span className="text-rose-600 dark:text-rose-400">Loss today</span>
        ),
      footer:
        kpis.todaysPnl === null ? (
          <span className="text-[11px] font-medium text-indigo-500 dark:text-indigo-400">
            Connect live feed
          </span>
        ) : (
          "Intraday"
        ),
    },
    {
      id: "mtf-interest",
      label: "MTF INTEREST PAID",
      value: `₹${fmt(kpis.totalMtfInterest ?? 0)}`,
      valueClass: "text-amber-600 dark:text-amber-400",
      subline: "Margin funding cost",
      footer: "All-time MTF interest",
    },
    {
      id: "trade-charges",
      label: "CHARGES & TAXES",
      value: `₹${fmt(kpis.totalTradeCharges ?? 0)}`,
      valueClass: "text-slate-800 dark:text-slate-200",
      subline: (
        <span className="flex flex-wrap items-center gap-x-1.5 tabular-nums">
          <span className="whitespace-nowrap">Buy ₹{fmt(kpis.buyCharges ?? 0)}</span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="whitespace-nowrap">Sell ₹{fmt(kpis.sellCharges ?? 0)}</span>
        </span>
      ),
      footer: "STT, brokerage & GST",
    },
    {
      id: "dividends-received",
      label: "DIVIDENDS RECEIVED",
      value: `₹${fmt(kpis.totalDividends ?? 0)}`,
      valueClass: "text-emerald-600 dark:text-emerald-400",
      subline: "Net dividend income",
      footer: "All-time dividends",
    },
    {
      id: "mtf-borrowed",
      label: "MTF BORROWED (OPEN)",
      value: `₹${fmt(kpis.mtfBorrowedOutstanding ?? 0)}`,
      valueClass: "text-slate-800 dark:text-slate-200",
      subline: (
        <span className="whitespace-nowrap">
          {kpis.mtfOpenLoansCount ?? 0} open MTF{" "}
          {(kpis.mtfOpenLoansCount ?? 0) === 1 ? "loan" : "loans"}
        </span>
      ),
      footer: "Active MTF principal",
    },
  ];

  const surfaceClass =
    "flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white shadow-2xs transition-colors dark:border-white/[0.08] dark:bg-[#121629]";

  return (
    <div className="space-y-3">
      {/* Primary Tier (Top 5) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {primaryCards.map((kpi) => (
          <div key={kpi.id} className={`${surfaceClass} p-4`}>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </div>
              <div className="mt-2.5 flex items-baseline">
                <span
                  className={`whitespace-nowrap text-xl font-bold tracking-tight tabular-nums ${kpi.valueClass}`}
                >
                  {kpi.value}
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {kpi.subline}
              </div>
            </div>

            <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
              {kpi.footer}
            </div>
          </div>
        ))}
      </div>

      {/* Secondary Tier (Bottom 5) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {secondaryCards.map((kpi) => (
          <div key={kpi.id} className={`${surfaceClass} p-3.5`}>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </div>
              <div className="mt-1.5 flex min-h-6 items-baseline">
                <span
                  className={`whitespace-nowrap text-base font-semibold tracking-tight tabular-nums ${kpi.valueClass}`}
                >
                  {kpi.value}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {kpi.subline}
              </div>
            </div>

            <div className="mt-2.5 text-[11px] text-slate-400 dark:text-slate-500">
              {kpi.footer}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
