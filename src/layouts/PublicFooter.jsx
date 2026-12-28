import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PhoneIcon from "@mui/icons-material/Phone";
import LanguageIcon from "@mui/icons-material/Language";
import EmailIcon from "@mui/icons-material/Email";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import LogoImg from "../assets/hero.png";
import { getContactSupport } from "../features/payments/api/contactSupportApi";
import PublicErrorState from "../core/components/PublicErrorState";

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

  const contactValue = (value) => value || "Not provided";

  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .nyx-footer-container {
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            gap: 20px !important;
            padding: 24px 16px !important;
          }
          .nyx-footer-section {
            align-items: center !important;
            text-align: center !important;
          }
        }
      `}</style>
      <footer
        className="nyx-footer"
        style={{
          backgroundColor: "#0b132b",
          color: "#94a3b8",
          borderTop: "1px solid #1e293b",
          width: "100%",
          marginTop: "auto",
        }}
      >
        <div
          className="nyx-footer-container"
          style={{
            width: "100%",
            maxWidth: "1312px",
            margin: "0 auto",
            padding: "32px 26px",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "24px",
            boxSizing: "border-box",
          }}
        >
          {/* Left: Logo & Description */}
          <div
            className="nyx-footer-section"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              maxWidth: "320px",
            }}
          >
            <Link
              to="/"
              style={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              <img
                src={LogoImg}
                alt="NYX Logo"
                style={{
                  height: "42px",
                  width: "auto",
                  objectFit: "contain",
                  borderRadius: "6px",
                }}
              />
            </Link>
            <p
              style={{
                fontSize: "12.5px",
                margin: 0,
                lineHeight: 1.6,
                color: "#94a3b8",
              }}
            >
              The Ultimate Badminton Tournament & Management Platform. Play with
              passion. Rise through the ranks.
            </p>
          </div>

          {/* Middle: Contact & Support */}
          <div
            className="nyx-footer-section"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <h4
              style={{
                color: "#ffffff",
                fontSize: "17px",
                fontWeight: "800",
                margin: "0 0 4px 0",
              }}
            >
              Contact & Support
            </h4>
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
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px",
                  }}
                >
                  <PhoneIcon style={{ fontSize: 16, color: "#ff3366" }} />
                  <span>{contactValue(contactSupport?.phone)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px",
                  }}
                >
                  <LanguageIcon style={{ fontSize: 16, color: "#ff3366" }} />
                  <span>{contactValue(contactSupport?.website)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px",
                  }}
                >
                  <EmailIcon style={{ fontSize: 16, color: "#ff3366" }} />
                  <span>{contactValue(contactSupport?.email)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    fontSize: "12.5px",
                  }}
                >
                  <LocationOnIcon
                    style={{
                      fontSize: 16,
                      color: "#ff3366",
                      marginTop: "2px",
                      flexShrink: 0,
                    }}
                  />
                  <span>{contactValue(contactSupport?.address)}</span>
                </div>
              </>
            )}
          </div>

          {/* Right: Association & Copyright */}
          <div
            className="nyx-footer-section"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              textAlign: "right",
            }}
          >
            <h4
              style={{
                color: "#ffffff",
                fontSize: "17px",
                fontWeight: "800",
                margin: "0 0 4px 0",
              }}
            >
              NYX Association
            </h4>
            <span style={{ fontSize: "12px", color: "#cbd5e1", lineHeight: 1.7 }}>
              MSH Team 3 မှ နည်းပညာပိုင်းအတွက် ဂုဏ်ယူစွာဖြင့် ကူညီ ဖန်တီးပေးထားပါသည်။
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Magway Software House 09777275950
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              © 2026 NYX Badminton. All rights reserved.
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
