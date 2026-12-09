
import { useEffect, useState } from "react";
import {
  CircleHelp,
  MessageCircle,
  Mail,
  ChevronDown,
  Search,
  BookOpen,
  ShieldCheck,
  Wallet,
  TrendingUp,
  Bell,
  X,
  ExternalLink,
} from "lucide-react";

const supportTopics = [
  {
    title: "Account & Login",
    description: "Help with registration, login, and account access.",
    icon: ShieldCheck,
  },
  {
    title: "Wallet & Balance",
    description: "Understand your wallet balance and transactions.",
    icon: Wallet,
  },
  {
    title: "Trading & Orders",
    description: "Learn how to place and manage stock orders.",
    icon: TrendingUp,
  },
  {
    title: "Watchlist & Alerts",
    description: "Manage saved stocks and price alerts.",
    icon: Bell,
  },
];

const faqs = [
  {
    question: "How do I create a StockSphere account?",
    answer:
      "Open the Register page, enter your details, and create your account. After successful registration, you can log in to your dashboard.",
  },
  {
    question: "How does the virtual wallet work?",
    answer:
      "StockSphere provides a virtual wallet for simulated trading. Your available balance changes when you buy or sell stocks.",
  },
  {
    question: "How can I buy a stock?",
    answer:
      "Open the Markets or Overview page, select a stock, enter the quantity in Quick Trade, and submit your buy order.",
  },
  {
    question: "Where can I see my previous orders?",
    answer:
      "Open the Transactions page from the sidebar to review your order history and transaction details.",
  },
  {
    question: "How do I add a stock to my watchlist?",
    answer:
      "Open the Markets page and use the bookmark or watchlist control on a stock. You can manage saved stocks from the Watchlist page.",
  },
  {
    question: "How do price alerts work?",
    answer:
      "Open Alerts to create and manage price alerts for supported stocks. Alerts help you track when a stock reaches your configured price.",
  },
];

const contactLinks = {
  email: "satabdisabat933@gmail.com",
  emailUrl:
    "https://mail.google.com/mail/?view=cm&fs=1&to=satabdisabat933%40gmail.com&su=StockSphere%20Support",
  linkedin:
    "https://www.linkedin.com/in/satabdi-sourav-sabat-791705311/",
  instagram: "https://www.instagram.com/s__a__t__a__b__d__i/",
};

// Gmail brand logo
function GmailLogo() {
  return (
    <svg
      viewBox="0 0 48 48"
      width="30"
      height="30"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M5 13.5V36a3 3 0 0 0 3 3h5V16L9 12z"
      />
      <path
        fill="#34A853"
        d="M35 16v23h5a3 3 0 0 0 3-3V13.5L39 12z"
      />
      <path
        fill="#EA4335"
        d="M8 9a3 3 0 0 0-3 3v1.5l8 6.2 11 8.5 11-8.5 8-6.2V12a3 3 0 0 0-4.8-2.4L24 20 9.8 9.6A3 3 0 0 0 8 9z"
      />
      <path
        fill="#C5221F"
        d="M13 16v5.7l11 8.5 11-8.5V16L24 24.5z"
      />
    </svg>
  );
}

// LinkedIn brand logo
function LinkedInLogo() {
  return (
    <svg
      viewBox="0 0 48 48"
      width="30"
      height="30"
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="8" fill="#0A66C2" />
      <path
        fill="#FFFFFF"
        d="M13.2 18.2h6.1v19.5h-6.1V18.2Zm3.05-9.7a3.55 3.55 0 1 1-.05 7.1 3.55 3.55 0 0 1 .05-7.1ZM22 18.2h5.8v2.7h.1c.8-1.5 2.8-3.2 5.8-3.2 6.2 0 7.3 4.1 7.3 9.3v10.7h-6.1v-9.5c0-2.3 0-5.2-3.2-5.2s-3.7 2.5-3.7 5v9.7H22V18.2Z"
      />
    </svg>
  );
}

// Instagram brand logo
function InstagramLogo() {
  return (
    <svg
      viewBox="0 0 48 48"
      width="30"
      height="30"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="instagramGradient"
          x1="5"
          y1="43"
          x2="43"
          y2="5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFDC80" />
          <stop offset=".35" stopColor="#F77737" />
          <stop offset=".65" stopColor="#E1306C" />
          <stop offset="1" stopColor="#833AB4" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="12"
        fill="url(#instagramGradient)"
      />
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        rx="8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <circle
        cx="24"
        cy="24"
        r="6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <circle cx="32.5" cy="15.8" r="1.8" fill="#FFFFFF" />
    </svg>
  );
}

function Support() {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => {
    if (!contactModalOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setContactModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [contactModalOpen]);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="dashboard-content support-page">
      <div className="page-heading">
        <div>
          <span className="section-eyebrow">HELP CENTER</span>
          <h1>Help & Support</h1>
          <p>
            Find answers, learn how StockSphere works, and get help with your
            trading experience.
          </p>
        </div>

        <div className="support-heading-icon">
          <CircleHelp size={30} />
        </div>
      </div>

      <div className="support-hero">
        <div className="support-hero-content">
          <span className="support-label">STOCKSPHERE SUPPORT</span>
          <h2>How can we help you?</h2>
          <p>Search common questions or explore our help topics below.</p>

          <div className="support-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search your question..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>

        <div className="support-hero-icon">
          <MessageCircle size={76} />
        </div>
      </div>

      <section className="support-section">
        <div className="support-section-heading">
          <div>
            <h2>Browse help topics</h2>
            <p>Explore assistance for different parts of StockSphere.</p>
          </div>
          <BookOpen size={22} />
        </div>

        <div className="support-topic-grid">
          {supportTopics.map((topic) => {
            const Icon = topic.icon;

            return (
              <div className="support-topic-card" key={topic.title}>
                <div className="support-topic-icon">
                  <Icon size={22} />
                </div>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="support-section">
        <div className="support-section-heading">
          <div>
            <h2>Frequently asked questions</h2>
            <p>Quick answers to common StockSphere questions.</p>
          </div>
          <CircleHelp size={22} />
        </div>

        <div className="support-faq-list">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, index) => (
              <div className="support-faq-item" key={faq.question}>
                <button
                  className="support-faq-question"
                  onClick={() =>
                    setExpandedFaq(expandedFaq === index ? null : index)
                  }
                  aria-expanded={expandedFaq === index}
                >
                  <span>{faq.question}</span>

                  <ChevronDown
                    size={19}
                    className={expandedFaq === index ? "faq-chevron-open" : ""}
                  />
                </button>

                {expandedFaq === index && (
                  <div className="support-faq-answer">{faq.answer}</div>
                )}
              </div>
            ))
          ) : (
            <div className="support-empty">
              No matching questions found. Try another search.
            </div>
          )}
        </div>
      </section>

      {/* Clickable contact support card */}
      <button
        type="button"
        className="support-contact-card support-contact-card-trigger"
        onClick={() => setContactModalOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={contactModalOpen}
      >
        <div className="support-contact-icon">
          <Mail size={25} />
        </div>

        <div className="support-contact-content">
          <h2>Still need help?</h2>
          <p>
            Contact us through email or connect through our professional
            social profiles.
          </p>
        </div>

        <span className="support-contact-button">
          Contact Support
          <ExternalLink size={17} />
        </span>
      </button>

      {/* Contact details popup */}
      {contactModalOpen && (
        <div
          className="support-modal-overlay"
          onClick={() => setContactModalOpen(false)}
        >
          <div
            className="support-contact-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="support-modal-header">
              <div>
                <span className="support-label">GET IN TOUCH</span>
                <h2 id="support-modal-title">Contact Support</h2>
                <p>
                  Choose your preferred way to reach out. We would be happy
                  to hear from you.
                </p>
              </div>

              <button
                type="button"
                className="support-modal-close"
                onClick={() => setContactModalOpen(false)}
                aria-label="Close contact details"
              >
                <X size={21} />
              </button>
            </div>

            <div className="support-contact-options">
              <a
                href={contactLinks.emailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="support-contact-option"
              >
                <span className="support-brand-logo">
                  <GmailLogo />
                </span>
                <span className="support-option-details">
                  <strong>Email Support</strong>
                  <span>{contactLinks.email}</span>
                </span>
                <ExternalLink size={17} className="support-option-arrow" />
              </a>

              <a
                href={contactLinks.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="support-contact-option"
              >
                <span className="support-brand-logo">
                  <LinkedInLogo />
                </span>
                <span className="support-option-details">
                  <strong>LinkedIn</strong>
                  <span>Connect with me professionally</span>
                </span>
                <ExternalLink size={17} className="support-option-arrow" />
              </a>

              <a
                href={contactLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="support-contact-option"
              >
                <span className="support-brand-logo">
                  <InstagramLogo />
                </span>
                <span className="support-option-details">
                  <strong>Instagram</strong>
                  <span>@s__a__t__a__b__d__i</span>
                </span>
                <ExternalLink size={17} className="support-option-arrow" />
              </a>
            </div>

            <div className="support-modal-footer">
              <ShieldCheck size={16} />
              <span>Choose a contact method to open it securely.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Support;
