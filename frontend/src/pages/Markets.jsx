import { useMemo, useState } from "react";
import {
  Search,
  Star,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Activity,
  Bookmark,
} from "lucide-react";

function Markets({ stocks = [], watchlist = [], onToggleWatchlist, onTrade }) {
  const [searchTerm, setSearchTerm] = useState("");

  // Format values as Indian Rupees.
  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value) || 0);

  // Filter stocks by company name or stock symbol.
  const filteredStocks = useMemo(() => {
    const searchValue = searchTerm.trim().toLowerCase();

    if (!searchValue) {
      return stocks;
    }

    return stocks.filter((stock) => {
      const symbol = String(stock.symbol || "").toLowerCase();
      const name = String(stock.name || "").toLowerCase();

      return symbol.includes(searchValue) || name.includes(searchValue);
    });
  }, [stocks, searchTerm]);

  // Calculate market statistics.
  const positiveStocks = stocks.filter(
    (stock) => Number(stock.change) >= 0,
  ).length;

  const negativeStocks = stocks.length - positiveStocks;

  return (
    <section className="markets-page">
      {/* Market introduction */}
      <div className="markets-intro">
        <div>
          <div className="eyebrow">MARKET EXPLORER</div>
          <h3>Explore the Markets</h3>
          <p>
            Discover stocks, monitor price movements and find your next trading
            opportunity.
          </p>
        </div>

        <div className="markets-status">
          <span className="status-dot" />
          Sample market data
        </div>
      </div>

      {/* Market statistics */}
      <div className="markets-stats">
        <article className="market-stat-card">
          <div className="market-stat-icon blue-icon">
            <Activity size={20} />
          </div>
          <span>Available stocks</span>
          <strong>{stocks.length}</strong>
          <small>Stocks in this demo market</small>
        </article>

        <article className="market-stat-card">
          <div className="market-stat-icon green-icon">
            <TrendingUp size={20} />
          </div>
          <span>Positive movers</span>
          <strong className="positive-change">{positiveStocks}</strong>
          <small>Showing positive change</small>
        </article>

        <article className="market-stat-card">
          <div className="market-stat-icon red-icon">
            <TrendingDown size={20} />
          </div>
          <span>Negative movers</span>
          <strong className="negative-change">{negativeStocks}</strong>
          <small>Showing negative change</small>
        </article>

        <article className="market-stat-card">
          <div className="market-stat-icon purple-icon">
            <Star size={20} />
          </div>
          <span>Saved stocks</span>
          <strong>{watchlist.length}</strong>
          <small>Your personal watchlist</small>
        </article>
      </div>

      {/* Stock search toolbar */}
      <div className="markets-toolbar">
        <div>
          <h3>All stocks</h3>
          <p>Browse and manage your market watchlist</p>
        </div>

        <div className="search-box markets-search">
          <Search size={16} />

          <input
            type="search"
            placeholder="Search by company or symbol..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Search stocks by company name or symbol"
          />
        </div>
      </div>

      {/* Stocks table */}
      <div className="panel markets-table-panel">
        <div className="markets-table">
          <div className="markets-table-header">
            <span>Company</span>
            <span>Market price</span>
            <span>Change</span>
            <span>Watchlist</span>
            <span>Action</span>
          </div>

          {filteredStocks.length > 0 ? (
            filteredStocks.map((stock) => {
              const isWatched = watchlist.some(
                (item) => item.symbol === stock.symbol,
              );

              const price = Number(stock.price) || 0;
              const change = Number(stock.change) || 0;
              const isPositive = change >= 0;

              return (
                <div className="markets-row" key={stock.symbol}>
                  {/* Company details */}
                  <div className="markets-company">
                    <div className="stock-symbol-icon">
                      {String(stock.symbol || "?").slice(0, 1)}
                    </div>

                    <div>
                      <strong>{stock.symbol}</strong>
                      <small>{stock.name}</small>
                    </div>
                  </div>

                  {/* Current sample price */}
                  <strong className="stock-price">
                    {formatCurrency(price)}
                  </strong>

                  {/* Price movement */}
                  <span
                    className={
                      isPositive ? "positive-change" : "negative-change"
                    }
                  >
                    {isPositive ? (
                      <TrendingUp size={15} />
                    ) : (
                      <TrendingDown size={15} />
                    )}
                    {isPositive ? "+" : ""}
                    {change.toFixed(2)}%
                  </span>

                  {/* Save or remove from watchlist */}
                  <button
                    type="button"
                    className={`markets-watch-button ${
                      isWatched ? "watch-active" : ""
                    }`}
                    onClick={() => onToggleWatchlist?.(stock.symbol)}
                    aria-label={
                      isWatched
                        ? `Remove ${stock.symbol} from watchlist`
                        : `Save ${stock.symbol} to watchlist`
                    }
                    aria-pressed={isWatched}
                    title={
                      isWatched ? "Remove from watchlist" : "Save to watchlist"
                    }
                  >
                    <Bookmark
                      size={19}
                      strokeWidth={2}
                      fill={isWatched ? "currentColor" : "none"}
                    />
                  </button>

                  {/* Navigate to trading */}
                  <button
                    type="button"
                    className="markets-trade-button"
                    onClick={() => onTrade?.(stock.symbol)}
                  >
                    Trade
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              );
            })
          ) : (
            <div className="empty-state">
              No matching stocks found. Try another search.
            </div>
          )}
        </div>

        {/* Table footer */}
        <div className="markets-table-footer">
          <span>{filteredStocks.length} stocks displayed</span>

          <span>Prices are illustrative, not live market quotes</span>
        </div>
      </div>

      {/* Market data disclaimer */}
      <div className="markets-disclaimer">
        <Activity size={16} />

        <p>
          Stock prices and percentage changes shown here are sample values for
          paper trading practice. They are not real-time market data.
        </p>
      </div>
    </section>
  );
}

export default Markets;
