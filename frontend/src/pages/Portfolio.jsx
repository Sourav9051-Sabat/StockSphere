
import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  PackageOpen,
} from "lucide-react";
import "./Portfolio.css";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function Portfolio({ holdings = [], totalInvested = 0 }) {
  const totalShares = holdings.reduce(
    (total, holding) => total + Number(holding.quantity || 0),
    0,
  );

  return (
    <div className="portfolio-page">
      <section className="portfolio-intro">
        <div>
          <div className="eyebrow">YOUR INVESTMENTS</div>
          <h2>My Portfolio</h2>
          <p>Track your stock holdings and invested capital.</p>
        </div>

        <div className="portfolio-status">
          <span className="status-dot" />
          Paper trading account
        </div>
      </section>

      <section className="portfolio-stats">
        {/* Total Invested */}
        <article className="portfolio-stat-card portfolio-highlight-card">
          <div className="portfolio-stat-heading">
            <span>Total invested</span>
            <div className="portfolio-stat-icon blue-icon">
              <BriefcaseBusiness size={19} />
            </div>
          </div>

          <h3>{formatCurrency(totalInvested)}</h3>
          <p>Capital used to purchase stocks</p>
        </article>

        {/* Total Holdings */}
        <article className="portfolio-stat-card portfolio-highlight-card">
          <div className="portfolio-stat-heading">
            <span>Total holdings</span>
            <div className="portfolio-stat-icon green-icon">
              <ChartNoAxesCombined size={19} />
            </div>
          </div>

          <h3>{holdings.length}</h3>
          <p>Different stocks in your portfolio</p>
        </article>

        {/* Total Shares */}
        <article className="portfolio-stat-card portfolio-highlight-card">
          <div className="portfolio-stat-heading">
            <span>Total shares</span>
            <div className="portfolio-stat-icon">
              <PackageOpen size={19} />
            </div>
          </div>

          <h3>{totalShares.toLocaleString("en-IN")}</h3>
          <p>Total quantity across all holdings</p>
        </article>
      </section>

      <section className="panel portfolio-holdings-panel">
        <div className="panel-heading">
          <div>
            <h3>Your holdings</h3>
            <p>Stocks currently owned in your account</p>
          </div>

          <span className="portfolio-holding-count">
            {holdings.length} stocks
          </span>
        </div>

        {holdings.length > 0 ? (
          <div className="portfolio-table-wrapper">
            <table className="portfolio-table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th>Quantity</th>
                  <th>Average price</th>
                  <th>Invested value</th>
                </tr>
              </thead>

              <tbody>
                {holdings.map((holding) => (
                  <tr key={holding.symbol}>
                    <td>
                      <div className="portfolio-stock">
                        <div className="stock-symbol-icon">
                          {holding.symbol.slice(0, 2)}
                        </div>
                        <strong>{holding.symbol}</strong>
                      </div>
                    </td>

                    <td>
                      {Number(holding.quantity).toLocaleString("en-IN")}
                    </td>

                    <td>{formatCurrency(holding.averagePrice)}</td>

                    <td className="portfolio-invested-value">
                      {formatCurrency(holding.investedValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="portfolio-empty-state">
            <div className="portfolio-empty-icon">
              <BriefcaseBusiness size={25} />
            </div>

            <h3>No investments yet</h3>

            <p>
              Your purchased stocks will appear here after you complete your
              first trade.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default Portfolio;
