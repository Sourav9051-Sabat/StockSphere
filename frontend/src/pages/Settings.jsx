import {
  UserRound,
  ShieldCheck,
  Palette,
  TrendingUp,
  Monitor,
  LogOut,
  Mail,
  User,
  Wallet,
  Info,
} from "lucide-react";

function Settings({ user, onLogout }) {
  const userName = user?.name || "StockSphere User";
  const userEmail = user?.email || "No email available";

  const initials = userName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="settings-page">
      <div className="markets-intro">
        <div>
          <div className="eyebrow">ACCOUNT PREFERENCES</div>
          <h3>Settings</h3>
          <p>Manage your account information and StockSphere preferences.</p>
        </div>

        <div className="markets-status">
          <span className="status-dot" />
          Account active
        </div>
      </div>

      {/* Profile information */}
      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon blue-icon">
            <UserRound size={20} />
          </div>

          <div>
            <h3>Profile information</h3>
            <p>Your registered account details</p>
          </div>
        </div>

        <div className="settings-profile">
          <div className="settings-avatar">{initials}</div>

          <div>
            <strong>{userName}</strong>
            <span>StockSphere account</span>
          </div>
        </div>

        <div className="settings-info-grid">
          <div className="settings-info-item">
            <span>
              <User size={15} /> Full name
            </span>
            <strong>{userName}</strong>
          </div>

          <div className="settings-info-item">
            <span>
              <Mail size={15} /> Email address
            </span>
            <strong>{userEmail}</strong>
          </div>
        </div>
      </article>

      {/* Appearance */}
      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon purple-icon">
            <Palette size={20} />
          </div>

          <div>
            <h3>Appearance</h3>
            <p>Your current application appearance</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Monitor size={19} />
          </div>

          <div className="settings-option-details">
            <strong>Dark theme</strong>
            <span>Premium dark StockSphere interface</span>
          </div>

          <span className="settings-value">Active</span>
        </div>
      </article>

      {/* Trading preferences */}
      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon green-icon">
            <TrendingUp size={20} />
          </div>

          <div>
            <h3>Trading preferences</h3>
            <p>Your paper trading environment</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Wallet size={19} />
          </div>

          <div className="settings-option-details">
            <strong>Virtual currency</strong>
            <span>Indian Rupee (INR)</span>
          </div>

          <span className="settings-value">INR</span>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <ShieldCheck size={19} />
          </div>

          <div className="settings-option-details">
            <strong>Trading mode</strong>
            <span>Practice with virtual funds</span>
          </div>

          <span className="settings-value">Demo</span>
        </div>
      </article>

      {/* Account security */}
      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon blue-icon">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h3>Security and account</h3>
            <p>Account session and access</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Info size={19} />
          </div>

          <div className="settings-option-details">
            <strong>Account status</strong>
            <span>You are currently signed in</span>
          </div>

          <span className="settings-value settings-active">Active</span>
        </div>

        <button
          type="button"
          className="settings-logout-button"
          onClick={onLogout}
        >
          <LogOut size={17} />
          Sign out of StockSphere
        </button>
      </article>

      <div className="markets-disclaimer">
        <Info size={16} />
        <p>
          StockSphere is a paper trading application. All trading activities use
          virtual funds, not real money.
        </p>
      </div>
    </section>
  );
}

export default Settings;
