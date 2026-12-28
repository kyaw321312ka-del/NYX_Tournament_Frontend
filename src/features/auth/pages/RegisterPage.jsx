import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  PersonOutlined,
  EmailOutlined,
  PhoneOutlined,
  SportsTennisOutlined,
  LocationOnOutlined,
  ArrowForwardRounded,
  CheckCircleRounded,
  KeyboardArrowDownRounded,
  HowToRegRounded,
} from "@mui/icons-material";
import { getTournamentCategories } from "../../tournaments/api/tournamentApi";
import {
  PageHero,
  PUBLIC_PAGE_CSS,
} from "../../../core/components/PublicPageKit";

const REGISTER_CSS = `
.nyx-reg-page .nyx-reg-container {
  max-width: 1180px;
}

.nyx-reg-page .reg-stepper {
  margin-bottom: 18px;
  padding: 18px 22px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 18px 44px -34px rgba(15, 23, 42, 0.35);
}

.nyx-reg-page .reg-stepper-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.nyx-reg-page .reg-stepper-kicker {
  display: block;
  color: var(--nyx-primary-dark);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1.2;
}

.nyx-reg-page .reg-stepper-title {
  margin: 4px 0 0;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-reg-page .reg-stepper-percent {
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

.nyx-reg-page .reg-progress {
  height: 7px;
  margin: 12px 0 14px;
  overflow: hidden;
  border-radius: 999px;
  background: #eef2f7;
}

.nyx-reg-page .reg-progress span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #ff4d6d, #e2274b);
}

.nyx-reg-page .reg-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nyx-reg-page .reg-step {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #e7ecf3;
  border-radius: 13px;
  background: #f8fafc;
}

.nyx-reg-page .reg-step-num {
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

.nyx-reg-page .reg-step-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.nyx-reg-page .reg-step-copy strong {
  color: #465267;
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.25;
}

.nyx-reg-page .reg-step-copy small {
  color: #8793a6;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.25;
}

.nyx-reg-page .reg-step.is-active {
  border-color: #f3c6d0;
  background: linear-gradient(135deg, #fff3f5, #ffffff);
  box-shadow: 0 12px 24px -20px rgba(230, 57, 80, 0.7);
}

.nyx-reg-page .reg-step.is-active .reg-step-num {
  background: linear-gradient(135deg, #ff4d6d 0%, #e2274b 100%);
  color: #ffffff;
  box-shadow: 0 8px 16px -10px rgba(230, 57, 80, 0.85);
}

.nyx-reg-page .reg-step.is-active .reg-step-copy strong {
  color: var(--nyx-ink);
}

.nyx-reg-page .reg-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
}

.nyx-reg-page .reg-side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.nyx-reg-page .reg-card {
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-reg-page .reg-card-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.nyx-reg-page .reg-card-head-split {
  flex-wrap: wrap;
  justify-content: space-between;
}

.nyx-reg-page .reg-card-head-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.nyx-reg-page .reg-card-icon {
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

.nyx-reg-page .reg-card-icon svg {
  font-size: 20px;
}

.nyx-reg-page .reg-card-title {
  margin: 0 0 4px;
  color: var(--nyx-ink);
  font-family: "Outfit", sans-serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.2px;
}

.nyx-reg-page .reg-card-desc {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12.5px;
  line-height: 1.55;
}

.nyx-reg-page .reg-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.nyx-reg-page .reg-field-full {
  grid-column: 1 / -1;
  margin-top: 0;
}

.nyx-reg-page .reg-select-wrap .nyx-input,
.nyx-reg-page .reg-select-wrap select {
  padding-right: 38px;
  appearance: none;
  cursor: pointer;
}

.nyx-reg-page .reg-select-caret {
  position: absolute;
  right: 12px;
  color: #758196;
  font-size: 20px !important;
  pointer-events: none;
}

.nyx-reg-page .reg-count {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border: 1px solid #e4e9f1;
  border-radius: 999px;
  background: #f3f6fa;
  color: #51607a;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}

.nyx-reg-page .reg-count.is-full {
  border-color: #f6c9c9;
  background: #fee2e2;
  color: #991b1b;
}

.nyx-reg-page .reg-cat-list {
  display: grid;
  gap: 8px;
}

.nyx-reg-page .reg-cat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 12px 13px;
  border: 1px solid #e4e9f1;
  border-radius: 13px;
  background: #f8fafc;
  color: var(--nyx-ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.nyx-reg-page .reg-cat:hover:not(:disabled) {
  border-color: #f0b9c5;
  background: #fff7f9;
  transform: translateY(-1px);
}

.nyx-reg-page .reg-cat:focus-visible {
  outline: 3px solid rgba(230, 57, 80, 0.35);
  outline-offset: 2px;
}

.nyx-reg-page .reg-cat.is-selected {
  border-color: var(--nyx-primary);
  background: linear-gradient(135deg, #fff2f5, #ffffff);
  box-shadow: 0 10px 20px -14px rgba(230, 57, 80, 0.6);
}

.nyx-reg-page .reg-cat:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.nyx-reg-page .reg-cat-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.nyx-reg-page .reg-cat-check {
  flex-shrink: 0;
  color: var(--nyx-primary);
  font-size: 20px !important;
}

.nyx-reg-page .reg-cat-tag {
  flex-shrink: 0;
  padding: 3px 7px;
  border-radius: 6px;
  background: #e9eef5;
  color: #8491a5;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.5px;
}

.nyx-reg-page .reg-cat-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  border: 1px dashed #dfe6ef;
  border-radius: 13px;
  background: #fafbfd;
  color: var(--nyx-muted);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
}

.nyx-reg-page .reg-cat-state.is-error {
  border-color: #f8c9d3;
  background: #fff2f4;
  color: #a11433;
}

.nyx-reg-page .reg-spinner {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 2px solid #f3d3da;
  border-top-color: var(--nyx-primary);
  border-radius: 50%;
  animation: nyxRegSpin 0.8s linear infinite;
}

@keyframes nyxRegSpin {
  to { transform: rotate(360deg); }
}

.nyx-reg-page .reg-submit-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--nyx-border);
  border-radius: 20px;
  background: var(--nyx-surface);
  box-shadow: 0 20px 46px -36px rgba(15, 23, 42, 0.4);
}

.nyx-reg-page .reg-submit-hint {
  margin: 0;
  color: var(--nyx-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
}

.nyx-reg-page .reg-submit {
  width: 100%;
  min-height: 50px;
  padding: 10px 16px;
  font-size: 12.5px;
  letter-spacing: 0.4px;
  line-height: 1.3;
  white-space: normal;
}

.nyx-reg-page .reg-submit:disabled {
  background: #cbd5e1;
  box-shadow: none;
  opacity: 0.85;
}

.nyx-reg-page .reg-switch {
  color: var(--nyx-muted);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
}

.nyx-reg-page .reg-switch-link {
  color: var(--nyx-primary-dark);
  font-weight: 800;
  text-decoration: none;
}

.nyx-reg-page .reg-switch-link:hover {
  text-decoration: underline;
}

@media (max-width: 1020px) {
  .nyx-reg-page .reg-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .nyx-reg-page .reg-stepper {
    padding: 15px;
  }

  .nyx-reg-page .reg-steps {
    grid-template-columns: 1fr;
  }

  .nyx-reg-page .reg-card {
    padding: 16px;
    border-radius: 18px;
  }

  .nyx-reg-page .reg-fields {
    grid-template-columns: 1fr;
  }

  .nyx-reg-page .reg-submit-card {
    padding: 15px;
    border-radius: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nyx-reg-page .reg-cat {
    transition: none;
  }

  .nyx-reg-page .reg-cat:hover:not(:disabled) {
    transform: none;
  }

  .nyx-reg-page .reg-spinner {
    animation: none;
  }
}
`;

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();

  // Personal Info State
  const [formData, setFormData] = useState(() => ({
    fullName: "",
    email: "",
    gender: "",
    birthday: "",
    club: "",
    address: "",
    ...location.state?.registrationData,
    phone:
      location.state?.registrationData?.phone ||
      location.state?.registrationData?.phno ||
      "",
  }));

  // Categories State (Max 3 allowed)
  const [selectedCategories, setSelectedCategories] = useState(
    location.state?.categoryIds || [],
  );
  const [availableCategories, setAvailableCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setCategoriesLoading(true);
      setCategoriesError("");

      try {
        const categories = await getTournamentCategories({
          authenticated: false,
        });
        if (!cancelled) {
          setAvailableCategories(categories);
        }
      } catch (error) {
        if (!cancelled) {
          setAvailableCategories([]);
          setCategoriesError(
            error?.message || "Unable to load playing categories.",
          );
        }
      } finally {
        if (!cancelled) {
          setCategoriesLoading(false);
        }
      }
    }

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toggleCategory = (categoryId) => {
    if (selectedCategories.includes(categoryId)) {
      setSelectedCategories(
        selectedCategories.filter((id) => id !== categoryId),
      );
    } else {
      if (selectedCategories.length < 3) {
        setSelectedCategories([...selectedCategories, categoryId]);
      }
    }
  };

  // Validation: All personal info filled & at least 1 category selected
  const isFormValid =
    formData.fullName.trim() !== "" &&
    formData.email.trim() !== "" &&
    String(formData.phone || "").trim() !== "" &&
    formData.gender !== "" &&
    formData.birthday !== "" &&
    formData.club.trim() !== "" &&
    formData.address.trim() !== "" &&
    selectedCategories.length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isFormValid) {
      navigate("/register/account", {
        state: { registrationData: formData, categoryIds: selectedCategories },
      });
    }
  };

  return (
    <main className="nyx-pg nyx-reg-page">
      <style>{`${PUBLIC_PAGE_CSS}\n${REGISTER_CSS}`}</style>

      <div className="nyx-pg-container nyx-reg-container">
        <PageHero
          eyebrow="ATHLETE REGISTRATION"
          tag="STEP 1 OF 3"
          title={
            <>
              Athlete{" "}
              <span className="nyx-pg-title-accent">Registration Portal</span>
            </>
          }
          description="Step 1 of 3: Personal Details & Playing Categories. Build your official NYX athlete profile for tournament seedings, draw schedules, and player IDs."
        >
          <div className="nyx-pg-hero-stat">
            <span className="nyx-pg-hero-stat-icon">
              <HowToRegRounded />
            </span>
            <span>
              <strong>Step 1 / 3</strong>
              <small>Personal &amp; categories</small>
            </span>
          </div>
          <div className="nyx-pg-hero-progress">
            <div className="nyx-pg-hero-progress-head">
              <span>Profile setup</span>
              <strong>35%</strong>
            </div>
            <div className="nyx-pg-hero-progress-track">
              <span style={{ width: "35%" }} />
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
                PROFILE &amp; CATEGORIES SETUP
              </span>
              <h2 className="reg-stepper-title">
                Complete your athlete profile
              </h2>
            </div>
            <span className="reg-stepper-percent">35% Completed</span>
          </div>

          <div
            className="reg-progress"
            role="progressbar"
            aria-valuenow={35}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Registration progress"
          >
            <span style={{ width: "35%" }} />
          </div>

          <ol className="reg-steps">
            <li className="reg-step is-active">
              <span className="reg-step-num">1</span>
              <span className="reg-step-copy">
                <strong>1. Personal</strong>
                <small>Active Stage</small>
              </span>
            </li>
            <li className="reg-step">
              <span className="reg-step-num">2</span>
              <span className="reg-step-copy">
                <strong>2. ID Verify</strong>
                <small>Up Next</small>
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

        <form className="reg-form" onSubmit={handleSubmit}>
          <div className="reg-layout">
            {/* 1. Personal Information & Club Details */}
            <section
              className="reg-card nyx-enter"
              style={{ "--nyx-enter-order": 2 }}
              aria-labelledby="reg-personal-heading"
            >
              <div className="reg-card-head">
                <span className="reg-card-icon" aria-hidden="true">
                  <PersonOutlined />
                </span>
                <div>
                  <h2 id="reg-personal-heading" className="reg-card-title">
                    1. Personal Information &amp; Club Details
                  </h2>
                  <p className="reg-card-desc">
                    Required for official tournament seedings, draw schedules,
                    and player IDs.
                  </p>
                </div>
              </div>

              <div className="reg-fields">
                {/* Full Name */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-fullName">
                    Full Name <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <PersonOutlined className="nyx-input-icon" />
                    <input
                      id="reg-fullName"
                      className="nyx-input nyx-input-has-icon"
                      type="text"
                      name="fullName"
                      required
                      autoComplete="name"
                      placeholder="e.g., Min Thant"
                      value={formData.fullName}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Gender */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-gender">
                    Gender <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap reg-select-wrap">
                    <select
                      id="reg-gender"
                      className="nyx-input"
                      name="gender"
                      required
                      value={formData.gender}
                      onChange={handleInputChange}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                    <KeyboardArrowDownRounded
                      className="reg-select-caret"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-email">
                    Email Address <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <EmailOutlined className="nyx-input-icon" />
                    <input
                      id="reg-email"
                      className="nyx-input nyx-input-has-icon"
                      type="email"
                      name="email"
                      required
                      autoComplete="email"
                      placeholder="e.g., minthant@example.com"
                      value={formData.email}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Phone Number */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-phone">
                    Phone Number <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <PhoneOutlined className="nyx-input-icon" />
                    <input
                      id="reg-phone"
                      className="nyx-input nyx-input-has-icon"
                      type="tel"
                      name="phone"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="e.g., +95 9 123 456 789"
                      value={formData.phone || ""}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Birthday */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-birthday">
                    Birthday <span className="nyx-req">*</span>
                  </label>
                  <input
                    id="reg-birthday"
                    className="nyx-input"
                    type="date"
                    name="birthday"
                    required
                    value={formData.birthday}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Primary Club / Team Name */}
                <div className="nyx-field">
                  <label className="nyx-field-label" htmlFor="reg-club">
                    Primary Club / Team Name{" "}
                    <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <SportsTennisOutlined className="nyx-input-icon" />
                    <input
                      id="reg-club"
                      className="nyx-input nyx-input-has-icon"
                      type="text"
                      name="club"
                      required
                      placeholder="e.g., Yangon Badminton Club"
                      value={formData.club}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Full Address */}
                <div className="nyx-field reg-field-full">
                  <label className="nyx-field-label" htmlFor="reg-address">
                    Full Address <span className="nyx-req">*</span>
                  </label>
                  <div className="nyx-input-wrap">
                    <LocationOnOutlined className="nyx-input-icon" />
                    <input
                      id="reg-address"
                      className="nyx-input nyx-input-has-icon"
                      type="text"
                      name="address"
                      required
                      autoComplete="street-address"
                      placeholder="Street, Township, Region"
                      value={formData.address}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="reg-side">
              {/* 2. Select Your Playing Categories */}
              <section
                className="reg-card nyx-enter"
                style={{ "--nyx-enter-order": 3 }}
                aria-labelledby="reg-categories-heading"
              >
                <div className="reg-card-head reg-card-head-split">
                  <div className="reg-card-head-main">
                    <span className="reg-card-icon" aria-hidden="true">
                      <SportsTennisOutlined />
                    </span>
                    <div>
                      <h2 id="reg-categories-heading" className="reg-card-title">
                        2. Select Your Playing Categories
                      </h2>
                      <p className="reg-card-desc">
                        Select the event categories you intend to register &amp;
                        compete in for this season.
                      </p>
                    </div>
                  </div>

                  <span
                    className={`reg-count ${
                      selectedCategories.length === 3 ? "is-full" : ""
                    }`}
                  >
                    Selected: {selectedCategories.length}/3 Max
                  </span>
                </div>

                <div className="reg-cat-list">
                  {categoriesLoading && (
                    <div className="reg-cat-state">
                      <span className="reg-spinner" aria-hidden="true" />
                      Loading playing categories...
                    </div>
                  )}

                  {!categoriesLoading && categoriesError && (
                    <div className="reg-cat-state is-error" role="alert">
                      {categoriesError}
                    </div>
                  )}

                  {!categoriesLoading &&
                    !categoriesError &&
                    availableCategories.length === 0 && (
                      <div className="reg-cat-state">
                        No playing categories are available right now.
                      </div>
                    )}

                  {!categoriesLoading &&
                    !categoriesError &&
                    availableCategories.map((category) => {
                      const isSelected = selectedCategories.includes(
                        category.id,
                      );
                      const isDisabled =
                        !isSelected && selectedCategories.length >= 3;

                      return (
                        <button
                          key={category.id}
                          type="button"
                          className={`reg-cat ${
                            isSelected ? "is-selected" : ""
                          }`}
                          disabled={isDisabled}
                          aria-pressed={isSelected}
                          onClick={() => toggleCategory(category.id)}
                        >
                          <span className="reg-cat-name">{category.name}</span>
                          {isSelected ? (
                            <CheckCircleRounded className="reg-cat-check" />
                          ) : (
                            <span className="reg-cat-tag">SELECT</span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </section>

              {/* Continue Button */}
              <div
                className="reg-submit-card nyx-enter"
                style={{ "--nyx-enter-order": 4 }}
              >
                <p className="reg-submit-hint">
                  {isFormValid
                    ? "Your profile details are complete. Continue to identity verification."
                    : "Complete all required fields and select at least one playing category to continue."}
                </p>

                <button
                  type="submit"
                  disabled={!isFormValid}
                  className="nyx-pg-btn nyx-pg-btn-red reg-submit"
                >
                  CONTINUE TO STEP 2: ID VERIFICATION{" "}
                  <ArrowForwardRounded />
                </button>

                <div className="reg-switch">
                  Already have an athlete account?{" "}
                  <Link to="/login" className="reg-switch-link">
                    Sign In Here
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
