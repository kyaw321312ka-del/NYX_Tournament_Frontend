import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PhoneIcon from "@mui/icons-material/Phone";
import LanguageIcon from "@mui/icons-material/Language";
import EmailIcon from "@mui/icons-material/Email";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import LogoImg from "../assets/hero.png";
import { getContactSupport } from "../features/payments/api/contactSupportApi";
import PublicErrorState from "../core/components/PublicErrorState";

function buildPhoneHref(phone) {
  const cleaned = String(phone || "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : null;
}

function buildWebsiteHref(website) {
  const trimmed = String(website || "").trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function buildEmailHref(email) {
  const trimmed = String(email || "").trim();
  return trimmed ? `mailto:${trimmed}` : null;
}

export default function Footer() {
  const [contactSupport, setContactSupport] = useState(null);
  const [contactSupportError, setContactSupportError] = useState("");
  const [contactSupportLoading, setContactSupportLoading] = useState(true);
  const [contactReloadKey, setContactReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadContactSupport() {
      setContactSupportLoading(true);
      setContactSupportError("");
      try {
        const result = await getContactSupport();
        if (!cancelled) setContactSupport(result);
      } catch (error) {
        if (!cancelled) {
          setContactSupport(null);
          setContactSupportError(
            error instanceof Error
              ? error.message
              : "Unable to load contact support information.",
          );
        }
      } finally {
        if (!cancelled) setContactSupportLoading(false);
      }
    }

    loadContactSupport();
    return () => {
      cancelled = true;
    };
  }, [contactReloadKey]);

  const contactItems = [
    {
      key: "phone",
      label: "Phone",
      icon: PhoneIcon,
      value: String(contactSupport?.phone || "").trim(),
      href: buildPhoneHref(contactSupport?.phone),
      external: false,
    },
    {
      key: "website",
      label: "Website",
      icon: LanguageIcon,
      value: String(contactSupport?.website || "").trim(),
      href: buildWebsiteHref(contactSupport?.website),
      external: true,
    },
    {
      key: "email",
      label: "Email",
      icon: EmailIcon,
      value: String(contactSupport?.email || "").trim(),
      href: buildEmailHref(contactSupport?.email),
      external: false,
    },
    {
      key: "address",
      label: "Address",
      icon: LocationOnIcon,
      value: String(contactSupport?.address || "").trim(),
      href: null,
      external: false,
    },
  ];

  const currentYear = new Date().getFullYear();

  return (
    <>
      <style>{`
        .nyx-footer {
          background:
            radial-gradient(620px 220px at 12% 0%, rgba(255, 51, 102, 0.12), transparent 70%),
            linear-gradient(180deg, #0b132b 0%, #080f22 100%);
          color: #94a3b8;
          border-top: 1px solid #1e293b;
          width: 100%;
          margin-top: auto;
          box-sizing: border-box;
        }

        .nyx-footer *,
        .nyx-footer *::before,
        .nyx-footer *::after {
          box-sizing: border-box;
        }

        .nyx-footer-container {
          width: 100%;
          max-width: 1312px;
          margin: 0 auto;
          padding: 40px 26px 0;
        }

        .nyx-footer-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 1.15fr) minmax(0, 1fr);
          gap: 36px;
          padding-bottom: 34px;
        }

        .nyx-footer-section {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
        }

        .nyx-footer-logo {
          display: inline-flex;
          align-items: center;
          text-decoration: none;
          border-radius: 8px;
        }

        .nyx-footer-logo:focus-visible,
        .nyx-footer-link:focus-visible,
        .nyx-footer-phone:focus-visible {
          outline: 2px solid #ff4775;
          outline-offset: 3px;
        }

        .nyx-footer-logo img {
          height: 42px;
          width: auto;
          object-fit: contain;
          border-radius: 7px;
          display: block;
        }

        .nyx-footer-tagline {
          margin: 2px 0 0;
          max-width: 300px;
          font-size: 13px;
          line-height: 1.7;
          color: #94a3b8;
        }

        .nyx-footer-title {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 0 0 8px;
          color: #ffffff;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .nyx-footer-title::before {
          content: "";
          width: 14px;
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(90deg, #ff4775, #ffb35c);
          flex-shrink: 0;
        }

        .nyx-footer-contact-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0;
          padding: 0;
          font-style: normal;
        }

        .nyx-footer-contact-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 12.5px;
          line-height: 1.55;
          color: #cbd5e1;
          min-width: 0;
        }

        .nyx-footer-icon {
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          flex-shrink: 0;
          border-radius: 9px;
          background: rgba(255, 51, 102, 0.1);
          border: 1px solid rgba(255, 51, 102, 0.22);
          color: #ff6b8b;
        }

        .nyx-footer-icon svg {
          font-size: 15px !important;
        }

        .nyx-footer-contact-row > span:last-child,
        .nyx-footer-link {
          padding-top: 4px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .nyx-footer-link {
          color: #cbd5e1;
          text-decoration: none;
          padding-top: 4px;
          transition: color 180ms ease;
        }

        .nyx-footer-link:hover {
          color: #ffffff;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .nyx-footer-placeholder {
          color: #64748b;
          padding-top: 4px;
        }

        .nyx-footer-credit {
          margin: 0;
          max-width: 340px;
          font-size: 12.5px;
          line-height: 1.8;
          color: #cbd5e1;
        }

        .nyx-footer-org {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px 10px;
          margin-top: 4px;
          font-size: 12px;
          color: #64748b;
        }

        .nyx-footer-phone {
          display: inline-flex;
          align-items: center;
          padding: 3px 9px;
          border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.2);
          background: rgba(148, 163, 184, 0.08);
          color: #cbd5e1;
          font-weight: 700;
          text-decoration: none;
          transition:
            border-color 180ms ease,
            color 180ms ease,
            background 180ms ease;
        }

        .nyx-footer-phone:hover {
          border-color: rgba(255, 51, 102, 0.45);
          background: rgba(255, 51, 102, 0.12);
          color: #ffffff;
        }

        .nyx-footer-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px 20px;
          padding: 18px 0 22px;
          border-top: 1px solid rgba(148, 163, 184, 0.14);
          font-size: 12px;
          color: #64748b;
        }

        .nyx-footer-bottom-note {
          color: #475569;
        }

        @media (max-width: 900px) {
          .nyx-footer-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 30px;
          }
          .nyx-footer-brand {
            grid-column: 1 / -1;
            max-width: 460px;
          }
        }

        @media (max-width: 620px) {
          .nyx-footer-container {
            padding: 28px 18px 0;
          }
          .nyx-footer-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 24px;
            padding-bottom: 24px;
          }
          .nyx-footer-brand {
            max-width: none;
          }
          .nyx-footer-bottom {
            flex-direction: column;
            align-items: flex-start;
            gap: 6px;
            padding: 16px 0 20px;
          }
        }
      `}</style>
      <footer className="nyx-footer" aria-label="Site footer">
        <div className="nyx-footer-container">
          <div className="nyx-footer-grid">
            {/* Brand */}
            <section
              className="nyx-footer-section nyx-footer-brand"
              aria-label="About NYX Badminton"
            >
              <Link
                to="/"
                className="nyx-footer-logo"
                aria-label="NYX Badminton home"
              >
                <img src={LogoImg} alt="NYX Badminton" draggable={false} />
              </Link>
              <p className="nyx-footer-tagline">
                The Ultimate Badminton Tournament &amp; Management Platform.
                Play with passion. Rise through the ranks.
              </p>
            </section>

            {/* Contact & Support */}
            <section
              className="nyx-footer-section"
              aria-labelledby="nyx-footer-contact-heading"
            >
              <h2
                id="nyx-footer-contact-heading"
                className="nyx-footer-title"
              >
                Contact &amp; Support
              </h2>
              {contactSupportLoading ? (
                <div
                  className="nyx-footer-contact-skeleton"
                  role="status"
                  aria-label="Loading contact details"
                >
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              ) : contactSupportError ? (
                <PublicErrorState
                  compact
                  title="Contact details are temporarily unavailable"
                  description={contactSupportError}
                  retryLabel="Retry contact details"
                  onRetry={() => setContactReloadKey((key) => key + 1)}
                />
              ) : (
                <address className="nyx-footer-contact-list">
                  {contactItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.key} className="nyx-footer-contact-row">
                        <span className="nyx-footer-icon" aria-hidden="true">
                          <Icon />
                        </span>
                        {item.value ? (
                          item.href ? (
                            <a
                              className="nyx-footer-link"
                              href={item.href}
                              aria-label={`${item.label}: ${item.value}`}
                              {...(item.external
                                ? {
                                    target: "_blank",
                                    rel: "noopener noreferrer",
                                  }
                                : {})}
                            >
                              {item.value}
                            </a>
                          ) : (
                            <span>{item.value}</span>
                          )
                        ) : (
                          <span className="nyx-footer-placeholder">
                            {item.label} not provided
                          </span>
                        )}
                      </div>
                    );
                  })}
                </address>
              )}
            </section>

            {/* Association */}
            <section
              className="nyx-footer-section"
              aria-labelledby="nyx-footer-association-heading"
            >
              <h2
                id="nyx-footer-association-heading"
                className="nyx-footer-title"
              >
                NYX Association
              </h2>
              <p className="nyx-footer-credit">
                MSH Team 3 မှ နည်းပညာပိုင်းအတွက် ဂုဏ်ယူစွာဖြင့် ကူညီ
                ဖန်တီးပေးထားပါသည်။
              </p>
              <p className="nyx-footer-org">
                <span>Magway Software House</span>
                <a
                  className="nyx-footer-phone"
                  href="tel:09777275950"
                  aria-label="Call Magway Software House at 09777275950"
                >
                  09777275950
                </a>
              </p>
            </section>
          </div>

          <div className="nyx-footer-bottom">
            <span>© {currentYear} NYX Badminton. All rights reserved.</span>
            <span className="nyx-footer-bottom-note">
              Built with passion for the badminton community.
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
