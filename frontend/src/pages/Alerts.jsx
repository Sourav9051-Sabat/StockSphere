import { useEffect, useState } from "react";
import {
  BellRing,
  Plus,
  Trash2,
  Power,
  RefreshCw,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import api from "../services/api";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [symbol, setSymbol] = useState("TCS");
  const [targetPrice, setTargetPrice] = useState("");
  const [condition, setCondition] = useState("ABOVE");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load alerts when the page opens.
  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/alerts", { signal: controller.signal })
      .then((response) => {
        setAlerts(response.data.alerts || []);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") {
          return;
        }

        console.error("Unable to load alerts:", err);
        setError(
          err.response?.data?.message || "Unable to load price alerts.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  // Refresh alerts when requested.
  const loadAlerts = async () => {
    try {
      setError("");
      setIsLoading(true);

      const response = await api.get("/alerts");
      setAlerts(response.data.alerts || []);
    } catch (err) {
      console.error("Unable to load alerts:", err);
      setError(err.response?.data?.message || "Unable to load price alerts.");
    } finally {
      setIsLoading(false);
    }
  };

  // Create a new price alert.
  const handleCreateAlert = async (event) => {
    event.preventDefault();

    const parsedPrice = Number(targetPrice);

    if (!symbol.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Please enter a valid stock symbol and target price.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      setMessage("");

      const response = await api.post("/alerts", {
        symbol: symbol.trim().toUpperCase(),
        targetPrice: parsedPrice,
        condition,
      });

      setAlerts((current) => [response.data.alert, ...current]);
      setTargetPrice("");
      setMessage("Price alert created successfully.");
    } catch (err) {
      console.error("Alert creation failed:", err);
      setError(err.response?.data?.message || "Unable to create price alert.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Activate or deactivate an alert.
  const handleToggleAlert = async (alert) => {
    try {
      setError("");
      setMessage("");

      const response = await api.put(`/alerts/${alert._id}`, {
        isActive: !alert.isActive,
      });

      setAlerts((current) =>
        current.map((item) =>
          item._id === alert._id ? response.data.alert : item,
        ),
      );

      setMessage("Alert status updated successfully.");
    } catch (err) {
      console.error("Alert status update failed:", err);
      setError(err.response?.data?.message || "Unable to update alert.");
    }
  };

  // Delete an existing alert.
  const handleDeleteAlert = async (id) => {
    try {
      setError("");
      setMessage("");

      await api.delete(`/alerts/${id}`);

      setAlerts((current) => current.filter((alert) => alert._id !== id));
      setMessage("Price alert deleted successfully.");
    } catch (err) {
      console.error("Alert deletion failed:", err);
      setError(err.response?.data?.message || "Unable to delete alert.");
    }
  };

  const activeCount = alerts.filter((alert) => alert.isActive).length;

  return (
    <div className="alerts-page">
      <section className="alerts-intro">
        <div>
          <div className="alerts-eyebrow">
            <BellRing size={15} />
            PRICE MONITORING
          </div>
          <h3>Price Alerts</h3>
          <p>Set target prices and manage alerts for the stocks you follow.</p>
        </div>

        <button
          type="button"
          className="alerts-refresh-button"
          onClick={loadAlerts}
          disabled={isLoading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </section>

      <section className="alerts-stats">
        <article className="alerts-stat-card">
          <span>Total alerts</span>
          <strong>{alerts.length}</strong>
        </article>

        <article className="alerts-stat-card">
          <span>Active alerts</span>
          <strong>{activeCount}</strong>
        </article>

        <article className="alerts-stat-card">
          <span>Inactive alerts</span>
          <strong>{alerts.length - activeCount}</strong>
        </article>
      </section>

      <section className="panel alerts-form-panel">
        <div className="panel-heading">
          <div>
            <h3>Create a price alert</h3>
            <p>Choose a stock, condition and target price</p>
          </div>
          <div className="trade-icon">
            <Plus size={18} />
          </div>
        </div>

        <form className="alerts-form" onSubmit={handleCreateAlert}>
          <div className="alerts-field">
            <label htmlFor="alert-symbol">Stock symbol</label>
            <input
              id="alert-symbol"
              type="text"
              placeholder="Example: TCS"
              value={symbol}
              onChange={(event) => setSymbol(event.target.value)}
              required
            />
          </div>

          <div className="alerts-field">
            <label htmlFor="alert-condition">Condition</label>
            <select
              id="alert-condition"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
            >
              <option value="ABOVE">Price goes above</option>
              <option value="BELOW">Price goes below</option>
            </select>
          </div>

          <div className="alerts-field">
            <label htmlFor="alert-target">Target price (INR)</label>
            <input
              id="alert-target"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter target price"
              value={targetPrice}
              onChange={(event) => setTargetPrice(event.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="alerts-create-button"
            disabled={isSubmitting}
          >
            <Plus size={17} />
            {isSubmitting ? "Creating..." : "Create alert"}
          </button>
        </form>

        {message && <p className="alerts-success-message">{message}</p>}
        {error && <p className="alerts-error-message">{error}</p>}
      </section>

      <section className="panel alerts-list-panel">
        <div className="panel-heading">
          <div>
            <h3>Your alerts</h3>
            <p>Manage your saved price conditions</p>
          </div>
          <span className="alerts-count">{alerts.length} alerts</span>
        </div>

        {isLoading ? (
          <div className="alerts-empty-state">Loading your alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="alerts-empty-state">
            <BellRing size={30} />
            <strong>No price alerts yet</strong>
            <span>Create your first alert using the form above.</span>
          </div>
        ) : (
          <div className="alerts-list">
            {alerts.map((alert) => (
              <article className="alert-item" key={alert._id}>
                <div className="alert-stock-icon">
                  {alert.condition === "ABOVE" ? (
                    <TrendingUp size={20} />
                  ) : (
                    <TrendingDown size={20} />
                  )}
                </div>

                <div className="alert-stock-details">
                  <strong>{alert.symbol}</strong>
                  <span>
                    Price {alert.condition === "ABOVE" ? "above" : "below"}{" "}
                    {formatCurrency(alert.targetPrice)}
                  </span>
                </div>

                <span
                  className={`alert-status ${
                    alert.isActive
                      ? "alert-status-active"
                      : "alert-status-inactive"
                  }`}
                >
                  {alert.isActive ? "Active" : "Inactive"}
                </span>

                <div className="alert-actions">
                  <button
                    type="button"
                    className="alert-action-button"
                    onClick={() => handleToggleAlert(alert)}
                    title={
                      alert.isActive ? "Deactivate alert" : "Activate alert"
                    }
                    aria-label={
                      alert.isActive ? "Deactivate alert" : "Activate alert"
                    }
                  >
                    <Power size={17} />
                  </button>

                  <button
                    type="button"
                    className="alert-action-button alert-delete-button"
                    onClick={() => handleDeleteAlert(alert._id)}
                    title="Delete alert"
                    aria-label="Delete alert"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Alerts;
