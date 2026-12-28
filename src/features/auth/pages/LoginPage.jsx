import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import SecurityIcon from "@mui/icons-material/Security";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import BackgroundImg from "../../../assets/Background.png";
import { useAuth } from "../hooks/useAuth";
import { PUBLIC_PAGE_CSS } from "../../../core/components/PublicPageKit";

const LOGIN_CSS = `
.nyx-login-page .nyx-login-container {
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 1080px;
  min-height: calc(100vh - 300px);
  padding: 8px 0;
}

.nyx-login-page .nyx-login-card {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--nyx-border);
  border-radius: 26px;
  background: #ffffff;
  box-shadow: 0 38px 84px -44px rgba(8, 15, 34, 0.55);
}

.nyx-login-page .nyx-login-visual {
  position: relative;
  min-height: 580px;
  overflow: hidden;
  background: linear-gradient(150deg, #0a1226, #182444 60%, #2a1530);
}

.nyx-login-page .nyx-login-visual::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(8, 15, 34, 0) 45%,
    rgba(8, 15, 34, 0.32) 100%
  );
  content: "";
  pointer-events: none;
}

.nyx-login-page .nyx-login-visual-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.nyx-login-page .nyx-login-form-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 22px;
  min-width: 0;
  padding: 38px 40px 24px;
}

.nyx-login-page .nyx-login-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: fit-content;
  padding: 7px 12px;
  margin-bottom: 16px;
  border: 1px solid #f6d9df;
  border-radius: 999px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.8px;
  line-height: 1.2;
}

.nyx-login-page .nyx-login-eyebrow svg {
  font-size: 13px;
}

.nyx-login-page .nyx-login-title {
  margin: 0 0 10px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: clamp(26px, 2.6vw, 34px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.8px;
}

.nyx-login-page .nyx-login-title span {
  color: var(--nyx-primary);
}

.nyx-login-page .nyx-login-desc {
  max-width: 440px;
  margin: 0 0 22px;
  color: var(--nyx-muted);
  font-size: 13.5px;
  line-height: 1.65;
}

.nyx-login-page .nyx-login-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.nyx-login-page .nyx-login-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 2px;
}

.nyx-login-page .nyx-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #4b586d;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.nyx-login-page .nyx-check input {
  width: 16px;
  height: 16px;
  accent-color: var(--nyx-primary);
  cursor: pointer;
}

.nyx-login-page .nyx-login-error {
  padding: 11px 13px;
  border: 1px solid #f8c9d3;
  border-radius: 11px;
  background: #fff2f4;
  color: #a11433;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
}

.nyx-login-page .nyx-login-submit {
  width: 100%;
  min-height: 50px;
  margin-top: 2px;
  font-size: 13px;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.nyx-login-page .nyx-login-switch {
  margin-top: 18px;
  color: var(--nyx-muted);
  font-size: 12.5px;
  font-weight: 500;
  text-align: center;
}

.nyx-login-page .nyx-link-strong {
  font-weight: 800;
}

.nyx-login-page .nyx-login-secure {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding-top: 14px;
  border-top: 1px dashed #e6ebf3;
  color: #8b96a8;
  font-size: 11px;
  font-weight: 600;
}

.nyx-login-page .nyx-login-secure svg {
  font-size: 14px;
}

@media (max-width: 900px) {
  .nyx-login-page .nyx-login-container {
    min-height: 0;
  }

  .nyx-login-page .nyx-login-card {
    grid-template-columns: 1fr;
  }

  .nyx-login-page .nyx-login-form-panel {
    padding: 30px 26px 22px;
  }

  .nyx-login-page .login-image-panel {
    display: none !important;
  }
}

@media (max-width: 420px) {
  .nyx-login-page .nyx-login-card {
    border-radius: 20px;
  }

  .nyx-login-page .nyx-login-form-panel {
    padding: 24px 18px 20px;
  }

  .nyx-login-page .nyx-login-title {
    font-size: 26px;
  }
}
`;

export default function Login({ onForgotPassword }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    location.state?.logoutError || "",
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const session = await signIn({ email: email.trim(), password });
      if (session.user.role.toLowerCase() === "admin") {
        navigate(location.state?.from?.pathname || "/admin/tournament", {
          replace: true,
        });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="nyx-pg nyx-login-page">
      <style>{`${PUBLIC_PAGE_CSS}\n${LOGIN_CSS}`}</style>

      <div className="nyx-pg-container nyx-login-container">
        <div className="nyx-login-card">
          {/* Left Side: Brand Artwork Panel (hidden on small screens) */}
          <div className="login-image-panel nyx-login-visual">
            <img
              src={BackgroundImg}
              alt="NYX Badminton — Player & Athlete Portal"
              className="nyx-login-visual-img"
            />
          </div>

          {/* Right Side: Sign In Form */}
          <div className="nyx-login-form-panel">
            <div>
              <div className="nyx-login-eyebrow">
                <LockOutlinedIcon />
                NYX BADMINTON PORTAL • MEMBER &amp; ADMIN
              </div>

              <h1 className="nyx-login-title">
                Sign In to <span>Your Account</span>
              </h1>

              <p className="nyx-login-desc">
                Enter your credentials to access tournament enrollments, match
                brackets, or administrative dashboard controls.
              </p>

              <form className="nyx-login-form" onSubmit={handleSubmit}>
                {/* Email Field */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="login-email">
                    Email Address / Username <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <EmailOutlinedIcon className="nyx-input-icon" />
                    <input
                      id="login-email"
                      className="nyx-input nyx-input-has-icon"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="admin@nyxbadminton.com or user email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="login-password">
                    Password <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <VpnKeyOutlinedIcon className="nyx-input-icon" />
                    <input
                      id="login-password"
                      className="nyx-input nyx-input-has-icon nyx-input-has-action"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="nyx-input-action"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <VisibilityOffOutlinedIcon />
                      ) : (
                        <VisibilityOutlinedIcon />
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="nyx-login-row">
                  <label className="nyx-check">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Keep me logged in
                  </label>
                  <button
                    type="button"
                    className="nyx-link-btn"
                    onClick={
                      onForgotPassword ||
                      (() => navigate("/forgot-password"))
                    }
                  >
                    Forgot password?
                  </button>
                </div>

                {errorMessage && (
                  <div className="nyx-login-error" role="alert">
                    {errorMessage}
                  </div>
                )}

                {/* Login Button */}
                <button
                  type="submit"
                  className="nyx-pg-btn nyx-pg-btn-red nyx-login-submit"
                >
                  <LoginRoundedIcon />
                  {isSubmitting ? "SIGNING IN..." : "LOGIN TO PORTAL"}
                </button>
              </form>

              {/* Sign Up / Register Link Section */}
              <div className="nyx-login-switch">
                Don&apos;t have an account yet?{" "}
                <button
                  type="button"
                  className="nyx-link-btn nyx-link-strong"
                  onClick={() => navigate("/register")}
                >
                  Sign Up / Register
                </button>
              </div>
            </div>

            {/* Footer Security Note */}
            <div className="nyx-login-secure">
              <SecurityIcon />
              Secure Encrypted Authentication Session
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
