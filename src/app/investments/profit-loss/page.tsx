import { ProfitLossView } from "@/features/investments/profit-loss/ProfitLossView";

export const metadata = {
  title: "Profit & Loss | LedgerFlow",
  description:
    "Review realized profit or loss along with brokerage charges and taxes paid for every sold share.",
};

export default function ProfitLossPage() {
  return <ProfitLossView />;
}
