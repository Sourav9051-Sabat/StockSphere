import { Mail, UserRound, ShieldCheck } from "lucide-react";

function Profile({ user }) {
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
    <section className="settings-page profile-page">
      <div className="markets-intro">
        <div>
          <div className="eyebrow">YOUR ACCOUNT</div>
          <h3>My Profile</h3>
          <p>View your registered StockSphere account information.</p>
        </div>

        <div className="markets-status">
          <span className="status-dot" />
          Account active
        </div>
      </div>

      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon blue-icon">
            <UserRound size={20} />
          </div>

          <div>
            <h3>Personal information</h3>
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
              <UserRound size={15} /> Full name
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

      <article className="panel settings-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon green-icon">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h3>Account status</h3>
            <p>Your StockSphere account access</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-details">
            <strong>Account verification</strong>
            <span>You are currently signed in to StockSphere.</span>
          </div>

          <span className="settings-value settings-active">Active</span>
        </div>
      </article>
    </section>
  );
}

export default Profile;
