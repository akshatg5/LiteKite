import PortfolioView from "@/components/PortfolioView";
import { usMarket } from "@/lib/markets";

export default function Portfolio() {
  return <PortfolioView market={usMarket} />;
}
