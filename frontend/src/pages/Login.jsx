
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  TrendingUp,
  ChartNoAxesCombined,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to log in. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page login-page">
      <div className="login-background-glow login-glow-one" />
      <div className="login-background-glow login-glow-two" />

      <div className="login-layout">
        <section className="login-showcase">
          <Link to="/login" className="login-brand">
            <div className="login-brand-icon">
              <Activity size={25} />
            </div>

            <span>StockSphere</span>
          </Link>

          <div className="login-showcase-content">
            <div className="login-live-label">
              <span />
              SMART PAPER TRADING
            </div>

            <h1>
              Trade smarter.
              <br />
              <span>Grow with confidence.</span>
            </h1>

            <p>
              Explore the stock market, manage your virtual portfolio, and
              sharpen your trading skills with StockSphere.
            </p>

            <div className="login-feature-list">
              <div>
                <span className="login-feature-icon">
                  <TrendingUp size={19} />
                </span>
                <div>
                  <strong>Track your portfolio</strong>
                  <small>Monitor your investments in one place</small>
                </div>
              </div>

              <div>
                <span className="login-feature-icon">
                  <ChartNoAxesCombined size={19} />
                </span>
                <div>
                  <strong>Explore market movements</strong>
                  <small>Learn through real-world market data</small>
                </div>
              </div>

              <div>
                <span className="login-feature-icon">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <strong>Practice without risk</strong>
                  <small>Trade with virtual funds, not real money</small>
                </div>
              </div>
            </div>
          </div>

          <div className="login-showcase-footer">
            Built for learning. Designed for smarter decisions.
          </div>
        </section>

        <section className="login-form-section">
          <div className="login-card">
            <div className="login-mobile-brand">
              <div className="login-brand-icon">
                <Activity size={23} />
              </div>
              <span>StockSphere</span>
            </div>

            <div className="login-heading">
              <span>WELCOME BACK</span>
              <h2>Sign in to your account</h2>
              <p>
                Enter your details to access your trading dashboard.
              </p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="login-field">
                <label htmlFor="email">Email address</label>

                <div className="login-input">
                  <Mail size={18} />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="password">Password</label>

                <div className="login-input">
                  <LockKeyhole size={18} />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="login-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="login-register-link">
              <span>New to StockSphere?</span>
              <Link to="/register">Create an account</Link>
            </div>

            <div className="login-security">
              <ShieldCheck size={17} />
              <span>
                Secure authentication · Virtual funds · No real money involved
              </span>
            </div>
          </div>

          <footer className="login-footer">
            © 2026 StockSphere. Built for learning and paper trading.
          </footer>
        </section>
      </div>
    </main>
  );
}

export default Login;
