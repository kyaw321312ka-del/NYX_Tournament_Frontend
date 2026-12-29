import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowBackRounded,
  ArrowForwardRounded,
  BadgeOutlined,
  CloudUploadRounded,
  LockOutlined,
  VerifiedUserOutlined,
  VisibilityOffOutlined,
  VisibilityOutlined,
  WarningRounded,
} from "@mui/icons-material";
import { registerAccount as registerAccountRequest } from "../api/authApi";
import {
  PageHero,
  PUBLIC_PAGE_CSS,
} from "../../../core/components/PublicPageKit";

const ACCOUNT_CSS = `
.nyx-regacc-page .nyx-reg-container {
  max-width: 1180px;
}

.nyx-regacc-page .reg-stepper {
  margin-bottom: 18px;
  padding: 18px 22px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 44px -34px rgba(15, 23, 42, 0.35);
}

.nyx-regacc-page .reg-stepper-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.nyx-regacc-page .reg-stepper-kicker {
  display: block;
  color: var(--nyx-primary-dark);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1.2;
}

.nyx-regacc-page .reg-stepper-title {
  margin: 4px 0 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-regacc-page .reg-stepper-percent {
  display: inline-flex;
  align-items: center;
  padding: 6px 11px;
  border: 1px solid #f6d9df;
  border-radius: 999px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.2;
}

.nyx-regacc-page .reg-progress {
  height: 7px;
  margin: 12px 0 14px;
  overflow: hidden;
  border-radius: 999px;
  background: #eef2f7;
}

.nyx-regacc-page .reg-progress span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #ff4d6d, #e2274b);
}

.nyx-regacc-page .reg-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nyx-regacc-page .reg-step {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #e7ecf3;
  border-radius: 13px;
  background: #f8fafc;
}

.nyx-regacc-page .reg-step-num {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #e9eef5;
  color: #6b778c;
  font-size: 12px;
  font-weight: 800;
}

.nyx-regacc-page .reg-step-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.nyx-regacc-page .reg-step-copy strong {
  color: #465267;
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-regacc-page .reg-step-copy small {
  color: #8793a6;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.25;
}

.nyx-regacc-page .reg-step.is-done {
  border-color: #c9efe1;
  background: linear-gradient(135deg, #f0fbf7, #ffffff);
}

.nyx-regacc-page .reg-step.is-done .reg-step-num {
  background: var(--nyx-green);
  color: #ffffff;
}

.nyx-regacc-page .reg-step.is-done .reg-step-copy strong {
  color: #0b6b51;
}

.nyx-regacc-page .reg-step.is-active {
  border-color: #f3c6d0;
  background: linear-gradient(135deg, #fff3f5, #ffffff);
  box-shadow: 0 12px 24px -20px rgba(230, 57, 80, 0.7);
}

.nyx-regacc-page .reg-step.is-active .reg-step-num {
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 8px 16px -10px rgba(230, 57, 80, 0.85);
}

.nyx-regacc-page .reg-step.is-active .reg-step-copy strong {
  color: var(--nyx-ink);
}

.nyx-regacc-page .ra-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
}

.nyx-regacc-page .ra-main,
.nyx-regacc-page .ra-side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.nyx-regacc-page .reg-card {
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-regacc-page .reg-card-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.nyx-regacc-page .reg-card-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: 1px solid #f6d9df;
  border-radius: 12px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
}

.nyx-regacc-page .reg-card-icon svg {
  font-size: 20px;
}

.nyx-regacc-page .reg-card-title {
  margin: 0 0 4px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.2px;
}

.nyx-regacc-page .reg-card-desc {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12.5px;
  line-height: 1.55;
}

/* ---------- ID uploads ---------- */
.nyx-regacc-page .ra-uploads {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.nyx-regacc-page .ra-upload-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.nyx-regacc-page .ra-upload-label {
  display: block;
  color: #39465c;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.5px;
  line-height: 1.3;
  text-transform: uppercase;
}

.nyx-regacc-page .ra-dropzone {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 168px;
  padding: 16px;
  border: 2px dashed #cbd5e1;
  border-radius: 14px;
  background: #f8fafc;
  text-align: center;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.nyx-regacc-page .ra-dropzone:hover {
  border-color: #f0a9b7;
  background: #fff7f9;
}

.nyx-regacc-page .ra-dropzone:focus-within {
  border-color: var(--nyx-primary);
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.11);
}

.nyx-regacc-page .ra-dropzone.is-set {
  border-style: solid;
  border-color: #8fdcc4;
  background: #effbf7;
}

.nyx-regacc-page .ra-drop-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 1px solid #f6d9df;
  border-radius: 12px;
  background: #ffffff;
  color: var(--nyx-primary-dark);
}

.nyx-regacc-page .ra-drop-icon svg {
  font-size: 22px;
}

.nyx-regacc-page .ra-drop-title {
  color: var(--nyx-ink);
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.35;
}

.nyx-regacc-page .ra-drop-hint {
  margin-top: 2px;
  color: var(--nyx-muted);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.4;
}

.nyx-regacc-page .ra-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.nyx-regacc-page .ra-preview img {
  width: 100%;
  max-height: 88px;
  object-fit: contain;
  border: 1px solid #cbe9df;
  border-radius: 8px;
  background: #ffffff;
}

.nyx-regacc-page .ra-preview-name {
  max-width: 100%;
  color: #0b7a5c;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.nyx-regacc-page .ra-notice {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid #f8d7da;
  border-radius: 12px;
  background: #fff5f7;
  color: #991b1b;
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.55;
}

.nyx-regacc-page .ra-notice svg {
  flex-shrink: 0;
  margin-top: 1px;
  font-size: 17px;
}

.nyx-regacc-page .ra-notice b {
  font-weight: 800;
}

.nyx-regacc-page .ra-profile-field {
  margin-top: 16px;
}

.nyx-regacc-page .ra-file-input {
  width: 100%;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid #dfe6f0;
  border-radius: 12px;
  background: #f7f9fc;
  color: #5b677b;
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.nyx-regacc-page .ra-file-input:hover {
  border-color: #cdd7e5;
}

.nyx-regacc-page .ra-file-input:focus-visible {
  outline: none;
  border-color: var(--nyx-primary);
  box-shadow: 0 0 0 4px rgba(230, 57, 80, 0.11);
}

.nyx-regacc-page .ra-file-input::file-selector-button {
  margin-right: 10px;
  padding: 6px 11px;
  border: 1px solid #f6d9df;
  border-radius: 8px;
  background: var(--nyx-primary-soft);
  color: var(--nyx-primary-dark);
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}

.nyx-regacc-page .ra-file-name {
  display: block;
  margin-top: 2px;
  color: #0b7a5c;
  font-size: 11px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

/* ---------- Password fields ---------- */
.nyx-regacc-page .ra-pw-fields {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.nyx-regacc-page .nyx-input.is-invalid {
  border-color: #ef4444;
  background: #fff7f7;
}

.nyx-regacc-page .nyx-input.is-invalid:focus {
  border-color: #ef4444;
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.13);
}

.nyx-regacc-page .ra-pw-alerts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin-top: 12px;
  color: #64748b;
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.4;
}

.nyx-regacc-page .ra-pw-alert.is-ok {
  color: #0b7a5c;
}

.nyx-regacc-page .ra-pw-alert.is-bad {
  color: #dc2626;
}

/* ---------- Terms ---------- */
.nyx-regacc-page .ra-terms-card {
  padding: 18px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-regacc-page .ra-terms-label {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  cursor: pointer;
}

.nyx-regacc-page .ra-checkbox {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  margin-top: 2px;
  accent-color: var(--nyx-primary);
  cursor: pointer;
}

.nyx-regacc-page .ra-terms-text {
  color: #334155;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.5;
}

.nyx-regacc-page .ra-terms-sub {
  display: block;
  margin-top: 3px;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
}

/* ---------- Submit ---------- */
.nyx-regacc-page .ra-submit-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-regacc-page .ra-submit-hint {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
}

.nyx-regacc-page .ra-submit-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid #f8c9d3;
  border-radius: 11px;
  background: #fff2f4;
  color: #b91c1c;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.45;
}

.nyx-regacc-page .ra-submit-error svg {
  flex-shrink: 0;
  margin-top: 1px;
  font-size: 17px;
}

.nyx-regacc-page .ra-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.nyx-regacc-page .ra-back-btn {
  width: 100%;
  min-height: 46px;
  border: 1px solid #dfe6f0;
  background: #f7f9fc;
  color: #39465c;
  font-size: 12.5px;
}

.nyx-regacc-page .ra-back-btn:hover {
  border-color: #f0b9c5;
  background: #fff6f8;
  color: var(--nyx-primary-dark);
}

.nyx-regacc-page .ra-back-btn:hover svg {
  transform: translateX(-3px);
}

.nyx-regacc-page .ra-submit-btn {
  width: 100%;
  min-height: 50px;
  padding: 10px 16px;
  font-size: 12.5px;
  letter-spacing: 0.4px;
  line-height: 1.3;
  white-space: normal;
}

.nyx-regacc-page .ra-submit-btn:disabled {
  border-color: transparent;
  background: #cbd5e1;
  box-shadow: none;
  opacity: 0.85;
}

@media (max-width: 1020px) {
  .nyx-regacc-page .ra-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .nyx-regacc-page .reg-stepper {
    padding: 15px;
  }

  .nyx-regacc-page .reg-steps {
    grid-template-columns: 1fr;
  }

  .nyx-regacc-page .reg-card {
    padding: 16px;
    border-radius: 18px;
  }

  .nyx-regacc-page .ra-uploads {
    grid-template-columns: 1fr;
  }

  .nyx-regacc-page .ra-terms-card,
  .nyx-regacc-page .ra-submit-card {
    padding: 15px;
    border-radius: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-regacc-page .ra-dropzone {
    transition: none;
  }

  .nyx-regacc-page .ra-back-btn:hover svg {
    transform: none;
  }
}
`;

export default function RegisterAccount() {
  const navigate = useNavigate();
  const location = useLocation();
  const registrationData = location.state?.registrationData;
  const categoryIds = location.state?.categoryIds || [];

  // ID Photos & Preview States
  const [frontFile, setFrontFile] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);

  const [backFile, setBackFile] = useState(null);
  const [backPreview, setBackPreview] = useState(null);
  const [profileImage, setProfileImage] = useState(null);

  // Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Terms Agreement State
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!registrationData || categoryIds.length === 0) {
      navigate("/register", { replace: true });
    }
  }, [categoryIds.length, navigate, registrationData]);

  // Handlers for File Uploads & Previews
  const handleFrontUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFrontFile(file);
      setFrontPreview(URL.createObjectURL(file));
    }
  };

  const handleBackUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBackFile(file);
      setBackPreview(URL.createObjectURL(file));
    }
  };

  // Password Match Check
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;
  const isPasswordValid = newPassword.length >= 8 && passwordsMatch;

  // Form Validation
  const isFormValid =
    frontFile !== null && backFile !== null && isPasswordValid && agreed;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");
    try {
      const response = await registerAccountRequest({
        registrationData,
        categoryIds,
        password: newPassword,
        frontIdImg: frontFile,
        backIdImg: backFile,
        profileImage,
      });
      navigate("/register/verify", {
        state: { email: registrationData.email, registration: response.data },
      });
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to register your account. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmInvalid = confirmPassword.length > 0 && !passwordsMatch;

  return (
    <main className="nyx-pg nyx-regacc-page">
      <style>{`${PUBLIC_PAGE_CSS}\n${ACCOUNT_CSS}`}</style>

      <div className="nyx-pg-container nyx-reg-container">
        <PageHero
          eyebrow="ATHLETE REGISTRATION"
          tag="STEP 2 OF 3"
          title={
            <>
              Athlete{" "}
              <span className="nyx-pg-title-accent">Registration Portal</span>
            </>
          }
          description="Step 2 of 3: ID Verification & Account Security. Upload clear photos of your national ID or birth certificate and create your account password."
        >
          <div className="nyx-pg-hero-stat">
            <span className="nyx-pg-hero-stat-icon">
              <VerifiedUserOutlined />
            </span>
            <span>
              <strong>Step 2 / 3</strong>
              <small>ID &amp; security</small>
            </span>
          </div>
          <div className="nyx-pg-hero-progress">
            <div className="nyx-pg-hero-progress-head">
              <span>Profile setup</span>
              <strong>70%</strong>
            </div>
            <div className="nyx-pg-hero-progress-track">
              <span style={{ width: "70%" }} />
            </div>
          </div>
        </PageHero>

        {/* Progress Bar & Stages */}
        <section
          className="reg-stepper nyx-enter"
          style={{ "--nyx-enter-order": 1 }}
          aria-label="Registration progress"
        >
          <div className="reg-stepper-head">
            <div>
              <span className="reg-stepper-kicker">
                ID VERIFICATION &amp; ACCOUNT SECURITY
              </span>
              <h2 className="reg-stepper-title">Profile &amp; Security Setup</h2>
            </div>
            <span className="reg-stepper-percent">70% Completed</span>
          </div>

          <div
            className="reg-progress"
            role="progressbar"
            aria-valuenow={70}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Registration progress"
          >
            <span style={{ width: "70%" }} />
          </div>

          <ol className="reg-steps">
            <li className="reg-step is-done">
              <span className="reg-step-num">1</span>
              <span className="reg-step-copy">
                <strong>1. Personal</strong>
                <small>Completed</small>
              </span>
            </li>
            <li className="reg-step is-active">
              <span className="reg-step-num">2</span>
              <span className="reg-step-copy">
                <strong>2. ID Verify</strong>
                <small>Active Stage</small>
              </span>
            </li>
            <li className="reg-step">
              <span className="reg-step-num">3</span>
              <span className="reg-step-copy">
                <strong>3. Email OTP</strong>
                <small>Up Next</small>
              </span>
            </li>
          </ol>
        </section>

        <form onSubmit={handleSubmit}>
          <div className="ra-layout">
            <div className="ra-main">
              {/* 3. Birth Date / National ID Photo Verification */}
              <section
                className="reg-card nyx-enter"
                style={{ "--nyx-enter-order": 2 }}
                aria-labelledby="ra-id-heading"
              >
                <div className="reg-card-head">
                  <span className="reg-card-icon" aria-hidden="true">
                    <BadgeOutlined />
                  </span>
                  <div>
                    <h2 id="ra-id-heading" className="reg-card-title">
                      3. National ID Photo Verification
                    </h2>
                    <p className="reg-card-desc">
                      Please upload clear photos of your ID or Birth Certificate
                      for official BWF sanctioned age group placement.
                    </p>
                  </div>
                </div>

                <div className="ra-uploads">
                  {/* Front Side Photo */}
                  <div className="ra-upload-field">
                    <span className="ra-upload-label">
                      Front Side Photo <span className="nyx-req">*</span>
                    </span>
                    <label
                      className={`ra-dropzone ${frontFile ? "is-set" : ""}`}
                    >
                      {frontPreview ? (
                        <span className="ra-preview">
                          <img src={frontPreview} alt="Front ID Preview" />
                          <span className="ra-preview-name">
                            ✔ {frontFile.name} (Click to change)
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="ra-drop-icon" aria-hidden="true">
                            <CloudUploadRounded />
                          </span>
                          <span>
                            <span className="ra-drop-title">
                              Tap or Drag Front ID
                            </span>
                            <span className="ra-drop-hint">
                              JPG, PNG or PDF (Max 8MB)
                            </span>
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/png, image/jpeg, application/pdf"
                        aria-label="Front Side Photo"
                        onChange={handleFrontUpload}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>

                  {/* Back Side Photo */}
                  <div className="ra-upload-field">
                    <span className="ra-upload-label">
                      Back Side Photo <span className="nyx-req">*</span>
                    </span>
                    <label
                      className={`ra-dropzone ${backFile ? "is-set" : ""}`}
                    >
                      {backPreview ? (
                        <span className="ra-preview">
                          <img src={backPreview} alt="Back ID Preview" />
                          <span className="ra-preview-name">
                            ✔ {backFile.name} (Click to change)
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="ra-drop-icon" aria-hidden="true">
                            <CloudUploadRounded />
                          </span>
                          <span>
                            <span className="ra-drop-title">
                              Tap or Drag Back ID
                            </span>
                            <span className="ra-drop-hint">
                              JPG, PNG or PDF (Max 8MB)
                            </span>
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/png, image/jpeg, application/pdf"
                        aria-label="Back Side Photo"
                        onChange={handleBackUpload}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>
                </div>

                {/* Document Guidelines Notice */}
                <div className="ra-notice">
                  <WarningRounded aria-hidden="true" />
                  <div>
                    <b>Document Guidelines:</b> Ensure all 4 outer corners are
                    distinctly captured without glare or blur. Official
                    registration name, date of birth, and issuing authority seal
                    must be legible.
                  </div>
                </div>

                <div className="nyx-field ra-profile-field">
                  <label className="nyx-field-label" htmlFor="ra-profile-image">
                    Profile Image (Optional)
                  </label>
                  <input
                    id="ra-profile-image"
                    type="file"
                    className="ra-file-input"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(event) =>
                      setProfileImage(event.target.files?.[0] || null)
                    }
                  />
                  {profileImage && (
                    <span className="ra-file-name">{profileImage.name}</span>
                  )}
                </div>
              </section>
            </div>

            <div className="ra-side">
              {/* 4. Create Account Security Password */}
              <section
                className="reg-card nyx-enter"
                style={{ "--nyx-enter-order": 3 }}
                aria-labelledby="ra-password-heading"
              >
                <div className="reg-card-head">
                  <span className="reg-card-icon" aria-hidden="true">
                    <LockOutlined />
                  </span>
                  <div>
                    <h2 id="ra-password-heading" className="reg-card-title">
                      4. Create Account Security Password
                    </h2>
                    <p className="reg-card-desc">
                      Set up credentials to securely sign in, verify official
                      live match draws, and download player badge passes.
                    </p>
                  </div>
                </div>

                <div className="ra-pw-fields">
                  {/* New Password */}
                  <div className="nyx-field">
                    <label className="nyx-field-label" htmlFor="ra-new-password">
                      New Password <span className="nyx-req">*</span>
                    </label>
                    <div className="nyx-input-wrap">
                      <LockOutlined
                        className="nyx-input-icon"
                        aria-hidden="true"
                      />
                      <input
                        id="ra-new-password"
                        className="nyx-input nyx-input-has-icon nyx-input-has-action"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        placeholder="Enter secure password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="nyx-input-action"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <VisibilityOffOutlined aria-hidden="true" />
                        ) : (
                          <VisibilityOutlined aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="nyx-field">
                    <label
                      className="nyx-field-label"
                      htmlFor="ra-confirm-password"
                    >
                      Confirm Password <span className="nyx-req">*</span>
                    </label>
                    <div className="nyx-input-wrap">
                      <LockOutlined
                        className="nyx-input-icon"
                        aria-hidden="true"
                      />
                      <input
                        id="ra-confirm-password"
                        className={`nyx-input nyx-input-has-icon nyx-input-has-action ${
                          confirmInvalid ? "is-invalid" : ""
                        }`}
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        aria-invalid={confirmInvalid || undefined}
                      />
                      <button
                        type="button"
                        className="nyx-input-action"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                      >
                        {showConfirmPassword ? (
                          <VisibilityOffOutlined aria-hidden="true" />
                        ) : (
                          <VisibilityOutlined aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* In-field Password Alerts */}
                <div className="ra-pw-alerts" aria-live="polite">
                  <span
                    className={`ra-pw-alert ${
                      newPassword.length >= 8 ? "is-ok" : ""
                    }`}
                  >
                    {newPassword.length >= 8 ? "✔" : "•"} Min 8 chars
                  </span>
                  <span
                    className={`ra-pw-alert ${
                      confirmPassword.length > 0
                        ? passwordsMatch
                          ? "is-ok"
                          : "is-bad"
                        : ""
                    }`}
                  >
                    {confirmPassword.length > 0
                      ? passwordsMatch
                        ? "✔ Passwords match"
                        : "✖ Passwords do not match"
                      : "• Passwords must match"}
                  </span>
                </div>
              </section>

              {/* Terms and Conditions Agreement */}
              <section
                className="ra-terms-card nyx-enter"
                style={{ "--nyx-enter-order": 4 }}
                aria-label="Terms and Conditions Agreement"
              >
                <label className="ra-terms-label">
                  <input
                    type="checkbox"
                    className="ra-checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span className="ra-terms-text">
                    I agree to NYX Badminton Rules, Anti-Doping Regulations, and
                    Terms of Service.
                    <span className="ra-terms-sub">
                      By submitting this registration, you officially certify
                      that submitted documents are authentic and unmodified.
                    </span>
                  </span>
                </label>
              </section>

              {/* Navigation Buttons */}
              <div
                className="ra-submit-card nyx-enter"
                style={{ "--nyx-enter-order": 5 }}
              >
                <p className="ra-submit-hint">
                  {isFormValid
                    ? "Your ID documents and account security are ready. Continue to email verification."
                    : "Upload both ID sides, create a matching 8+ character password, and accept the terms to continue."}
                </p>

                {submitError && (
                  <p role="alert" className="ra-submit-error">
                    <WarningRounded aria-hidden="true" />
                    {submitError}
                  </p>
                )}

                <div className="ra-actions">
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/register", {
                        state: { registrationData, categoryIds },
                      })
                    }
                    className="nyx-pg-btn ra-back-btn"
                  >
                    <ArrowBackRounded aria-hidden="true" /> Back to Step 1
                  </button>

                  <button
                    type="submit"
                    disabled={!isFormValid || isSubmitting}
                    className="nyx-pg-btn nyx-pg-btn-red ra-submit-btn"
                  >
                    {isSubmitting
                      ? "CREATING ACCOUNT..."
                      : "STAGE 3: EMAIL VERIFICATION"}
                    {!isSubmitting && (
                      <ArrowForwardRounded aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
