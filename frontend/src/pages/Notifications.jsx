import { Bell, CheckCheck } from "lucide-react";

function Notifications() {
  return (
    <section className="settings-page notifications-page">
      <div className="markets-intro">
        <div>
          <div className="eyebrow">YOUR UPDATES</div>
          <h3>Notifications</h3>
          <p>Stay informed about your StockSphere account and activity.</p>
        </div>

        <div className="markets-status">
          <span className="status-dot" />
          All caught up
        </div>
      </div>

      <article className="panel settings-panel notifications-panel">
        <div className="settings-section-heading">
          <div className="market-stat-icon blue-icon">
            <Bell size={20} />
          </div>

          <div>
            <h3>Notification center</h3>
            <p>Your latest account updates will appear here.</p>
          </div>
        </div>

        <div className="notifications-empty">
          <div className="notifications-empty-icon">
            <CheckCheck size={30} />
          </div>

          <h3>You're all caught up!</h3>
          <p>
            You don't have any new notifications right now. Check back
            later for account updates and important activity.
          </p>
        </div>
      </article>
    </section>
  );
}

export default Notifications;
