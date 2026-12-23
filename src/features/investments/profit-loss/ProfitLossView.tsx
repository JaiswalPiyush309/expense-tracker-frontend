"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonCard } from "@/components/ui/loaders";
import {
  fetchProfitLoss,
  type ProfitLossTradeItem,
} from "../share-market/api/investments-api";

function formatMoney(value: number, signed = false): string {
  const abs = Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (signed) {
    return `${value >= 0 ? "+" : "-"}₹${abs}`;
  }
  return `${value < 0 ? "-" : ""}₹${abs}`;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function ProfitLossView() {
  const [trades, setTrades] = useState<ProfitLossTradeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DATE_DESC");

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    fetchProfitLoss()
      .then((data) => {
        setTrades(data.trades);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load profit & loss data.",
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const filteredTrades = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = trades.filter((trade) => {
      if (query) {
        const matches =
          trade.companyName.toLowerCase().includes(query) ||
          trade.tickerSymbol.toLowerCase().includes(query) ||
          trade.broker.toLowerCase().includes(query);
        if (!matches) return false;
      }
      if (segmentFilter !== "ALL" && trade.segment !== segmentFilter) {
        return false;
      }
      if (statusFilter === "PROFIT" && (trade.netPnl === null || trade.netPnl < 0)) {
        return false;
      }
      if (statusFilter === "LOSS" && (trade.netPnl === null || trade.netPnl >= 0)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "PNL_DESC") return (b.netPnl ?? -Infinity) - (a.netPnl ?? -Infinity);
      if (sortBy === "PNL_ASC") return (a.netPnl ?? Infinity) - (b.netPnl ?? Infinity);
      if (sortBy === "TAX_DESC") return b.chargesAndTaxes - a.chargesAndTaxes;
      if (sortBy === "DATE_ASC") {
        return new Date(a.tradeDate).getTime() - new Date(b.tradeDate).getTime();
      }
      return new Date(b.tradeDate).getTime() - new Date(a.tradeDate).getTime();
    });
  }, [trades, searchQuery, segmentFilter, statusFilter, sortBy]);

  const totals = useMemo(() => {
    let totalSellValue = 0;
    let totalGrossPnl = 0;
    let totalChargesAndTaxes = 0;
    let totalNetPnl = 0;
    let winningTrades = 0;
    let losingTrades = 0;
    let evaluatedTrades = 0;

    for (const trade of filteredTrades) {
      totalSellValue += trade.sellValue;
      totalChargesAndTaxes += trade.chargesAndTaxes;
      if (trade.grossPnl !== null) totalGrossPnl += trade.grossPnl;
      if (trade.netPnl !== null) {
        evaluatedTrades++;
        totalNetPnl += trade.netPnl;
        if (trade.netPnl >= 0) winningTrades++;
        else losingTrades++;
      }
    }

    const winRate =
      evaluatedTrades > 0 ? (winningTrades / evaluatedTrades) * 100 : 0;

    return {
      totalSellValue,
      totalGrossPnl,
      totalChargesAndTaxes,
      totalNetPnl,
      winningTrades,
      losingTrades,
      evaluatedTrades,
      winRate,
    };
  }, [filteredTrades]);

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setSegmentFilter("ALL");
    setStatusFilter("ALL");
    setSortBy("DATE_DESC");
  }, []);

  const handleExportCsv = useCallback(() => {
    const header = [
      "Stock Symbol",
      "Company Name",
      "Sell Date",
      "Segment",
      "Broker",
      "Quantity",
      "Buy Avg (INR)",
      "Sell Price (INR)",
      "Sell Value (INR)",
      "Gross P&L (INR)",
      "Charges & Taxes (INR)",
      "Net P&L (INR)",
      "Return (%)",
    ];
    const rows = filteredTrades.map((trade) => [
      trade.tickerSymbol,
      trade.companyName,
      formatDate(trade.tradeDate),
      trade.segment,
      trade.broker,
      trade.quantity,
      trade.buyAvgPrice?.toFixed(2) ?? "",
      trade.sellPrice.toFixed(2),
      trade.sellValue.toFixed(2),
      trade.grossPnl?.toFixed(2) ?? "",
      trade.chargesAndTaxes.toFixed(2),
      trade.netPnl?.toFixed(2) ?? "",
      trade.returnPercent?.toFixed(2) ?? "",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "profit-loss-sold-shares.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [filteredTrades]);

  const kpiCards = [
    {
      label: "NET REALIZED P&L",
      value: formatMoney(totals.totalNetPnl, true),
      detail: "After charges & taxes",
      color:
        totals.totalNetPnl >= 0
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400",
    },
    {
      label: "GROSS P&L",
      value: formatMoney(totals.totalGrossPnl, true),
      detail: "Before charges & taxes",
      color:
        totals.totalGrossPnl >= 0
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400",
    },
    {
      label: "CHARGES & TAXES PAID",
      value: formatMoney(totals.totalChargesAndTaxes),
      detail: "Brokerage, STT, GST & stamp duty",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "TOTAL SELL VALUE",
      value: formatMoney(totals.totalSellValue),
      detail: `${filteredTrades.length} sold ${filteredTrades.length === 1 ? "trade" : "trades"}`,
      color: "text-slate-900 dark:text-white",
    },
    {
      label: "WIN RATE",
      value: `${totals.winRate.toFixed(1)}%`,
      detail: `${totals.winningTrades} profit · ${totals.losingTrades} loss`,
      color: "text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <div className="space-y-4 p-5">
      <PageHeader
        title="Profit & Loss"
        description="Review realized profit or loss along with brokerage charges and taxes paid for every sold share."
        breadcrumbs={[
          { label: "Investments & Wealth" },
          { label: "Profit & Loss" },
        ]}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredTrades.length === 0}
            className="gap-1.5 px-3 py-2 text-xs"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        }
      />

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-300">
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={reload}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && trades.length === 0 ? (
        <div className="space-y-4">
          <SkeletonCard variant="kpi" />
          <SkeletonCard variant="table" rows={6} />
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {kpiCards.map((card) => (
              <Card key={card.label} className="p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {card.label}
                </div>
                <div
                  className={`mt-2 text-xl font-bold tracking-tight ${card.color}`}
                >
                  {card.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {card.detail}
                </div>
              </Card>
            ))}
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sold stock, symbol, or broker..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              aria-label="Filter by segment"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="ALL">Segment: All</option>
              <option value="DELIVERY">Delivery</option>
              <option value="MTF">MTF</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by P&L status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="ALL">Result: All</option>
              <option value="PROFIT">Profit Only</option>
              <option value="LOSS">Loss Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort sold shares"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="DATE_DESC">Date: Newest</option>
              <option value="DATE_ASC">Date: Oldest</option>
              <option value="PNL_DESC">Net P&amp;L: High to Low</option>
              <option value="PNL_ASC">Net P&amp;L: Low to High</option>
              <option value="TAX_DESC">Taxes: High to Low</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Sold Shares Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Sold Shares &amp; Tax Breakdown
                </h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {filteredTrades.length} Trades
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Net P&amp;L = Gross P&amp;L − Charges &amp; Taxes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-950/40">
                    <th className="py-3 pl-4 pr-2.5">STOCK / COMPANY</th>
                    <th className="py-3 px-2.5">SELL DATE</th>
                    <th className="py-3 px-2">SEGMENT</th>
                    <th className="py-3 px-2 text-right">QTY</th>
                    <th className="py-3 px-2.5 text-right">BUY AVG (₹)</th>
                    <th className="py-3 px-2.5 text-right">SELL PRICE (₹)</th>
                    <th className="py-3 px-2.5 text-right">SELL VALUE (₹)</th>
                    <th className="py-3 px-2.5 text-right">GROSS P&amp;L</th>
                    <th className="py-3 px-2.5 text-right">CHARGES &amp; TAXES</th>
                    <th className="py-3 pl-2 pr-4 text-right">NET P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
                  {filteredTrades.length === 0 && (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        No sold shares match these filters.
                      </td>
                    </tr>
                  )}
                  {filteredTrades.map((trade) => {
                    const isProfit = (trade.netPnl ?? 0) >= 0;
                    const isGrossProfit = (trade.grossPnl ?? 0) >= 0;
                    const initials = trade.tickerSymbol
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr
                        key={trade.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 pl-4 pr-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                              {initials}
                            </span>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white">
                                {trade.companyName}
                              </div>
                              <div className="text-[10px] font-semibold uppercase text-slate-400">
                                {trade.tickerSymbol} • {trade.broker}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2.5 text-slate-600 dark:text-slate-300">
                          {formatDate(trade.tradeDate)}
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              trade.segment === "MTF"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {trade.segment}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2 text-right font-bold text-slate-800 dark:text-slate-200">
                          {trade.quantity}
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2.5 text-right text-slate-500 dark:text-slate-400">
                          {trade.buyAvgPrice === null
                            ? "—"
                            : trade.buyAvgPrice.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2.5 text-right text-slate-600 dark:text-slate-300">
                          {trade.sellPrice.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2.5 text-right font-semibold text-slate-900 dark:text-white">
                          {trade.sellValue.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td
                          className={`whitespace-nowrap py-3.5 px-2.5 text-right font-semibold ${
                            trade.grossPnl === null
                              ? "text-slate-400"
                              : isGrossProfit
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {trade.grossPnl === null
                            ? "—"
                            : formatMoney(trade.grossPnl, true)}
                        </td>
                        <td className="whitespace-nowrap py-3.5 px-2.5 text-right font-semibold text-amber-600 dark:text-amber-400">
                          {formatMoney(trade.chargesAndTaxes)}
                        </td>
                        <td className="whitespace-nowrap py-3.5 pl-2 pr-4 text-right">
                          {trade.netPnl === null ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <>
                              <div
                                className={`font-bold ${
                                  isProfit
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                {formatMoney(trade.netPnl, true)}
                              </div>
                              {trade.returnPercent !== null && (
                                <div
                                  className={`text-[10px] font-semibold ${
                                    isProfit
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                  }`}
                                >
                                  ({isProfit ? "+" : ""}
                                  {trade.returnPercent.toFixed(2)}%)
                                </div>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {filteredTrades.length > 0 && (
                  <tfoot>
                    <tr className="border-t border-slate-200 bg-slate-50/90 text-xs font-bold dark:border-slate-700 dark:bg-slate-950/60">
                      <td
                        colSpan={6}
                        className="py-3 pl-4 pr-2.5 text-slate-700 dark:text-slate-200"
                      >
                        Total ({filteredTrades.length} sold{" "}
                        {filteredTrades.length === 1 ? "trade" : "trades"})
                      </td>
                      <td className="whitespace-nowrap py-3 px-2.5 text-right text-slate-900 dark:text-white">
                        {formatMoney(totals.totalSellValue)}
                      </td>
                      <td
                        className={`whitespace-nowrap py-3 px-2.5 text-right ${
                          totals.totalGrossPnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatMoney(totals.totalGrossPnl, true)}
                      </td>
                      <td className="whitespace-nowrap py-3 px-2.5 text-right text-amber-600 dark:text-amber-400">
                        {formatMoney(totals.totalChargesAndTaxes)}
                      </td>
                      <td
                        className={`whitespace-nowrap py-3 pl-2 pr-4 text-right ${
                          totals.totalNetPnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatMoney(totals.totalNetPnl, true)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>
                Showing {filteredTrades.length} of {trades.length} sold trades ·
                buy average derived from recorded cost basis at time of sale
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
