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
  UserRound,
  TrendingUp,
  ChartNoAxesCombined,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    const { name, email, password, confirmPassword } = formData;

    if (name.trim().length < 3 || name.trim().length > 50) {
      setError("Name must contain between 3 and 50 characters.");
      return;
    }

    if (password.length < 8 || password.length > 64) {
      setError("Password must contain between 8 and 64 characters.");
      return;
    }

    if (
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Password must include an uppercase letter, lowercase letter and number.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page register-page">
      <div className="register-background-glow register-glow-one" />
      <div className="register-background-glow register-glow-two" />

      <div className="register-layout">
        <section className="register-showcase">
          <Link to="/login" className="register-brand">
            <div className="register-brand-icon">
              <Activity size={25} />
            </div>

            <span>StockSphere</span>
          </Link>

          <div className="register-showcase-content">
            <div className="register-live-label">
              <span />
              YOUR TRADING JOURNEY STARTS HERE
            </div>

            <h1>
              Build your skills.
              <br />
              <span>Trade with confidence.</span>
            </h1>

            <p>
              Create your StockSphere account and explore the stock market
              through a virtual trading experience designed for learning.
            </p>

            <div className="register-feature-list">
              <div>
                <span className="register-feature-icon">
                  <TrendingUp size={19} />
                </span>
                <div>
                  <strong>Build your portfolio</strong>
                  <small>Track your virtual investments</small>
                </div>
              </div>

              <div>
                <span className="register-feature-icon">
                  <ChartNoAxesCombined size={19} />
                </span>
                <div>
                  <strong>Understand the market</strong>
                  <small>Explore stocks and market movements</small>
                </div>
              </div>

              <div>
                <span className="register-feature-icon">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <strong>Learn without financial risk</strong>
                  <small>Practice with virtual funds</small>
                </div>
              </div>
            </div>
          </div>

          <div className="register-showcase-footer">
            Start learning today. Make smarter decisions tomorrow.
          </div>
        </section>

        <section className="register-form-section">
          <div className="register-card">
            <div className="register-mobile-brand">
              <div className="register-brand-icon">
                <Activity size={23} />
              </div>
              <span>StockSphere</span>
            </div>

            <div className="register-heading">
              <span>GET STARTED</span>
              <h2>Create your account</h2>
              <p>Enter your details to start your paper trading journey.</p>
            </div>

            <form className="register-form" onSubmit={handleSubmit}>
              <div className="register-field">
                <label htmlFor="name">Full name</label>

                <div className="register-input">
                  <UserRound size={18} />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    minLength={3}
                    maxLength={50}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label htmlFor="email">Email address</label>

                <div className="register-input">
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

              <div className="register-field">
                <label htmlFor="password">Password</label>

                <div className="register-input">
                  <LockKeyhole size={18} />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={64}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <span className="register-field-hint">
                  8-64 characters, including uppercase, lowercase and a number.
                </span>
              </div>

              <div className="register-field">
                <label htmlFor="confirmPassword">Confirm password</label>

                <div className="register-input">
                  <LockKeyhole size={18} />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((current) => !current)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="register-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="register-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create account"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="register-login-link">
              <span>Already have an account?</span>
              <Link to="/login">Sign in</Link>
            </div>

            <div className="register-security">
              <ShieldCheck size={17} />
              <span>
                Secure authentication · Virtual funds · No real money involved
              </span>
            </div>
          </div>

          <footer className="register-footer">
            © 2026 StockSphere. Built for learning and paper trading.
          </footer>
        </section>
      </div>
    </main>
  );
}

export default Register;
