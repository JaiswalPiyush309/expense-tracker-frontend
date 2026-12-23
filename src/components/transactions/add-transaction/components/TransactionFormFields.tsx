"use client";

import { AccountSelector } from "./AccountSelector";
import { AdditionalDetailsSection } from "./AdditionalDetailsSection";
import { PaymentMethodSelector } from "./PaymentMethodSelector";
import { TransactionCategorySelector } from "./TransactionCategorySelector";
import { TransactionDatePicker } from "./TransactionDatePicker";
import {
  AddTransactionFormValues,
  AttachedInvoice,
  DebtMode,
} from "../model/types";
import type { CategoryOption } from "@/features/categories/categories-api";
import type { OpenDebtsResponse } from "@/features/transactions/transactions-api";
import { formatINR } from "@/lib/format";

interface TransactionFormFieldsProps {
  values: AddTransactionFormValues;
  isDetailsExpanded: boolean;
  onToggleDetails: () => void;
  updateField: <K extends keyof AddTransactionFormValues>(
    field: K,
    value: AddTransactionFormValues[K],
  ) => void;
  onDebtModeChange: (mode: DebtMode) => void;
  onSelectRepaymentTarget: (targetKey: string) => void;
  openDebts: OpenDebtsResponse | null;
  openDebtsLoading: boolean;
  openDebtsError: string;
  accounts: import("../model/types").BankAccountOption[];
  accountsLoading: boolean;
  accountsError: string;
  categories: CategoryOption[];
  categoriesLoading: boolean;
  categoriesError: string;
  onAddTag: (label: string) => void;
  onRemoveTag: (id: string) => void;
  onAttachmentChange: (attachment: AttachedInvoice | null) => void;
}

export function TransactionFormFields({
  values,
  isDetailsExpanded,
  onToggleDetails,
  updateField,
  onDebtModeChange,
  onSelectRepaymentTarget,
  openDebts,
  openDebtsLoading,
  openDebtsError,
  accounts,
  accountsLoading,
  accountsError,
  categories,
  categoriesLoading,
  categoriesError,
  onAddTag,
  onRemoveTag,
  onAttachmentChange,
}: TransactionFormFieldsProps) {
  const isBorrowing = values.type === "borrowing";
  const isLending = values.type === "lending";
  const isDebtType = isBorrowing || isLending;

  const partyLabel = isBorrowing
    ? "Lender / Party Name"
    : isLending
      ? "Borrower / Party Name"
      : "Merchant / Recipient";

  const partyPlaceholder = isBorrowing
    ? "e.g., Groww MTF or Friend's Name"
    : isLending
      ? "e.g., Friend's Name or Colleague"
      : "Merchant or Recipient legal name";

  const titlePlaceholder = isBorrowing
    ? values.debtMode === "repay"
      ? "e.g., MTF Funding Released or Loan Repayment"
      : "e.g., Groww MTF Funding or Personal Loan"
    : isLending
      ? values.debtMode === "repay"
        ? "e.g., Loan Repayment Received"
        : "e.g., Loan to Friend or Advance"
      : "e.g. Swiggy Gourmet Dinner with Team";

  return (
    <div className="space-y-3.5">
      {/* Debt Mode Segmented Toggle inside Borrowing & Lending tabs */}
      {isDebtType && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1.5 dark:border-slate-800 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => onDebtModeChange("new")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
              values.debtMode === "new"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            {isBorrowing ? "New Borrow" : "New Lend"}
          </button>
          <button
            type="button"
            onClick={() => onDebtModeChange("repay")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
              values.debtMode === "repay"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            {isBorrowing ? "Repay Borrow" : "Receive Repayment"}
          </button>
        </div>
      )}

      {/* Repayment Selector (shown in Repay Borrow / Receive Repayment mode) */}
      {isDebtType && values.debtMode === "repay" && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isBorrowing
                ? "Select Borrowed Balance to Repay"
                : "Select Lent Balance to Receive"}
            </label>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Auto-fills remaining balance
            </span>
          </div>

          <select
            value={values.repaymentTargetKey}
            onChange={(e) => onSelectRepaymentTarget(e.target.value)}
            disabled={openDebtsLoading}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:bg-slate-900"
          >
            <option value="">
              {openDebtsLoading
                ? "Loading open balances..."
                : openDebts && openDebts.records.length > 0
                  ? "-- Select Party (FIFO) or Specific Entry --"
                  : "-- No open balances found (enter party manually) --"}
            </option>

            {openDebts && openDebts.byCounterparty.length > 0 && (
              <optgroup label="By Counterparty (FIFO Auto-Settle)">
                {openDebts.byCounterparty.map((c) => (
                  <option
                    key={`fifo:${c.counterpartyName}`}
                    value={`fifo:${c.counterpartyName}`}
                  >
                    {c.counterpartyName} (Outstanding:{" "}
                    {formatINR(c.totalOutstanding)} • {c.openCount} open)
                  </option>
                ))}
              </optgroup>
            )}

            {openDebts && openDebts.records.length > 0 && (
              <optgroup label="Specific Open Entries (1-to-1 Settle)">
                {openDebts.records.map((r) => (
                  <option key={`tx:${r.id}`} value={`tx:${r.id}`}>
                    {r.counterpartyName} — {formatINR(r.remainingAmount)} left (
                    {new Date(r.transactionDate).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                    )
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {openDebtsError && (
            <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
              {openDebtsError}
            </p>
          )}
        </div>
      )}

      {/* Title / Description */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Title / Description
          </label>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {isDebtType ? "Optional purpose or reference" : "Merchant or Payee purpose"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:focus-within:bg-slate-900/60">
          <svg
            className="h-4 w-4 shrink-0 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="17" y1="10" x2="3" y2="10" />
            <line x1="21" y1="6" x2="3" y2="6" />
            <line x1="21" y1="14" x2="3" y2="14" />
            <line x1="17" y1="18" x2="3" y2="18" />
          </svg>
          <input
            type="text"
            value={values.title}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder={titlePlaceholder}
            className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none dark:text-slate-100"
          />
        </div>
      </div>

      {/* Row 1: Date & Time + Account / Payment Source */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <TransactionDatePicker
          date={values.date}
          time={values.time}
          onDateChange={(val) => updateField("date", val)}
          onTimeChange={(val) => updateField("time", val)}
        />

        <AccountSelector
          accountId={values.accountId}
          accounts={accounts}
          loading={accountsLoading}
          error={accountsError}
          onChange={(id) => updateField("accountId", id)}
        />
      </div>

      {/* Row 2: Destination account for transfers, category hidden for Borrowing/Lending */}
      <div
        className={`grid grid-cols-1 gap-3.5 ${
          isDebtType ? "" : "sm:grid-cols-2"
        }`}
      >
        {values.type === "transfer" ? (
          <AccountSelector
            accountId={values.toAccountId}
            label="Transfer To"
            excludeAccountId={values.accountId}
            accounts={accounts}
            loading={accountsLoading}
            error={accountsError}
            onChange={(id) => updateField("toAccountId", id)}
          />
        ) : !isDebtType ? (
          <TransactionCategorySelector
            categoryId={values.categoryId}
            categories={categories}
            loading={categoriesLoading}
            error={categoriesError}
            onChange={(id) => updateField("categoryId", id)}
          />
        ) : null}
        <PaymentMethodSelector
          merchant={values.merchant}
          isAutoTagged={values.isAutoTagged}
          label={partyLabel}
          placeholder={partyPlaceholder}
          onChange={(val) => updateField("merchant", val)}
        />
      </div>

      {/* Collapsible Additional Details & Attachments */}
      <AdditionalDetailsSection
        expanded={isDetailsExpanded}
        onToggle={onToggleDetails}
        tags={values.tags}
        onAddTag={onAddTag}
        onRemoveTag={onRemoveTag}
        utrNumber={values.utrNumber}
        onUtrChange={(val) => updateField("utrNumber", val)}
        notes={values.notes}
        onNotesChange={(val) => updateField("notes", val)}
        attachment={values.attachment}
        onAttachmentChange={onAttachmentChange}
      />
    </div>
  );
}
