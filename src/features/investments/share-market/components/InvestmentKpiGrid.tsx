"use client";

import { KpiData } from "../api/investments-api";

interface Props {
  kpis: KpiData | null;
}

type CardTone =
  | "blue"
  | "indigo"
  | "emerald"
  | "teal"
  | "violet"
  | "amber"
  | "rose"
  | "purple"
  | "slate";

const TONE_STYLES: Record<
  CardTone,
  {
    card: string;
    accentBar: string;
    iconBg: string;
    pill: string;
  }
> = {
  blue: {
    card: "border-blue-200/80 bg-gradient-to-br from-white via-white to-blue-50/60 dark:border-blue-900/50 dark:from-slate-900 dark:to-blue-950/25",
    accentBar: "bg-blue-500",
    iconBg: "bg-blue-100/80 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    pill: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  },
  indigo: {
    card: "border-indigo-200/80 bg-gradient-to-br from-white via-white to-indigo-50/60 dark:border-indigo-900/50 dark:from-slate-900 dark:to-indigo-950/25",
    accentBar: "bg-indigo-500",
    iconBg: "bg-indigo-100/80 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    pill: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  },
  emerald: {
    card: "border-emerald-200/80 bg-gradient-to-br from-white via-white to-emerald-50/60 dark:border-emerald-900/50 dark:from-slate-900 dark:to-emerald-950/25",
    accentBar: "bg-emerald-500",
    iconBg: "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  teal: {
    card: "border-teal-200/80 bg-gradient-to-br from-white via-white to-teal-50/60 dark:border-teal-900/50 dark:from-slate-900 dark:to-teal-950/25",
    accentBar: "bg-teal-500",
    iconBg: "bg-teal-100/80 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    pill: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  },
  violet: {
    card: "border-violet-200/80 bg-gradient-to-br from-white via-white to-violet-50/60 dark:border-violet-900/50 dark:from-slate-900 dark:to-violet-950/25",
    accentBar: "bg-violet-500",
    iconBg: "bg-violet-100/80 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    pill: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  amber: {
    card: "border-amber-200/90 bg-gradient-to-br from-white via-white to-amber-50/70 dark:border-amber-900/50 dark:from-slate-900 dark:to-amber-950/25",
    accentBar: "bg-amber-500",
    iconBg: "bg-amber-100/80 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    pill: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  rose: {
    card: "border-rose-200/90 bg-gradient-to-br from-white via-white to-rose-50/70 dark:border-rose-900/50 dark:from-slate-900 dark:to-rose-950/25",
    accentBar: "bg-rose-500",
    iconBg: "bg-rose-100/80 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    pill: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
  purple: {
    card: "border-purple-200/90 bg-gradient-to-br from-white via-white to-purple-50/70 dark:border-purple-900/50 dark:from-slate-900 dark:to-purple-950/25",
    accentBar: "bg-purple-500",
    iconBg: "bg-purple-100/80 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
    pill: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  },
  slate: {
    card: "border-slate-200/90 bg-gradient-to-br from-white via-white to-slate-50/70 dark:border-slate-800 dark:from-slate-900 dark:to-slate-800/40",
    accentBar: "bg-slate-400",
    iconBg: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    pill: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
};

function fmt(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtGain(n: number): string {
  return `${n >= 0 ? "+" : "-"}₹${fmt(Math.abs(n))}`;
}

export function InvestmentKpiGrid({ kpis }: Props) {
  if (!kpis) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl bg-slate-100 h-32 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const totalReturnsPositive = kpis.totalReturns >= 0;
  const todaysPnlPositive = (kpis.todaysPnl ?? 0) >= 0;
  const realizedPositive = kpis.realizedPnl >= 0;
  const unrealizedPositive = kpis.unrealizedPnl >= 0;
  const netReturnsAfterCosts = kpis.netReturnsAfterCosts ?? kpis.totalReturns;

  const cards: {
    id: string;
    label: string;
    iconSymbol: string;
    tone: CardTone;
    value: string;
    valueColor: string;
    sublineText: string;
    sublineColor: string;
    footerText: string;
  }[] = [
    {
      id: "total-investment",
      label: "TOTAL INVESTMENT",
      iconSymbol: "🏛",
      tone: "blue",
      value: `₹${fmt(kpis.totalInvestment)}`,
      valueColor: "text-slate-900 dark:text-white",
      sublineText: `${kpis.activePositionsCount} Active Positions`,
      sublineColor: "text-blue-700/80 dark:text-blue-300/80 font-medium",
      footerText: "Avg Deployed Cap",
    },
    {
      id: "portfolio-value",
      label: "PORTFOLIO VALUE",
      iconSymbol: "📈",
      tone: "indigo",
      value: `₹${fmt(kpis.portfolioValue)}`,
      valueColor: "text-indigo-950 dark:text-indigo-100",
      sublineText: `${totalReturnsPositive ? "+" : ""}${kpis.totalInvestment > 0 ? (((kpis.portfolioValue - kpis.totalInvestment) / kpis.totalInvestment) * 100).toFixed(1) : "0.0"}% Net Worth`,
      sublineColor: "text-indigo-600 dark:text-indigo-400 font-semibold",
      footerText: "Stored Valuation",
    },
    {
      id: "total-returns",
      label: "TOTAL RETURNS",
      iconSymbol: "↗",
      tone: totalReturnsPositive ? "emerald" : "rose",
      value: fmtGain(kpis.totalReturns),
      valueColor: totalReturnsPositive
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
      sublineText: `Net after costs: ${fmtGain(netReturnsAfterCosts)}`,
      sublineColor: netReturnsAfterCosts >= 0
        ? "text-emerald-700/90 dark:text-emerald-300 font-semibold"
        : "text-rose-700/90 dark:text-rose-300 font-semibold",
      footerText: "All Time P&L",
    },
    {
      id: "realized-pnl",
      label: "REALIZED P&L",
      iconSymbol: "🔒",
      tone: realizedPositive ? "teal" : "rose",
      value: fmtGain(kpis.realizedPnl),
      valueColor: realizedPositive
        ? "text-teal-700 dark:text-teal-300"
        : "text-rose-600 dark:text-rose-400",
      sublineText: `${kpis.closedPositionsCount} Closed trades`,
      sublineColor: "text-teal-700/80 dark:text-teal-300/80 font-medium",
      footerText: "Booked P&L",
    },
    {
      id: "unrealized-pnl",
      label: "UNREALIZED P&L",
      iconSymbol: "◎",
      tone: unrealizedPositive ? "violet" : "rose",
      value: fmtGain(kpis.unrealizedPnl),
      valueColor: unrealizedPositive
        ? "text-violet-700 dark:text-violet-300"
        : "text-rose-600 dark:text-rose-400",
      sublineText: `${kpis.activePositionsCount} Active Positions`,
      sublineColor: unrealizedPositive
        ? "text-violet-600 dark:text-violet-400 font-semibold"
        : "text-rose-600 dark:text-rose-400 font-semibold",
      footerText: "Open Holdings P&L",
    },
    {
      id: "todays-pnl",
      label: "TODAY'S P&L",
      iconSymbol: "⚡",
      tone: kpis.todaysPnl === null ? "slate" : todaysPnlPositive ? "emerald" : "rose",
      value: kpis.todaysPnl === null ? "—" : fmtGain(kpis.todaysPnl),
      valueColor: kpis.todaysPnl === null
        ? "text-slate-500 dark:text-slate-400"
        : todaysPnlPositive
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400",
      sublineText: kpis.todaysPnl === null
        ? "Live market data unavailable"
        : todaysPnlPositive
          ? "↗ Gainers today"
          : "↘ Loss today",
      sublineColor: kpis.todaysPnl === null
        ? "text-slate-500 dark:text-slate-400"
        : todaysPnlPositive
          ? "text-emerald-600 dark:text-emerald-400 font-semibold"
          : "text-rose-600 dark:text-rose-400 font-semibold",
      footerText: kpis.todaysPnl === null ? "Requires quote feed" : "Intraday",
    },
    {
      id: "mtf-interest",
      label: "MTF INTEREST PAID",
      iconSymbol: "💳",
      tone: "amber",
      value: `₹${fmt(kpis.totalMtfInterest ?? 0)}`,
      valueColor: "text-amber-700 dark:text-amber-300",
      sublineText: "Margin Funding Cost",
      sublineColor: "text-amber-700/80 dark:text-amber-300/80 font-medium",
      footerText: "All Time MTF Interest",
    },
    {
      id: "trade-charges",
      label: "CHARGES & TAXES",
      iconSymbol: "🧾",
      tone: "rose",
      value: `₹${fmt(kpis.totalTradeCharges ?? 0)}`,
      valueColor: "text-rose-700 dark:text-rose-300",
      sublineText: `Buy ₹${fmt(kpis.buyCharges ?? 0)} · Sell ₹${fmt(kpis.sellCharges ?? 0)}`,
      sublineColor: "text-rose-700/80 dark:text-rose-300/80 font-medium",
      footerText: "STT, Brokerage & GST",
    },
    {
      id: "dividends-received",
      label: "DIVIDENDS RECEIVED",
      iconSymbol: "💰",
      tone: "emerald",
      value: `₹${fmt(kpis.totalDividends ?? 0)}`,
      valueColor: "text-emerald-700 dark:text-emerald-300",
      sublineText: "Net Dividend Income",
      sublineColor: "text-emerald-700/80 dark:text-emerald-300/80 font-medium",
      footerText: "All Time Dividends",
    },
    {
      id: "mtf-borrowed",
      label: "MTF BORROWED (OPEN)",
      iconSymbol: "🏦",
      tone: "purple",
      value: `₹${fmt(kpis.mtfBorrowedOutstanding ?? 0)}`,
      valueColor: "text-purple-700 dark:text-purple-300",
      sublineText: `${kpis.mtfOpenLoansCount ?? 0} Open MTF ${(kpis.mtfOpenLoansCount ?? 0) === 1 ? "Loan" : "Loans"}`,
      sublineColor: "text-purple-700/80 dark:text-purple-300/80 font-medium",
      footerText: "Active MTF Principal",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((kpi) => {
        const style = TONE_STYLES[kpi.tone];
        return (
          <div
            key={kpi.id}
            className={`relative overflow-hidden flex flex-col justify-between rounded-2xl border p-3.5 shadow-2xs transition-transform duration-150 hover:-translate-y-0.5 ${style.card}`}
          >
            <div className={`absolute inset-x-0 top-0 h-1 ${style.accentBar}`} />

            <div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs ${style.iconBg}`}
                >
                  {kpi.iconSymbol}
                </span>
              </div>

              <div className="mt-2 flex items-baseline tracking-tight">
                <span className={`text-lg font-bold ${kpi.valueColor}`}>
                  {kpi.value}
                </span>
              </div>

              <div className={`mt-1 text-[11px] ${kpi.sublineColor}`}>
                {kpi.sublineText}
              </div>
            </div>

            <div className="mt-3 border-t border-slate-200/60 pt-2 dark:border-slate-800/80">
              <span
                className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${style.pill}`}
              >
                {kpi.footerText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
