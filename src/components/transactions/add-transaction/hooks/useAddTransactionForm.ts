"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AddTransactionFormValues,
  AttachedInvoice,
  DebtMode,
  TransactionTag,
  TransactionType,
} from "../model/types";
import { createInitialTransactionForm } from "../model/data";
import { inferMerchantFromTitle } from "../model/utils";
import { getAccountDropdownOptions } from "@/features/profile/accounts-api";
import type { BankAccountOption } from "../model/types";
import {
  getCategoryOptions,
  type CategoryOption,
  type CategoryType,
} from "@/features/categories/categories-api";
import {
  createTransaction,
  fetchOpenDebts,
  type ApiTransactionType,
  type OpenDebtsResponse,
} from "@/features/transactions/transactions-api";

export function useAddTransactionForm(
  onSuccess?: (values: AddTransactionFormValues) => void,
  initialType: TransactionType = "expense",
) {
  const [values, setValues] = useState<AddTransactionFormValues>(() =>
    createInitialTransactionForm(initialType),
  );
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [accounts, setAccounts] = useState<BankAccountOption[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [openDebts, setOpenDebts] = useState<OpenDebtsResponse | null>(null);
  const [openDebtsLoading, setOpenDebtsLoading] = useState(false);
  const [openDebtsError, setOpenDebtsError] = useState("");

  useEffect(() => {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setValues((current) => ({
      ...current,
      date: current.date || date,
      time: current.time || time,
    }));
  }, []);

  useEffect(() => {
    let active = true;
    getAccountDropdownOptions()
      .then((result) => {
        if (!active) return;
        const options = result.map((account) => ({
          id: account.id,
          bankName: account.bankName ?? account.name,
          maskedNumber: account.accountNumberLast4
            ? `••${account.accountNumberLast4}`
            : "",
          accountType: account.type.replaceAll("_", " "),
          balance: Number(account.currentBalance),
          shortLabel: account.name,
        }));
        setAccounts(options);
        const defaultId =
          result.find((account) => account.isDefault)?.id ??
          options[0]?.id ??
          "";
        setValues((current) => ({
          ...current,
          accountId: options.some((account) => account.id === current.accountId)
            ? current.accountId
            : defaultId,
          toAccountId:
            current.type === "transfer" &&
            (!current.toAccountId || current.toAccountId === defaultId)
              ? (options.find((account) => account.id !== defaultId)?.id ?? "")
              : current.toAccountId,
        }));
      })
      .catch((error: unknown) => {
        if (active)
          setAccountsError(
            error instanceof Error
              ? error.message
              : "Unable to load accounts.",
          );
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryType: CategoryType =
    values.type === "income" || values.type === "borrowing"
      ? "INCOME"
      : "EXPENSE";
  useEffect(() => {
    if (values.type === "borrowing" || values.type === "lending") {
      setCategoriesLoading(false);
      return;
    }
    let active = true;
    setCategoriesLoading(true);
    setCategoriesError("");
    setCategories([]);
    getCategoryOptions(categoryType)
      .then((result) => {
        if (!active) return;
        setCategories(result);
        setValues((current) => ({
          ...current,
          categoryId: result.some(
            (category) => category.id === current.categoryId,
          )
            ? current.categoryId
            : "",
        }));
      })
      .catch((error: unknown) => {
        if (active)
          setCategoriesError(
            error instanceof Error
              ? error.message
              : "Unable to load categories.",
          );
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryType, values.type]);

  // Fetch open debts when in Repay Borrow or Receive Repayment mode
  useEffect(() => {
    const isDebtRepay =
      (values.type === "borrowing" || values.type === "lending") &&
      values.debtMode === "repay";
    if (!isDebtRepay) {
      setOpenDebts(null);
      setOpenDebtsError("");
      setOpenDebtsLoading(false);
      return;
    }

    let active = true;
    setOpenDebtsLoading(true);
    setOpenDebtsError("");
    const debtType = values.type === "borrowing" ? "BORROW" : "LEND";

    fetchOpenDebts(debtType)
      .then((result) => {
        if (active) setOpenDebts(result);
      })
      .catch((error: unknown) => {
        if (active)
          setOpenDebtsError(
            error instanceof Error
              ? error.message
              : "Unable to load open balances.",
          );
      })
      .finally(() => {
        if (active) setOpenDebtsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [values.type, values.debtMode]);

  const selectedAccount = useMemo(
    () => accounts.find((acc) => acc.id === values.accountId) ?? accounts[0],
    [accounts, values.accountId],
  );

  const isLedgerValid = useMemo(() => {
    const baseValid =
      values.amount > 0 &&
      accounts.length > 0 &&
      Boolean(values.accountId) &&
      Boolean(values.date) &&
      Boolean(values.time);

    if (!baseValid) return false;

    if (values.type === "borrowing" || values.type === "lending") {
      return (
        values.merchant.trim().length > 0 || values.title.trim().length > 0
      );
    }

    if (values.type === "transfer") {
      return (
        values.title.trim().length > 0 &&
        Boolean(values.toAccountId) &&
        values.toAccountId !== values.accountId
      );
    }

    return (
      values.title.trim().length > 0 &&
      categories.length > 0 &&
      Boolean(values.categoryId)
    );
  }, [
    accounts.length,
    categories.length,
    values.amount,
    values.title,
    values.merchant,
    values.accountId,
    values.toAccountId,
    values.categoryId,
    values.type,
    values.date,
    values.time,
  ]);

  const updateField = useCallback(
    <K extends keyof AddTransactionFormValues>(
      field: K,
      value: AddTransactionFormValues[K],
    ) => {
      setValues((prev) => {
        const next = { ...prev, [field]: value };
        if (
          field === "title" &&
          typeof value === "string" &&
          prev.type !== "borrowing" &&
          prev.type !== "lending"
        ) {
          const inferred = inferMerchantFromTitle(value);
          if (prev.isAutoTagged || !prev.merchant) {
            next.merchant = inferred ?? "";
            next.isAutoTagged = Boolean(inferred);
          }
        }
        if (field === "merchant") next.isAutoTagged = false;
        if (
          field === "accountId" &&
          typeof value === "string" &&
          value === prev.toAccountId
        ) {
          next.toAccountId =
            accounts.find((account) => account.id !== value)?.id ?? "";
        }
        return next;
      });
      setSubmitError("");
    },
    [accounts],
  );

  const setTransactionType = useCallback(
    (type: TransactionType) => {
      setValues((prev) => ({
        ...prev,
        type,
        debtMode: "new",
        parentTransactionId: "",
        repaymentTargetKey: "",
        toAccountId:
          type === "transfer"
            ? prev.toAccountId && prev.toAccountId !== prev.accountId
              ? prev.toAccountId
              : (accounts.find((account) => account.id !== prev.accountId)?.id ??
                "")
            : "",
        categoryId:
          type === "transfer" || type === "borrowing" || type === "lending"
            ? ""
            : prev.categoryId,
      }));
      setSubmitError("");
    },
    [accounts],
  );

  const setDebtMode = useCallback((mode: DebtMode) => {
    setValues((prev) => ({
      ...prev,
      debtMode: mode,
      parentTransactionId: "",
      repaymentTargetKey: "",
    }));
    setSubmitError("");
  }, []);

  const selectRepaymentTarget = useCallback(
    (targetKey: string) => {
      if (!targetKey) {
        setValues((prev) => ({
          ...prev,
          repaymentTargetKey: "",
          parentTransactionId: "",
        }));
        return;
      }

      if (targetKey.startsWith("fifo:") && openDebts) {
        const partyName = targetKey.slice(5);
        const summary = openDebts.byCounterparty.find(
          (c) => c.counterpartyName === partyName,
        );
        setValues((prev) => ({
          ...prev,
          repaymentTargetKey: targetKey,
          parentTransactionId: "",
          merchant: partyName,
          isAutoTagged: false,
          amount: summary ? summary.totalOutstanding : prev.amount,
        }));
      } else if (targetKey.startsWith("tx:") && openDebts) {
        const txId = targetKey.slice(3);
        const record = openDebts.records.find((r) => r.id === txId);
        if (record) {
          setValues((prev) => ({
            ...prev,
            repaymentTargetKey: targetKey,
            parentTransactionId: record.id,
            merchant: record.counterpartyName,
            isAutoTagged: false,
            amount: record.remainingAmount,
          }));
        }
      }
      setSubmitError("");
    },
    [openDebts],
  );

  const addQuickAmount = useCallback((delta: number) => {
    setValues((prev) => ({
      ...prev,
      amount: Number((prev.amount + delta).toFixed(2)),
    }));
  }, []);

  const clearAmount = useCallback(() => {
    setValues((prev) => ({ ...prev, amount: 0 }));
  }, []);

  const addTag = useCallback((rawLabel: string) => {
    const clean = rawLabel.trim();
    if (!clean) return;
    const formatted = clean.startsWith("#") ? clean : `#${clean}`;
    const newTag: TransactionTag = {
      id: `tag-${Date.now()}`,
      label: formatted,
      tone: "blue",
    };
    setValues((prev) => ({
      ...prev,
      tags: [...prev.tags, newTag],
    }));
  }, []);

  const removeTag = useCallback((id: string) => {
    setValues((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t.id !== id),
    }));
  }, []);

  const setAttachment = useCallback((attachment: AttachedInvoice | null) => {
    setValues((prev) => ({ ...prev, attachment }));
  }, []);

  const resetForm = useCallback(() => {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setValues({ ...createInitialTransactionForm(initialType), date, time });
    setSubmitError("");
  }, [initialType]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!isLedgerValid) return;

      setIsSubmitting(true);
      setSubmitError("");
      try {
        let apiType: ApiTransactionType | undefined;
        if (values.type === "income") apiType = "INCOME";
        else if (values.type === "expense") apiType = "EXPENSE";
        else if (values.type === "transfer") apiType = "TRANSFER";
        else if (values.type === "borrowing") {
          apiType =
            values.debtMode === "repay" ? "BORROW_REPAYMENT" : "BORROW";
        } else if (values.type === "lending") {
          apiType = values.debtMode === "repay" ? "LEND_REPAYMENT" : "LEND";
        }

        if (!apiType) {
          throw new Error(
            "This transaction type is not supported by the backend yet.",
          );
        }

        const transactionDate = new Date(`${values.date}T${values.time}:00`);
        if (Number.isNaN(transactionDate.getTime())) {
          throw new Error("Enter a valid transaction date and time.");
        }

        const isDebtType =
          values.type === "borrowing" || values.type === "lending";
        const counterpartyName = isDebtType
          ? values.merchant.trim() || values.title.trim()
          : undefined;

        await createTransaction({
          accountId: values.accountId,
          ...(apiType === "TRANSFER"
            ? { toAccountId: values.toAccountId, categoryId: null }
            : isDebtType
              ? {
                  categoryId: null,
                  counterpartyName,
                  ...(values.debtMode === "repay" && values.parentTransactionId
                    ? { parentTransactionId: values.parentTransactionId }
                    : {}),
                }
              : { categoryId: values.categoryId }),
          type: apiType,
          amount: values.amount,
          transactionDate: transactionDate.toISOString(),
          merchant:
            values.merchant.trim() || values.title.trim() || counterpartyName,
          note: [values.title.trim(), values.notes.trim()]
            .filter(Boolean)
            .join(" — "),
          tags: values.tags.map((tag) => tag.label),
        });
        onSuccess?.(values);
      } catch (error: unknown) {
        setSubmitError(
          error instanceof Error
            ? error.message
            : "Unable to save this transaction.",
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [isLedgerValid, onSuccess, values],
  );

  return {
    values,
    selectedAccount,
    accounts,
    accountsLoading,
    accountsError,
    categories,
    categoriesLoading,
    categoriesError,
    openDebts,
    openDebtsLoading,
    openDebtsError,
    isDetailsExpanded,
    setIsDetailsExpanded,
    isLedgerValid,
    isSubmitting,
    submitError,
    updateField,
    setTransactionType,
    setDebtMode,
    selectRepaymentTarget,
    addQuickAmount,
    clearAmount,
    addTag,
    removeTag,
    setAttachment,
    resetForm,
    handleSubmit,
  };
}
