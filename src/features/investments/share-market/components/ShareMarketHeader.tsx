"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  ChevronDown,
  Download,
  MoreVertical,
  Plus,
  Wallet,
} from "lucide-react";
import { GrowwImportButton } from "../../components/GrowwImportButton";
import {
  getAccountDropdownOptions,
  type AccountDropdownOption,
} from "@/features/profile/accounts-api";

interface ShareMarketHeaderProps {
  onOpenAddInvestment: () => void;
  onImported: () => void;
}

export function ShareMarketHeader({
  onOpenAddInvestment,
  onImported,
}: ShareMarketHeaderProps) {
  const [accounts, setAccounts] = useState<AccountDropdownOption[]>([]);
  const [accountId, setAccountId] = useState("");

  useEffect(() => {
    getAccountDropdownOptions()
      .then((items) => {
        setAccounts(items);
        const groww = items.find((item) =>
          /groww/i.test(`${item.name} ${item.bankName ?? ""}`),
        );
        setAccountId(groww?.id ?? "");
      })
      .catch(() => setAccounts([]));
  }, []);

  return (
    <div className="space-y-3">
      {/* Primary Header Row */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center md:flex-nowrap">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
            <span className="text-slate-400">FY 2025–26</span>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="text-slate-400">INVESTMENTS &amp; WEALTH</span>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              SHARE MARKET DASHBOARD
            </span>
          </div>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Share Market Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Review recorded holdings, transaction activity, and portfolio performance.
          </p>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          <GrowwImportButton
            onImported={onImported}
            showAccountSelect={false}
            selectedAccountId={accountId}
            onAccountChange={setAccountId}
          />

          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={onOpenAddInvestment}
            className="h-9 shrink-0 gap-1.5 whitespace-nowrap px-3.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Investment</span>
          </Button>
        </div>
      </div>

      {/* Compact Secondary Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 dark:border-white/[0.08] dark:bg-[#121629]/80">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Wallet className="h-3.5 w-3.5 text-slate-400" />
            <span>Import Wallet</span>
          </span>
          <select
            aria-label="Account for Groww trade cash movements"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200"
          >
            <option value="">No wallet balance update</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8 gap-1.5 whitespace-nowrap border-slate-200 px-3 text-xs dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-8 w-8 border-slate-200 text-slate-500 dark:border-white/10 dark:bg-transparent dark:text-slate-400 dark:hover:bg-white/5"
            aria-label="More actions"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
