import PortfolioView from "@/components/PortfolioView";
import { indiaMarket } from "@/lib/markets";

export default function IndianPortfolio() {
  return <PortfolioView market={indiaMarket} />;
}
