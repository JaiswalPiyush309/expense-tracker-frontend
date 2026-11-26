import { getApiBaseUrl } from "@/lib/api-config";
import { getAccessToken } from "@/lib/storage";

export type ApiTransactionType =
  | "INCOME"
  | "EXPENSE"
  | "TRANSFER"
  | "INVESTMENT"
  | "BORROW"
  | "BORROW_REPAYMENT"
  | "LEND"
  | "LEND_REPAYMENT";

export interface CreateTransactionInput {
  accountId: string;
  categoryId?: string | null;
  toAccountId?: string;
  type: ApiTransactionType;
  amount: number;
  transactionDate: string;
  merchant?: string;
  counterpartyName?: string;
  parentTransactionId?: string;
  note?: string;
  tags?: string[];
}

export interface OpenDebtRecord {
  id: string;
  type: "BORROW" | "LEND";
  counterpartyName: string;
  amount: number;
  remainingAmount: number;
  settlementStatus: "OPEN" | "PARTIAL";
  transactionDate: string;
  accountId: string;
  accountName: string | null;
  note: string | null;
}

export interface OpenDebtCounterpartySummary {
  counterpartyName: string;
  type: "BORROW" | "LEND";
  totalOutstanding: number;
  openCount: number;
}

export interface OpenDebtsResponse {
  records: OpenDebtRecord[];
  byCounterparty: OpenDebtCounterpartySummary[];
}

export interface ApiTransaction {
  id: string;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  type: ApiTransactionType;
  amount: number | string;
  transactionDate: string;
  merchant: string | null;
  note: string | null;
  tags: string[] | null;
  account?: {
    id: string;
    name: string;
    accountNumberLast4: string | null;
  } | null;
  toAccount?: {
    id: string;
    name: string;
    accountNumberLast4: string | null;
  } | null;
  category?: { id: string; name: string } | null;
}

export interface TransactionPage {
  items: ApiTransaction[];
  meta: { total: number; totalPages: number; page: number; limit: number };
}

export interface TransactionFilters {
  type?: ApiTransactionType;
  startDate?: string;
  endDate?: string;
}

export interface TransactionPageFilters extends TransactionFilters {
  page?: number;
  limit?: number;
  relatedAccountId?: string;
}

export async function fetchTransactionsPage(
  filters: TransactionPageFilters = {},
): Promise<TransactionPage> {
  const token = getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  const query = new URLSearchParams({
    page: String(filters.page ?? 1),
    limit: String(filters.limit ?? 10),
  });
  if (filters.type) query.set("type", filters.type);
  if (filters.startDate) query.set("startDate", filters.startDate);
  if (filters.endDate) query.set("endDate", filters.endDate);
  if (filters.relatedAccountId) {
    query.set("relatedAccountId", filters.relatedAccountId);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/transactions?${query.toString()}`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to the transaction server. Check that the backend is running.",
    );
  }

  const body = (await response.json().catch(() => undefined)) as
    | TransactionPage
    | { message?: string }
    | undefined;
  if (!response.ok) {
    throw new Error(
      typeof body === "object" && body && "message" in body
        ? String(body.message)
        : `Unable to load transactions (${response.status}).`,
    );
  }

  return body as TransactionPage;
}

export async function fetchAllTransactions(
  filters: TransactionFilters = {},
): Promise<ApiTransaction[]> {
  const token = getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  const all: ApiTransaction[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const query = new URLSearchParams({ page: String(page), limit: "100" });
    if (filters.type) query.set("type", filters.type);
    if (filters.startDate) query.set("startDate", filters.startDate);
    if (filters.endDate) query.set("endDate", filters.endDate);

    const response = await fetch(
      `${getApiBaseUrl()}/transactions?${query.toString()}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const body = (await response.json().catch(() => undefined)) as
      | TransactionPage
      | { message?: string }
      | undefined;
    if (!response.ok) {
      throw new Error(
        typeof body === "object" && body && "message" in body
          ? String(body.message)
          : `Unable to load transactions (${response.status}).`,
      );
    }

    const result = body as TransactionPage;
    all.push(...result.items);
    totalPages = result.meta.totalPages;
    page += 1;
  } while (page <= totalPages);

  return all;
}

export async function createTransaction(input: CreateTransactionInput): Promise<void> {
  const token = getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/transactions`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Cannot connect to the transaction server. Check that the backend is running.");
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "message" in body
      ? Array.isArray(body.message) ? body.message.join(" ") : String(body.message)
      : `Unable to save transaction (${response.status}).`;
    throw new Error(message);
  }

  if (typeof window !== "undefined") window.dispatchEvent(new Event("transactions:created"));
}

export async function fetchOpenDebts(
  type: "BORROW" | "LEND",
): Promise<OpenDebtsResponse> {
  const token = getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  let response: Response;
  try {
    response = await fetch(
      `${getApiBaseUrl()}/transactions/debts/open?type=${type}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
  } catch {
    throw new Error("Cannot connect to the transaction server. Check that the backend is running.");
  }

  const body = (await response.json().catch(() => undefined)) as
    | OpenDebtsResponse
    | { message?: string }
    | undefined;
  if (!response.ok) {
    throw new Error(
      typeof body === "object" && body && "message" in body
        ? String(body.message)
        : `Unable to load open debts (${response.status}).`,
    );
  }

  return body as OpenDebtsResponse;
}
