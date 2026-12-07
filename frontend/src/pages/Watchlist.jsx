import { useMemo, useState } from "react";
import { Search, Star, TrendingUp, TrendingDown } from "lucide-react";

function Watchlist({ watchlist, stocks, onRemove }) {
  const [searchTerm, setSearchTerm] = useState("");

  const savedStocks = useMemo(() => {
    return watchlist
      .map((item) => {
        const marketStock = stocks.find(
          (stock) => stock.symbol === item.symbol,
        );

        return {
          ...item,
          name: marketStock?.name || item.symbol,
          price: marketStock?.price ?? null,
          change: marketStock?.change ?? null,
        };
      })
      .filter(
        (stock) =>
          stock.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
          stock.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );
  }, [watchlist, stocks, searchTerm]);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value) || 0);

  return (
    <section className="watchlist-page">
      <div className="watchlist-intro">
        <div>
          <div className="eyebrow">YOUR SAVED STOCKS</div>
          <h3>My Watchlist</h3>
          <p>Keep track of the stocks you are interested in.</p>
        </div>

        <div className="watchlist-total">
          <Star size={19} />
          <span>{watchlist.length} Saved stocks</span>
        </div>
      </div>

      <div className="watchlist-toolbar">
        <div>
          <h3>Saved companies</h3>
          <p>Your personal stock tracking list</p>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search saved stocks..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>

      <div className="panel watchlist-table-panel">
        {savedStocks.length > 0 ? (
          <div className="watchlist-table">
            <div className="watchlist-table-header">
              <span>Company</span>
              <span>Market price</span>
              <span>Change</span>
              <span>Action</span>
            </div>

            {savedStocks.map((stock) => (
              <div className="watchlist-row" key={stock._id}>
                <div className="watchlist-company">
                  <div className="stock-symbol-icon">
                    {stock.symbol.slice(0, 1)}
                  </div>

                  <div>
                    <strong>{stock.symbol}</strong>
                    <small>{stock.name}</small>
                  </div>
                </div>

                <strong className="stock-price">
                  {stock.price === null
                    ? "Price unavailable"
                    : formatCurrency(stock.price)}
                </strong>

                {stock.change === null ? (
                  <span className="chart-neutral">--</span>
                ) : (
                  <span
                    className={
                      stock.change >= 0 ? "positive-change" : "negative-change"
                    }
                  >
                    {stock.change >= 0 ? (
                      <TrendingUp size={15} />
                    ) : (
                      <TrendingDown size={15} />
                    )}
                    {stock.change >= 0 ? "+" : ""}
                    {stock.change.toFixed(2)}%
                  </span>
                )}

                <button
                  className="watchlist-remove"
                  onClick={() => onRemove(stock.symbol)}
                  aria-label={`Remove ${stock.symbol} from watchlist`}
                  title="Remove from watchlist"
                >
                  <Star size={17} fill="currentColor" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="watchlist-empty">
            <div className="watchlist-empty-icon">
              <Star size={27} />
            </div>

            <h3>
              {watchlist.length === 0
                ? "Your watchlist is empty"
                : "No matching stocks found"}
            </h3>

            <p>
              {watchlist.length === 0
                ? "Visit Markets and select the star icon to save stocks here."
                : "Try searching with another stock symbol or company name."}
            </p>
          </div>
        )}
      </div>

      <div className="watchlist-disclaimer">
        <span>Prices are illustrative, not live market quotes.</span>
        <span>{savedStocks.length} stocks displayed</span>
      </div>
    </section>
  );
}

export default Watchlist;
