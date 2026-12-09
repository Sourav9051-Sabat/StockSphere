import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import { useAuth } from "./context/useAuth";
import api from "./services/api";
import Watchlist from "./pages/Watchlist";
import Markets from "./pages/Markets";
import Portfolio from "./pages/Portfolio";
import Alerts from "./pages/Alerts";
import SettingsPage from "./pages/Settings";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import Support from "./pages/Support";
import "./App.css";

const initialStocks = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries",
    price: 1482.5,
    change: 1.82,
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services",
    price: 3245.8,
    change: 0.95,
  },
  {
    symbol: "INFY",
    name: "Infosys Limited",
    price: 1568.4,
    change: -0.64,
  },
  {
    symbol: "HDFCBANK",
    name: "HDFC Bank",
    price: 1765.25,
    change: 1.24,
  },
  {
    symbol: "ICICIBANK",
    name: "ICICI Bank",
    price: 1298.7,
    change: -0.32,
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Markets", icon: ChartNoAxesCombined },
  { label: "Portfolio", icon: BriefcaseBusiness },
  { label: "Watchlist", icon: Star },
  { label: "Alerts", icon: Bell },
  { label: "Transactions", icon: Clock3 },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const userInitials = user?.name
    ? user.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "SS";

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Trader";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const [activePage, setActivePage] = useState("Overview");
  const [stocks] = useState(initialStocks);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStock, setSelectedStock] = useState("TCS");
  const [orderType, setOrderType] = useState("BUY");
  const [quantity, setQuantity] = useState("1");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [watchlist, setWatchlist] = useState([]);
  const [isUpdatingWatchlist, setIsUpdatingWatchlist] = useState(false);

  const [notification, setNotification] = useState("");

  const [walletBalance, setWalletBalance] = useState(null);
  const [portfolio, setPortfolio] = useState([]);
  const [totalInvested, setTotalInvested] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedStockData = stocks.find(
    (stock) => stock.symbol === selectedStock,
  );

  const filteredStocks = useMemo(
    () =>
      stocks.filter(
        (stock) =>
          stock.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
          stock.name.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [stocks, searchTerm],
  );

  // Display a notification message.
  const showNotification = useCallback((message) => {
    setNotification(message);
    window.setTimeout(() => setNotification(""), 3000);
  }, []);

  // Load wallet, portfolio and order history.
  const refreshAccountData = useCallback(async () => {
    try {
      const [walletResponse, portfolioResponse, historyResponse] =
        await Promise.all([
          api.get("/wallet"),
          api.get("/portfolio"),
          api.get("/order-history"),
        ]);

      setWalletBalance(walletResponse.data.wallet.balance);
      setPortfolio(portfolioResponse.data.holdings || []);
      setTotalInvested(portfolioResponse.data.totalInvestedValue || 0);
      setTransactions(historyResponse.data.orders || []);
    } catch (error) {
      console.error("Account data loading failed:", error);

      showNotification(
        error.response?.data?.message || "Unable to load your account data.",
      );
    }
  }, [showNotification]);

  // Load saved watchlist from backend.
  const refreshWatchlist = useCallback(async () => {
    try {
      const response = await api.get("/watchlist");
      setWatchlist(response.data.stocks || []);
    } catch (error) {
      console.error("Watchlist loading failed:", error);

      showNotification(
        error.response?.data?.message || "Unable to load your watchlist.",
      );
    }
  }, [showNotification]);

  // Load account information and watchlist when the dashboard opens.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void refreshAccountData();
      void refreshWatchlist();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [refreshAccountData, refreshWatchlist]);

  const realizedProfitLoss = transactions.reduce(
    (total, transaction) => total + (transaction.realizedProfitLoss || 0),
    0,
  );

  const accountValue = (walletBalance ?? 0) + totalInvested;

  // Add or remove stocks from the persistent backend watchlist.
  const toggleWatchlist = async (symbol) => {
    if (isUpdatingWatchlist) {
      return;
    }

    const existingStock = watchlist.find((stock) => stock.symbol === symbol);

    try {
      setIsUpdatingWatchlist(true);

      if (existingStock) {
        await api.delete(`/watchlist/${existingStock._id}`);

        setWatchlist((current) =>
          current.filter((stock) => stock._id !== existingStock._id),
        );

        showNotification(`${symbol} removed from watchlist.`);
      } else {
        const response = await api.post("/watchlist", {
          symbol,
        });

        setWatchlist((current) => [response.data.stock, ...current]);

        showNotification(`${symbol} added to watchlist.`);
      }
    } catch (error) {
      console.error("Watchlist update failed:", error);

      showNotification(
        error.response?.data?.message || "Unable to update your watchlist.",
      );
    } finally {
      setIsUpdatingWatchlist(false);
    }
  };

  // Execute BUY or SELL paper trade.
  const handleOrder = async (event) => {
    event.preventDefault();

    const parsedQuantity = Number(quantity);

    if (
      !selectedStockData ||
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 1
    ) {
      showNotification("Please enter a valid quantity.");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await api.post("/orders", {
        symbol: selectedStock,
        orderType,
        quantity: parsedQuantity,
      });

      await refreshAccountData();

      showNotification(
        `${orderType} order executed successfully: ${parsedQuantity} ${selectedStock} share(s).`,
      );

      setQuantity("1");

      console.log("Order executed:", response.data.order);
    } catch (error) {
      console.error("Order execution failed:", error);

      showNotification(
        error.response?.data?.message ||
          "Order execution failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Navigate between dashboard pages.
  const handleNavigation = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setProfileMenuOpen(false);
  };

  // Open the wallet section on the Overview dashboard.
  const handleOpenWallet = () => {
    handleNavigation("Overview");

    window.setTimeout(() => {
      document.querySelector(".wallet-card")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
  };

  const handleMarketTrade = (symbol) => {
    setSelectedStock(symbol);
    setActivePage("Overview");
  };

  // Render the complete transaction history.
  const renderTransactions = () => (
    <div className="dashboard-content">
      <section className="panel transactions-page-panel">
        <div className="panel-heading">
          <div>
            <h3>Transaction history</h3>
            <p>All your executed paper trades</p>
          </div>

          <div className="stat-indicator neutral-indicator">
            {transactions.length} orders
          </div>
        </div>

        {transactions.length > 0 ? (
          <div className="stock-table transaction-history-table">
            <div className="stock-table-header">
              <span>Stock</span>
              <span>Quantity</span>
              <span>Amount</span>
              <span>Type</span>
            </div>

            {transactions.map((transaction) => (
              <div
                className="stock-row transaction-history-row"
                key={transaction._id}
              >
                <div className="transaction-details">
                  <strong>{transaction.symbol}</strong>
                  <small>
                    {transaction.createdAt
                      ? new Date(transaction.createdAt).toLocaleString("en-IN")
                      : "Date unavailable"}
                  </small>
                </div>

                <strong>{transaction.quantity} shares</strong>

                <strong className="stock-price">
                  {formatCurrency(transaction.totalAmount)}
                </strong>

                <span
                  className={
                    transaction.orderType === "BUY"
                      ? "positive-change"
                      : "negative-change"
                  }
                >
                  {transaction.orderType}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            No transactions found. Place your first paper trade!
          </div>
        )}
      </section>
    </div>
  );

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Activity size={23} />
          </div>

          <div>
            <h1>StockSphere</h1>
            <span>PAPER TRADING</span>
          </div>

          <button
            className="icon-button sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? "nav-active" : ""}`}
              onClick={() => handleNavigation(label)}
            >
              <Icon size={19} />
              <span>{label}</span>

              {label === "Watchlist" && (
                <span className="nav-count">{watchlist.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">PREFERENCES</div>

          <button
            className={`nav-item ${
              activePage === "Settings" ? "nav-active" : ""
            }`}
            onClick={() => handleNavigation("Settings")}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <button
            className={`nav-item ${
              activePage === "Help & Support" ? "nav-active" : ""
            }`}
            onClick={() => handleNavigation("Help & Support")}
          >
            <CircleHelp size={19} />
            <span>Help & Support</span>
          </button>

          <div className="account-card">
            <div className="avatar">{userInitials}</div>

            <div className="account-details">
              <strong>{user?.name || "StockSphere User"}</strong>
              <span>{user?.email || "Free account"}</span>
            </div>

            <button
              className="icon-button"
              aria-label="Logout"
              title="Logout"
              onClick={handleLogout}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div>
              <div className="breadcrumb">Workspace / {activePage}</div>
              <h2>{activePage}</h2>
            </div>
          </div>

          <div className="topbar-right">
            <div className="market-status">
              <span className="status-dot" />
              Market data demo
            </div>

            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => handleNavigation("Notifications")}
            >
              <Bell size={19} />
              <span />
            </button>

            {/* Interactive profile dropdown */}
            <div
              className="profile-menu-container"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setProfileMenuOpen(false);
                }
              }}
            >
              <button
                type="button"
                className="topbar-avatar profile-avatar-button"
                onClick={() => setProfileMenuOpen((current) => !current)}
                aria-label="Open profile menu"
                aria-expanded={profileMenuOpen}
                aria-haspopup="true"
              >
                {userInitials}
                <ChevronDown size={14} />
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-header">
                    <div className="avatar">{userInitials}</div>

                    <div>
                      <strong>{user?.name || "StockSphere User"}</strong>
                      <span>{user?.email || "Free account"}</span>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => handleNavigation("My Profile")}
                  >
                    <UserRound size={17} />
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={handleOpenWallet}
                  >
                    <Wallet size={17} />
                    <span>My Wallet</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => handleNavigation("Settings")}
                  >
                    <Settings size={17} />
                    <span>Account Settings</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => handleNavigation("Notifications")}
                  >
                    <Bell size={17} />
                    <span>Notifications</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => handleNavigation("Help & Support")}
                  >
                    <CircleHelp size={17} />
                    <span>Help & Support</span>
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-dropdown-item profile-logout"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut size={17} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {activePage === "Notifications" ? (
          <div className="dashboard-content">
            <Notifications />
          </div>
        ) : activePage === "My Profile" ? (
          <div className="dashboard-content">
            <Profile user={user} />
          </div>
        ) : activePage === "Settings" ? (
          <div className="dashboard-content">
            <SettingsPage user={user} onLogout={handleLogout} />
          </div>
        ) : activePage === "Help & Support" ? (
          <Support />
        ) : activePage === "Alerts" ? (
          <div className="dashboard-content">
            <Alerts />
          </div>
        ) : activePage === "Watchlist" ? (
          <div className="dashboard-content">
            <Watchlist
              watchlist={watchlist}
              stocks={stocks}
              onRemove={toggleWatchlist}
            />
          </div>
        ) : activePage === "Markets" ? (
          <div className="dashboard-content">
            <Markets
              stocks={stocks}
              watchlist={watchlist}
              onToggleWatchlist={toggleWatchlist}
              onTrade={handleMarketTrade}
            />
          </div>
        ) : activePage === "Portfolio" ? (
          <div className="dashboard-content">
            <Portfolio holdings={portfolio} totalInvested={totalInvested} />
          </div>
        ) : activePage === "Transactions" ? (
          renderTransactions()
        ) : (
          <div className="dashboard-content">
            <section className="welcome-section">
              <div>
                <div className="eyebrow">YOUR TRADING SPACE</div>
                <h3>
                  Welcome back, {firstName} <span>👋</span>
                </h3>
                <p>
                  Track the market, manage your portfolio and practice trading.
                </p>
              </div>

              <div className="demo-label">
                <ShieldCheck size={16} />
                Virtual trading environment
              </div>
            </section>

            <section className="stats-grid">
              <article className="stat-card wallet-card">
                <div className="stat-heading">
                  <span>Available balance</span>
                  <div className="stat-icon blue-icon">
                    <Wallet size={19} />
                  </div>
                </div>

                <div className="stat-value">
                  {walletBalance === null
                    ? "Loading..."
                    : formatCurrency(walletBalance)}
                </div>

                <div className="stat-caption">
                  Available virtual wallet balance
                </div>

                <div className="stat-footer">
                  <span className="stat-indicator neutral-indicator">INR</span>
                  <span>Paper trading funds</span>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-heading">
                  <span>Portfolio value</span>
                  <div className="stat-icon purple-icon">
                    <BriefcaseBusiness size={19} />
                  </div>
                </div>

                <div className="stat-value">
                  {formatCurrency(totalInvested)}
                </div>

                <div className="stat-caption">
                  Holdings cost basis, not live market value
                </div>

                <div className="stat-footer">
                  <span className="stat-indicator neutral-indicator">
                    {portfolio.length} stocks
                  </span>
                  <span>Active holdings</span>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-heading">
                  <span>Total invested</span>
                  <div className="stat-icon orange-icon">
                    <ChartNoAxesCombined size={19} />
                  </div>
                </div>

                <div className="stat-value">
                  {formatCurrency(totalInvested)}
                </div>

                <div className="stat-caption">Capital used for trades</div>

                <div className="stat-footer">
                  <span className="stat-indicator neutral-indicator">
                    {portfolio.length} stocks
                  </span>
                  <span>Active holdings</span>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-heading">
                  <span>Total profit / loss</span>
                  <div className="stat-icon green-icon">
                    <Activity size={19} />
                  </div>
                </div>

                <div className="stat-value">
                  {formatCurrency(realizedProfitLoss)}
                </div>

                <div className="stat-caption">
                  Realized profit / loss from orders
                </div>

                <div className="stat-footer">
                  <span className="stat-indicator neutral-indicator">
                    Realized
                  </span>
                  <span>{transactions.length} orders</span>
                </div>
              </article>
            </section>

            <section className="content-grid">
              <article className="panel portfolio-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Portfolio performance</h3>
                    <p>Wallet balance plus holdings cost basis</p>
                  </div>

                  <button className="period-button">
                    Last 7 days <ChevronDown size={15} />
                  </button>
                </div>

                <div className="chart-summary">
                  <div>
                    <span>Current account value</span>
                    <strong>{formatCurrency(accountValue)}</strong>
                  </div>

                  <span className="chart-neutral">
                    {transactions.length > 0
                      ? `${transactions.length} executed orders`
                      : "No trading activity yet"}
                  </span>
                </div>

                <div className="chart-area">
                  <div className="chart-y-labels">
                    <span>₹1.0L</span>
                    <span>₹75K</span>
                    <span>₹50K</span>
                    <span>₹25K</span>
                    <span>₹0</span>
                  </div>

                  <div className="chart-visual">
                    <div className="chart-grid-lines">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>

                    <svg
                      viewBox="0 0 700 190"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Illustrative flat portfolio chart"
                    >
                      <defs>
                        <linearGradient
                          id="chartFill"
                          x1="0"
                          x2="0"
                          y1="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#43c982"
                            stopOpacity="0.22"
                          />
                          <stop
                            offset="100%"
                            stopColor="#43c982"
                            stopOpacity="0"
                          />
                        </linearGradient>
                      </defs>

                      <path
                        d="M0 92 L700 92 L700 190 L0 190 Z"
                        fill="url(#chartFill)"
                      />

                      <path
                        d="M0 92 L700 92"
                        fill="none"
                        stroke="#43c982"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                      />
                    </svg>

                    <div className="chart-x-labels">
                      <span>Nov 27</span>
                      <span>Nov 29</span>
                      <span>Dec 01</span>
                      <span>Dec 03</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="panel order-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Quick trade</h3>
                    <p>Practice a paper trade</p>
                  </div>

                  <div className="trade-icon">
                    <Activity size={18} />
                  </div>
                </div>

                <form className="trade-form" onSubmit={handleOrder}>
                  <div className="order-toggle">
                    <button
                      type="button"
                      className={orderType === "BUY" ? "buy-active" : ""}
                      onClick={() => setOrderType("BUY")}
                    >
                      <ArrowDownLeft size={16} /> Buy
                    </button>

                    <button
                      type="button"
                      className={orderType === "SELL" ? "sell-active" : ""}
                      onClick={() => setOrderType("SELL")}
                    >
                      <ArrowUpRight size={16} /> Sell
                    </button>
                  </div>

                  <label htmlFor="stock-select">Select stock</label>

                  <select
                    id="stock-select"
                    value={selectedStock}
                    onChange={(event) => setSelectedStock(event.target.value)}
                  >
                    {stocks.map((stock) => (
                      <option key={stock.symbol} value={stock.symbol}>
                        {stock.symbol} — {stock.name}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="quantity">Quantity</label>

                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    required
                  />

                  <div className="order-estimate">
                    <span>Indicative price</span>
                    <strong>
                      {formatCurrency(selectedStockData?.price ?? 0)}
                    </strong>
                  </div>

                  <div className="order-estimate">
                    <span>Estimated total</span>
                    <strong>
                      {formatCurrency(
                        (selectedStockData?.price ?? 0) *
                          (Number(quantity) || 0),
                      )}
                    </strong>
                  </div>

                  <button
                    className={`submit-order ${
                      orderType === "SELL" ? "submit-sell" : ""
                    }`}
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Processing order..."
                      : orderType === "BUY"
                        ? "Place buy order"
                        : "Place sell order"}
                  </button>

                  <p className="trade-disclaimer">
                    Orders use market quotes and virtual trading funds.
                  </p>
                </form>
              </article>
            </section>

            <section className="content-grid lower-grid">
              <article className="panel market-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Market watchlist</h3>
                    <p>Sample Indian equity prices</p>
                  </div>

                  <div className="search-box">
                    <Search size={16} />

                    <input
                      type="search"
                      placeholder="Search stocks"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                    />
                  </div>
                </div>

                <div className="stock-table">
                  <div className="stock-table-header">
                    <span>Stock</span>
                    <span>Market price</span>
                    <span>Daily change</span>
                    <span>Watch</span>
                  </div>

                  {filteredStocks.map((stock) => {
                    const isWatched = watchlist.some(
                      (item) => item.symbol === stock.symbol,
                    );

                    return (
                      <div className="stock-row" key={stock.symbol}>
                        <button
                          className="stock-name"
                          onClick={() => setSelectedStock(stock.symbol)}
                          aria-label={`Select ${stock.symbol}`}
                        >
                          <span className="stock-symbol-icon">
                            {stock.symbol.slice(0, 1)}
                          </span>

                          <strong>{stock.symbol}</strong>
                        </button>

                        <strong className="stock-price">
                          {formatCurrency(stock.price)}
                        </strong>

                        <span
                          className={
                            stock.change >= 0
                              ? "positive-change"
                              : "negative-change"
                          }
                        >
                          {stock.change >= 0 ? "+" : ""}
                          {stock.change.toFixed(2)}%
                        </span>

                        <button
                          className={`watch-button ${
                            isWatched ? "watch-active" : ""
                          }`}
                          onClick={() => toggleWatchlist(stock.symbol)}
                          disabled={isUpdatingWatchlist}
                          aria-label={`${
                            isWatched ? "Remove" : "Add"
                          } ${stock.symbol} ${
                            isWatched ? "from" : "to"
                          } watchlist`}
                          aria-pressed={isWatched}
                        >
                          <Star
                            size={17}
                            fill={isWatched ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                    );
                  })}

                  {filteredStocks.length === 0 && (
                    <div className="empty-state">No matching stocks found.</div>
                  )}
                </div>

                <div className="table-footer">
                  <span>Showing {filteredStocks.length} sample stocks</span>
                  <span>Prices are illustrative, not live quotes</span>
                </div>
              </article>

              <article className="panel transactions-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent transactions</h3>
                    <p>Your executed paper trades</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => handleNavigation("Transactions")}
                  >
                    View all
                  </button>
                </div>

                <div className="transactions-list">
                  {transactions.length > 0 ? (
                    transactions.slice(0, 5).map((transaction) => (
                      <div className="transaction-row" key={transaction._id}>
                        <div
                          className={`transaction-icon ${
                            transaction.orderType === "BUY"
                              ? "transaction-buy"
                              : "transaction-sell"
                          }`}
                        >
                          {transaction.orderType === "BUY" ? (
                            <ArrowDownLeft size={17} />
                          ) : (
                            <ArrowUpRight size={17} />
                          )}
                        </div>

                        <div className="transaction-details">
                          <strong>{transaction.symbol}</strong>
                          <span>
                            {transaction.quantity} shares ·{" "}
                            {new Date(transaction.createdAt).toLocaleString(
                              "en-IN",
                            )}
                          </span>
                        </div>

                        <div className="transaction-amount">
                          <strong>
                            {formatCurrency(transaction.totalAmount)}
                          </strong>

                          <span
                            className={
                              transaction.orderType === "BUY"
                                ? "buy-text"
                                : "sell-text"
                            }
                          >
                            {transaction.orderType}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">
                      No transactions yet. Place your first paper trade!
                    </div>
                  )}
                </div>

                <div className="sample-notice">
                  Showing your actual order history
                </div>
              </article>
            </section>

            <footer className="dashboard-footer">
              <span>
                © 2026 StockSphere. Built for learning and paper trading.
              </span>

              <span>
                <ShieldCheck size={14} /> Virtual funds · No real money involved
              </span>
            </footer>
          </div>
        )}
      </main>

      {notification && (
        <div className="toast-message" role="status">
          <Plus size={17} />
          {notification}

          <button
            onClick={() => setNotification("")}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
