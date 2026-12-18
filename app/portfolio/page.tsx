import StandardPortfolio from "../StandardPortfolio";
import { contentFrom, loadContent } from "../content";

export default async function PortfolioPage() {
  const content = await loadContent().catch(() => contentFrom({}));
  return <StandardPortfolio content={content} />;
}
