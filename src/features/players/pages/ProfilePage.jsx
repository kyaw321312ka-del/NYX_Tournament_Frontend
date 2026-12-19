import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import LockResetRoundedIcon from "@mui/icons-material/LockResetRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import SportsTennisRoundedIcon from "@mui/icons-material/SportsTennisRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  apiAssetRequest,
  resolveApiAssetUrl,
} from "../../../core/api/apiClient";
import { getTournamentCategories } from "../../tournaments/api/tournamentApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";
import { calculateAge } from "../utils/calculateAge";
import { updateCurrentUser } from "../../auth/api/authApi";
import {
  getMyRegistrationHistory,
  getMyPayments,
  getPartnerInvitations,
  respondToPartnerInvitation,
} from "../../registrations/api/registrationApi";

const INVITATION_STATUS_OPTIONS = [
  "all",
  "pending",
  "accepted",
  "declined",
  "expired",
  "cancelled",
];

function getUserCategories(userCategories) {
  if (!Array.isArray(userCategories)) return [];

  return userCategories
    .map((category) => {
      if (typeof category === "string") {
        return { id: null, label: category };
      }
      if (!category || typeof category !== "object") return null;
      const nestedCategory = category.category || {};
      const id =
        category.categoryId ?? nestedCategory.id ?? category.id ?? null;
      const label =
        category.categoryName ||
        category.name ||
        nestedCategory.categoryName ||
        nestedCategory.name ||
        category.categoryCode ||
        nestedCategory.categoryCode ||
        "";
      return label || id != null ? { id, label } : null;
    })
    .filter(Boolean);
}

function mapUserCategories(userCategories, options) {
  return getUserCategories(userCategories).map((selected) => {
    const option = options.find(
      (category) =>
        (selected.id != null &&
          String(category.id) === String(selected.id)) ||
        (selected.label &&
          (category.name.toLowerCase() === selected.label.toLowerCase() ||
            category.categoryCode.toLowerCase() ===
              selected.label.toLowerCase())),
    );
    return option
      ? { id: option.id, label: option.name || option.categoryCode }
      : selected;
  });
}

function formatInvitationExpiry(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function Profile() {
  const navigate = useNavigate();
  const { session, refreshUser, signOut } = useAuth();
  const user = session?.user;
  const isAuthenticated = Boolean(session?.token);
  const playerId =
    user?.playerId || (user?.id != null ? `#NYX-${user.id}` : null);
  const totalRankingPoints = Number(user?.points);
  const rankingPosition = Number(user?.rankingPosition);
  const [loading, setLoading] = useState(true);

  const initialPlayer = {
    fullName: user?.name || "",
    phone: user?.phno || "",
    email: user?.email || "",
    gender: user?.gender || "",
    club: user?.clubName || "",
    address: user?.address || "",
  };
  const [player, setPlayer] = useState(initialPlayer);
  const [categories, setCategories] = useState(() =>
    getUserCategories(user?.categories),
  );
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoriesError, setCategoriesError] = useState("");
  const [identityDocuments, setIdentityDocuments] = useState(
    user?.identityDocuments || {
      frontUploaded: false,
      backUploaded: false,
      verificationStatus: null,
    },
  );
  const rawVerificationStatus = identityDocuments.verificationStatus;
  const normalizedVerificationStatus = String(rawVerificationStatus || "")
    .trim()
    .toLowerCase();
  const isIdentityVerified = ["verified", "approved"].includes(
    normalizedVerificationStatus,
  );
  const isIdentityRejected = ["rejected", "declined"].includes(
    normalizedVerificationStatus,
  );
  const verificationStatusLabel = rawVerificationStatus
    ? String(rawVerificationStatus)
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : identityDocuments.frontUploaded || identityDocuments.backUploaded
      ? "Pending Review"
      : "Not Submitted";

  const [profileImage, setProfileImage] = useState(() =>
    resolveApiAssetUrl(user?.profileImageUrl),
  );
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [frontIdFile, setFrontIdFile] = useState(null);
  const [backIdFile, setBackIdFile] = useState(null);
  const [birthday, setBirthday] = useState(user?.birthday?.slice(0, 10) || "");
  const age = Number.isInteger(user?.age) ? user.age : calculateAge(birthday);

  const [showImageMenu, setShowImageMenu] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileBaseline, setProfileBaseline] = useState(user || {});

  // Modals States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState("");
  const [showPass1, setShowPass1] = useState(false);
  const [showPass2, setShowPass2] = useState(false);
  const [showPass3, setShowPass3] = useState(false);

  const [showSavePasswordModal, setShowSavePasswordModal] = useState(false);
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [paymentProofLoadingId, setPaymentProofLoadingId] = useState(null);
  const [paymentProofError, setPaymentProofError] = useState("");
  const [sentInvitations, setSentInvitations] = useState([]);
  const [receivedInvitations, setReceivedInvitations] = useState([]);
  const [sentInvitationPage, setSentInvitationPage] = useState(1);
  const [receivedInvitationPage, setReceivedInvitationPage] = useState(1);
  const [sentInvitationStatus, setSentInvitationStatus] = useState("all");
  const [receivedInvitationStatus, setReceivedInvitationStatus] =
    useState("all");
  const [sentInvitationPageCount, setSentInvitationPageCount] = useState(1);
  const [receivedInvitationPageCount, setReceivedInvitationPageCount] =
    useState(1);
  const [paymentSlips, setPaymentSlips] = useState([]);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPageCount, setPaymentPageCount] = useState(1);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState("");
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [registrationPage, setRegistrationPage] = useState(1);
  const [registrationPageCount, setRegistrationPageCount] = useState(1);
  const [registrationsLoading, setRegistrationsLoading] = useState(true);
  const [registrationsError, setRegistrationsError] = useState("");
  const [invitationsLoading, setInvitationsLoading] = useState(true);
  const [invitationRefresh, setInvitationRefresh] = useState(0);
  const [invitationsError, setInvitationsError] = useState("");
  const [invitationActionId, setInvitationActionId] = useState(null);
  const [invitationMessage, setInvitationMessage] = useState("");
  const [invitationMessageIsError, setInvitationMessageIsError] =
    useState(false);

  useEffect(() => {
    const file = selectedDocument?.file;
    if (!file?.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(file);
  }, [selectedDocument?.file]);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      if (!isAuthenticated) {
        navigate("/", { replace: true });
        return;
      }

      setLoading(true);
      try {
        const [profileResult, categoryResult] = await Promise.allSettled([
          refreshUser(),
          getTournamentCategories(),
        ]);
        if (cancelled) return;
        if (categoryResult.status === "fulfilled") {
          setCategoryOptions(categoryResult.value);
          setCategoriesError("");
        } else {
          setCategoryOptions([]);
          setCategoriesError(
            categoryResult.reason instanceof Error
              ? categoryResult.reason.message
              : "Unable to load playing categories.",
          );
        }
        if (profileResult.status === "rejected") throw profileResult.reason;
        const currentUser = profileResult.value;

        setPlayer((previous) => ({
          ...previous,
          fullName: currentUser.name || "",
          phone: currentUser.phno || "",
          email: currentUser.email || "",
          gender: currentUser.gender || "",
          club: currentUser.clubName || "",
          address: currentUser.address || "",
        }));
        setCategories(
          mapUserCategories(
            currentUser.categories,
            categoryResult.status === "fulfilled" ? categoryResult.value : [],
          ),
        );
        setBirthday(currentUser.birthday?.slice(0, 10) || "");
        setIdentityDocuments(
          currentUser.identityDocuments || {
            frontUploaded: false,
            backUploaded: false,
            verificationStatus: null,
          },
        );
        setProfileImage(resolveApiAssetUrl(currentUser.profileImageUrl));
        setProfileImageFile(null);
        setFrontIdFile(null);
        setBackIdFile(null);
        setProfileBaseline(currentUser);
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? `Unable to load profile: ${error.message}`
              : "Unable to load profile.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, navigate, refreshUser]);

  useEffect(() => {
    let cancelled = false;

    async function loadInvitations() {
      if (!isAuthenticated) return;

      setInvitationsLoading(true);
      setInvitationsError("");
      const [sentResult, receivedResult] = await Promise.allSettled([
        getPartnerInvitations("sent", {
          page: sentInvitationPage,
          status: sentInvitationStatus,
        }),
        getPartnerInvitations("received", {
          page: receivedInvitationPage,
          status: receivedInvitationStatus,
        }),
      ]);

      if (cancelled) return;

      const errors = [];
      if (sentResult.status === "fulfilled") {
        setSentInvitations(sentResult.value.invitations);
        setSentInvitationPageCount(sentResult.value.pagination.pageCount || 1);
      } else {
        setSentInvitations([]);
        setSentInvitationPageCount(1);
        errors.push(
          `Sent invitations: ${sentResult.reason instanceof Error ? sentResult.reason.message : "Unable to load."}`,
        );
      }

      if (receivedResult.status === "fulfilled") {
        setReceivedInvitations(receivedResult.value.invitations);
        setReceivedInvitationPageCount(
          receivedResult.value.pagination.pageCount || 1,
        );
      } else {
        setReceivedInvitations([]);
        setReceivedInvitationPageCount(1);
        errors.push(
          `Received invitations: ${receivedResult.reason instanceof Error ? receivedResult.reason.message : "Unable to load."}`,
        );
      }

      setInvitationsError(errors.join(" "));
      setInvitationsLoading(false);
    }

    loadInvitations();
    return () => {
      cancelled = true;
    };
  }, [
    isAuthenticated,
    invitationRefresh,
    sentInvitationPage,
    receivedInvitationPage,
    sentInvitationStatus,
    receivedInvitationStatus,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadRegistrations() {
      if (!isAuthenticated) return;

      setRegistrationsLoading(true);
      setRegistrationsError("");
      try {
        const result = await getMyRegistrationHistory({
          page: registrationPage,
          pageSize: 20,
        });
        if (cancelled) return;
        setMyRegistrations(result.registrations);
        setRegistrationPageCount(result.pagination.pageCount || 1);
      } catch (error) {
        if (cancelled) return;
        setMyRegistrations([]);
        setRegistrationPageCount(1);
        setRegistrationsError(
          error instanceof Error
            ? error.message
            : "Unable to load your tournament registrations.",
        );
      } finally {
        if (!cancelled) setRegistrationsLoading(false);
      }
    }

    loadRegistrations();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, registrationPage]);

  useEffect(() => {
    let cancelled = false;

    async function loadPayments() {
      if (!isAuthenticated) return;

      setPaymentsLoading(true);
      setPaymentsError("");
      try {
        const result = await getMyPayments({
          page: paymentPage,
          pageSize: 20,
        });
        if (cancelled) return;

        setPaymentSlips(result.payments);
        setPaymentPageCount(result.pagination.pageCount || 1);
      } catch (error) {
        if (cancelled) return;
        setPaymentSlips([]);
        setPaymentPageCount(1);
        setPaymentsError(
          error instanceof Error
            ? error.message
            : "Unable to load payment history.",
        );
      } finally {
        if (!cancelled) setPaymentsLoading(false);
      }
    }

    loadPayments();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, paymentPage]);

  const handleViewPaymentSlip = async (slip) => {
    setPaymentProofLoadingId(slip.id);
    setPaymentProofError("");
    try {
      const proof = await apiAssetRequest(
        `/api/payments/${encodeURIComponent(slip.id)}/proof`,
      );
      setSelectedDocument({
        title: `Payment Slip (${slip.paymentMethodName})`,
        file: URL.createObjectURL(proof),
      });
    } catch (error) {
      setPaymentProofError(
        error instanceof Error
          ? error.message
          : "Unable to load payment proof.",
      );
    } finally {
      setPaymentProofLoadingId(null);
    }
  };

  const handleInvitationAction = async (invitation, action) => {
    setInvitationActionId(invitation.id);
    setInvitationMessage("");
    setInvitationMessageIsError(false);
    try {
      const result = await respondToPartnerInvitation(invitation.id, action);
      if (action === "cancel") setSentInvitationPage(1);
      else setReceivedInvitationPage(1);
      setInvitationRefresh((value) => value + 1);
      setInvitationMessage(
        action === "accept"
          ? `Invitation accepted.${result?.id != null ? ` Registration #${result.id} was created.` : ""} The inviter can now submit payment.`
          : action === "decline"
            ? "Invitation declined."
            : "Invitation cancelled.",
      );
    } catch (error) {
      setInvitationMessage(
        error instanceof Error
          ? error.message
          : `Unable to ${action} the invitation.`,
      );
      setInvitationMessageIsError(true);
    } finally {
      setInvitationActionId(null);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
    } catch (error) {
      console.error("Server logout failed after clearing the local session.", error);
    } finally {
      navigate("/", { replace: true });
    }
  };

  const updateField = (field, value) => {
    setPlayer((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProfileImage(reader.result);
      setProfileImageFile(file);
      setShowImageMenu(false);
      setSaved(false);
      setMessage("Profile photo selected. Save changes to upload it.");
    };
    reader.readAsDataURL(file);
  };

  const addCategory = (categoryId) => {
    const category = categoryOptions.find(
      (option) => String(option.id) === categoryId,
    );
    if (
      !category ||
      categories.some((selected) => String(selected.id) === categoryId)
    ) {
      return;
    }
    if (categories.length >= 3) {
      setMessage("Maximum 3 competition categories are allowed.");
      return;
    }
    setCategories((prev) => [
      ...prev,
      { id: category.id, label: category.name || category.categoryCode },
    ]);
    setSaved(false);
  };

  const removeCategory = (selectedCategory) => {
    setCategories((prev) =>
      prev.filter((item) =>
        selectedCategory.id != null && item.id != null
          ? String(item.id) !== String(selectedCategory.id)
          : item.label !== selectedCategory.label,
      ),
    );
    setSaved(false);
  };

  const saveProfile = async (currentPassword) => {
    setIsSavingProfile(true);
    setMessage("");
    const updates = {};
    const currentEmail = player.email.trim();
    const emailChanged = currentEmail !== (profileBaseline.email || "");
    const optionalValue = (value) => value.trim() || null;
    const sameOptionalValue = (value, original) =>
      (value.trim() || "") === (original || "");

    if (player.fullName.trim() !== (profileBaseline.name || "")) {
      updates.name = player.fullName.trim();
    }
    if (player.gender !== (profileBaseline.gender || "")) {
      updates.gender = player.gender;
    }
    if (birthday && birthday !== (profileBaseline.birthday || "").slice(0, 10)) {
      updates.birthday = birthday;
    }
    if (!sameOptionalValue(player.phone, profileBaseline.phno)) {
      updates.phno = optionalValue(player.phone);
    }
    if (!sameOptionalValue(player.club, profileBaseline.clubName)) {
      updates.clubName = optionalValue(player.club);
    }
    if (!sameOptionalValue(player.address, profileBaseline.address)) {
      updates.address = optionalValue(player.address);
    }
    if (emailChanged) {
      updates.email = currentEmail;
      updates.currentPassword = currentPassword;
    }

    const baselineCategories = mapUserCategories(
      profileBaseline.categories,
      categoryOptions,
    );
    const categoryKeys = (items) =>
      items
        .map((category) =>
          category.id != null
            ? `id:${category.id}`
            : `label:${category.label.toLowerCase()}`,
        )
        .sort();
    const originalCategoryKeys = categoryKeys(baselineCategories);
    const nextCategoryKeys = categoryKeys(categories);
    const categoriesChanged =
      originalCategoryKeys.length !== nextCategoryKeys.length ||
      originalCategoryKeys.some(
        (categoryKey, index) => categoryKey !== nextCategoryKeys[index],
      );

    if (categoriesChanged) {
      const selectedCategoryIds = categories.map((selected) => {
        const option = categoryOptions.find(
          (category) =>
            (selected.id != null &&
              String(category.id) === String(selected.id)) ||
            (selected.label &&
              (category.name.toLowerCase() ===
                selected.label.toLowerCase() ||
                category.categoryCode.toLowerCase() ===
                  selected.label.toLowerCase())),
        );
        return option?.id ?? selected.id;
      });
      if (selectedCategoryIds.some((categoryId) => categoryId == null)) {
        setMessage(
          categoriesError ||
            "Some selected categories could not be matched to valid category IDs.",
        );
        setIsSavingProfile(false);
        return;
      }
      updates.categoryIds = selectedCategoryIds;
    }

    const files = {
      profileImage: profileImageFile,
      frontIdImg: frontIdFile,
      backIdImg: backIdFile,
    };
    const hasFiles = Object.values(files).some(Boolean);
    if (hasFiles && Object.keys(updates).length === 0) {
      if (!profileBaseline.name) {
        setMessage(
          "Add a profile detail before uploading identity or profile images.",
        );
        setIsSavingProfile(false);
        return;
      }
      updates.name = profileBaseline.name;
    }
    if (Object.keys(updates).length === 0 && !hasFiles) {
      setSaved(true);
      setMessage("There are no profile changes to save.");
      setIsSavingProfile(false);
      return;
    }

    let updateSucceeded = false;
    try {
      await updateCurrentUser(updates, files);
      updateSucceeded = true;
      const currentUser = await refreshUser();
      setProfileBaseline(currentUser);
      setPlayer({
        fullName: currentUser.name || "",
        phone: currentUser.phno || "",
        email: currentUser.email || "",
        gender: currentUser.gender || "",
        club: currentUser.clubName || "",
        address: currentUser.address || "",
      });
      setBirthday(currentUser.birthday?.slice(0, 10) || "");
      setCategories(
        mapUserCategories(currentUser.categories, categoryOptions),
      );
      setIdentityDocuments(
        currentUser.identityDocuments || {
          frontUploaded: false,
          backUploaded: false,
          verificationStatus: null,
        },
      );
      setProfileImage(resolveApiAssetUrl(currentUser.profileImageUrl));
      setProfileImageFile(null);
      setFrontIdFile(null);
      setBackIdFile(null);
      setIsEditing(false);
      setSaved(true);
      setShowSavePasswordModal(false);
      setConfirmPasswordInput("");
      setMessage(
        emailChanged
          ? "Profile updated. Verify your new email with the OTP to complete the email change."
          : "Profile updated successfully.",
      );
    } catch (error) {
      setSaved(updateSucceeded);
      setMessage(
        error instanceof Error
          ? updateSucceeded
            ? `Profile was updated, but the latest details could not be reloaded: ${error.message}`
            : `Unable to update profile: ${error.message}`
          : updateSucceeded
            ? "Profile was updated, but the latest details could not be reloaded."
            : "Unable to update profile.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveClick = () => {
    if (!player.fullName.trim() || !player.email.trim()) {
      setMessage("Name and email are required.");
      return;
    }
    if (player.email.trim() !== (profileBaseline.email || "")) {
      setShowSavePasswordModal(true);
      return;
    }
    saveProfile();
  };

  const verifyAndSave = async (e) => {
    e.preventDefault();
    if (!confirmPasswordInput) {
      setMessage("Enter your current password to change your email.");
      return;
    }
    await saveProfile(confirmPasswordInput);
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPasswordChangeError("");
    if (newPass.length < 8) {
      setPasswordChangeError("The new password must be at least 8 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setPasswordChangeError("The new passwords do not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await updateCurrentUser({
        currentPassword: currentPass,
        password: newPass,
      });
      setShowPasswordModal(false);
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setMessage("Password updated successfully. Use it at your next login.");
      setSaved(true);
    } catch (error) {
      setPasswordChangeError(
        error instanceof Error
          ? error.message
          : "Unable to update password.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f7f8fa",
          fontSize: "16px",
          fontWeight: "800",
          color: "#64748b",
        }}
      >
        Loading Profile...
      </div>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        width: "100%",

        background: "#f7f8fa",
        color: "#172033",
        fontFamily: "'Inter', sans-serif",
        boxSizing: "border-box",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          boxSizing: "border-box",
        }}
      >
        {/* Profile Header */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "24px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            boxSizing: "border-box",
          }}
        >
          <div style={{ position: "relative", marginBottom: "14px" }}>
            <div
              onClick={() => {
                if (isEditing) setShowImageMenu(!showImageMenu);
              }}
              style={{
                width: "96px",
                height: "96px",
                borderRadius: "50%",
                background: "#0f172a",
                border: "3px solid #ae1236",
                overflow: "hidden",
                cursor: isEditing ? "pointer" : "default",
                display: "grid",
                placeItems: "center",
                position: "relative",
              }}
            >
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <span
                  style={{ color: "#fff", fontSize: "28px", fontWeight: "900" }}
                >
                  {(player.fullName || "Player")
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              )}
            </div>

            <div
              style={{
                position: "absolute",
                bottom: "2px",
                right: "2px",
                background: "#21865b",
                color: "#fff",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                display: "grid",
                placeItems: "center",
                border: "2px solid #fff",
              }}
            >
              <VerifiedRoundedIcon style={{ fontSize: "14px" }} />
            </div>

            {isEditing && showImageMenu && (
              <div
                style={{
                  position: "absolute",
                  top: "105px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  background: "#fff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "8px",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                  zIndex: 50,
                  width: "160px",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "8px",
                    fontSize: "12px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  <ImageRoundedIcon style={{ fontSize: "16px" }} /> Change Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProfileImageChange}
                    disabled={!isEditing || isSavingProfile}
                    style={{ display: "none" }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setProfileImage(
                      resolveApiAssetUrl(profileBaseline.profileImageUrl),
                    );
                    setProfileImageFile(null);
                    setShowImageMenu(false);
                    setSaved(false);
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    padding: "8px",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#64748b",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <DeleteOutlineRoundedIcon style={{ fontSize: "16px" }} />{" "}
                  Cancel Photo Change
                </button>
              </div>
            )}
          </div>

          <h1
            style={{
              fontSize: "20px",
              fontWeight: "900",
              color: "#172033",
              margin: "0 0 4px",
            }}
          >
            {player.fullName}
          </h1>
          <div
            style={{
              fontSize: "12.5px",
              color: "#64748b",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              marginBottom: "14px",
            }}
          >
            <ShieldRoundedIcon style={{ fontSize: "16px", color: "#ae1236" }} />{" "}
            {player.club || `${user?.role || "Player"} account`}
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            {playerId && (
              <div
                style={{
                  background: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  padding: "5px 12px",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                  fontWeight: "800",
                }}
              >
                Player ID: {playerId}
              </div>
            )}
            <div
              style={{
                background: "#fff5f7",
                color: "#ae1236",
                border: "1px solid #f8d7da",
                padding: "5px 12px",
                borderRadius: "8px",
                fontSize: "11.5px",
                fontWeight: "800",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <EmojiEventsRoundedIcon style={{ fontSize: "15px" }} />
              {Number.isInteger(rankingPosition) && rankingPosition > 0
                ? `Rank #${rankingPosition} Global`
                : "Unranked Global"}
            </div>
            <div
              style={{
                background: isIdentityVerified
                  ? "#e7f7ee"
                  : isIdentityRejected
                    ? "#fef2f2"
                    : "#fef3c7",
                color: isIdentityVerified
                  ? "#21865b"
                  : isIdentityRejected
                    ? "#b91c1c"
                    : "#92400e",
                border: `1px solid ${isIdentityVerified ? "#bbf7d0" : isIdentityRejected ? "#fecaca" : "#fde68a"}`,
                padding: "5px 12px",
                borderRadius: "8px",
                fontSize: "11.5px",
                fontWeight: "800",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              {isIdentityVerified ? (
                <VerifiedRoundedIcon style={{ fontSize: "15px" }} />
              ) : (
                <ShieldRoundedIcon style={{ fontSize: "15px" }} />
              )}
              Identity: {verificationStatusLabel}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: "12px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              background: "#fff",
              border: "1px solid #eef0f3",
              borderRadius: "14px",
              padding: "16px",
              textAlign: "center",
              boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            }}
          >
            <div
              style={{
                fontSize: "24px",
                fontWeight: "900",
                color: "#172033",
                lineHeight: 1.2,
                marginBottom: "6px",
              }}
            >
              {Number.isFinite(totalRankingPoints)
                ? totalRankingPoints.toLocaleString()
                : "0"}
            </div>
            <div
              style={{
                fontSize: "10.5px",
                fontWeight: "800",
                color: "#64748b",
                marginTop: "4px",
              }}
            >
              TOTAL RANKING POINTS
            </div>
          </div>
        </div>

        {/* SECTION A: Personal Information & Event Categories */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "20px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "16px",
                  fontWeight: "900",
                  color: "#172033",
                  margin: "0 0 3px",
                }}
              >
                A. Personal Information & Event Categories
              </h2>
              <p
                style={{
                  fontSize: "12px",
                  color: "#64748b",
                  margin: 0,
                  fontWeight: "600",
                }}
              >
                Update your certified athlete details and competition divisions.
              </p>
            </div>
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setMessage("");
                  setIsEditing(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  padding: "9px 14px",
                  border: "none",
                  borderRadius: "9px",
                  background: "#ae1236",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: "800",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <EditRoundedIcon style={{ fontSize: "16px" }} />
                Edit Profile
              </button>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "14px",
              boxSizing: "border-box",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Full Name
              </label>
              <input
                type="text"
                value={player.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "6px",
                }}
              >
                Gender
              </label>
              <select
                value={String(player.gender || "").toLowerCase()}
                onChange={(e) => updateField("gender", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  backgroundColor: "#fff",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Birthday
              </label>
              <input
                type="date"
                value={birthday}
                disabled={!isEditing || isSavingProfile}
                onChange={(e) => {
                  setBirthday(e.target.value);
                  setSaved(false);
                }}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Age
              </label>
              <div
                aria-live="polite"
                style={{
                  width: "100%",
                  minHeight: "42px",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  background: isEditing ? "#f8fafc" : "#fff",
                  color: Number.isInteger(age) ? "#172033" : "#64748b",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  boxSizing: "border-box",
                }}
              >
                {Number.isInteger(age)
                  ? `${age} years`
                  : "Set your birthday to show your age"}
              </div>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Phone Number
              </label>
              <input
                type="text"
                value={player.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Email Address
              </label>
              <input
                type="email"
                value={player.email}
                onChange={(e) => updateField("email", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Team / Club Name
              </label>
              <input
                type="text"
                value={player.club}
                onChange={(e) => updateField("club", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#334155",
                  marginBottom: "5px",
                }}
              >
                Full Address
              </label>
              <input
                type="text"
                value={player.address}
                onChange={(e) => updateField("address", e.target.value)}
                disabled={!isEditing || isSavingProfile}
                style={{
                  width: "100%",
                  padding: "11px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <label
                style={{
                  fontSize: "12.5px",
                  fontWeight: "900",
                  color: "#172033",
                }}
              >
                Competition Categories (Max 3 Allowed)
              </label>
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#ae1236",
                }}
              >
                {categories.length}/3 Selected
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "10px",
              }}
            >
              {categories.map((category) => (
                <div
                  key={category.id ?? category.label}
                  style={{
                    background: "#fff5f7",
                    border: "1px solid #f8d7da",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: "800",
                    color: "#ae1236",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <SportsTennisRoundedIcon style={{ fontSize: "15px" }} />{" "}
                  {category.label}
                  <button
                    type="button"
                    onClick={() => removeCategory(category)}
                    disabled={!isEditing || isSavingProfile}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#ae1236",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <CloseRoundedIcon style={{ fontSize: "15px" }} />
                  </button>
                </div>
              ))}
            </div>
            {categories.length < 3 && (
              <select
                value=""
                disabled={
                  !isEditing || isSavingProfile || categoryOptions.length === 0
                }
                onChange={(e) => {
                  addCategory(e.target.value);
                  e.target.value = "";
                }}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px dashed #cbd5e1",
                  fontSize: "12.5px",
                  fontWeight: "800",
                  color: "#475569",
                  background: "#f8f9fa",
                  cursor: "pointer",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              >
                <option value="">+ Add Competition Category</option>
                {categoryOptions
                  .filter(
                    (option) =>
                      !categories.some(
                        (selected) =>
                          String(selected.id) === String(option.id),
                      ),
                  )
                  .map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name || option.categoryCode}
                    </option>
                  ))}
              </select>
            )}
            {categoriesError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: "12px" }}>
                Unable to load categories: {categoriesError}
              </p>
            )}
          </div>
        </div>

        {/* SECTION B: Verified ID Documents (Front & Back NRC Previews) */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "20px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            boxSizing: "border-box",
          }}
        >
          <h2
            style={{
              fontSize: "16px",
              fontWeight: "900",
              color: "#172033",
              margin: "0 0 3px",
            }}
          >
            B. Verified ID Documents (Front & Back NRC / Birth Certificate)
          </h2>
          <p
            style={{
              fontSize: "12px",
              color: "#64748b",
              margin: "0 0 16px",
              fontWeight: "600",
            }}
          >
            Official verified identification documents for BWF age group
            placement.
          </p>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              fontSize: "12px",
              color: isIdentityVerified
                ? "#21865b"
                : isIdentityRejected
                  ? "#b91c1c"
                  : "#92400e",
              background: isIdentityVerified
                ? "#e7f7ee"
                : isIdentityRejected
                  ? "#fef2f2"
                  : "#fef3c7",
              borderRadius: "8px",
              padding: "8px 10px",
              margin: "0 0 16px",
              fontWeight: "700",
            }}
          >
            {isIdentityVerified && (
              <VerifiedRoundedIcon style={{ fontSize: "16px" }} />
            )}
            Verification status: {verificationStatusLabel}
          </div>
          {(frontIdFile || backIdFile) && (
            <p
              style={{
                fontSize: "12px",
                color: "#64748b",
                margin: "-8px 0 16px",
              }}
            >
              Selected identity documents will be uploaded when you save.
            </p>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "14px",
              marginBottom: "18px",
              boxSizing: "border-box",
            }}
          >
            {/* Front Card Preview */}
            <div
              style={{
                background: "#f8f9fa",
                border: "1px solid #cbd5e1",
                borderRadius: "12px",
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "900",
                    color: "#172033",
                  }}
                >
                  Front Side Photo Preview
                </span>
                <span
                  style={{
                    fontSize: "10.5px",
                    color: identityDocuments.frontUploaded ? "#21865b" : "#64748b",
                    fontWeight: "800",
                    background: identityDocuments.frontUploaded
                      ? "#e7f7ee"
                      : "#f1f5f9",
                    padding: "2px 6px",
                    borderRadius: "6px",
                  }}
                >
                  {identityDocuments.frontUploaded ? "Uploaded" : "Not uploaded"}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "130px",
                  borderRadius: "8px",
                  overflow: "hidden",
                  border: "1px solid #cbd5e1",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#64748b",
                  fontSize: "12px",
                  fontWeight: "700",
                }}
              >
                {identityDocuments.frontUploaded
                  ? "Front document uploaded"
                  : "No front document uploaded"}
              </div>
              <label
                style={{
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#ae1236",
                  cursor: "pointer",
                }}
              >
                {frontIdFile?.name || "Upload front document"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    setFrontIdFile(event.target.files?.[0] || null);
                    setSaved(false);
                  }}
                  disabled={!isEditing || isSavingProfile}
                  style={{ display: "block", marginTop: "6px" }}
                />
              </label>
            </div>

            {/* Back Card Preview */}
            <div
              style={{
                background: "#f8f9fa",
                border: "1px solid #cbd5e1",
                borderRadius: "12px",
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "900",
                    color: "#172033",
                  }}
                >
                  Back Side Photo Preview
                </span>
                <span
                  style={{
                    fontSize: "10.5px",
                    color: identityDocuments.backUploaded ? "#21865b" : "#64748b",
                    fontWeight: "800",
                    background: identityDocuments.backUploaded
                      ? "#e7f7ee"
                      : "#f1f5f9",
                    padding: "2px 6px",
                    borderRadius: "6px",
                  }}
                >
                  {identityDocuments.backUploaded ? "Uploaded" : "Not uploaded"}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "130px",
                  borderRadius: "8px",
                  overflow: "hidden",
                  border: "1px solid #cbd5e1",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#64748b",
                  fontSize: "12px",
                  fontWeight: "700",
                }}
              >
                {identityDocuments.backUploaded
                  ? "Back document uploaded"
                  : "No back document uploaded"}
              </div>
              <label
                style={{
                  fontSize: "11.5px",
                  fontWeight: "800",
                  color: "#ae1236",
                  cursor: "pointer",
                }}
              >
                {backIdFile?.name || "Upload back document"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    setBackIdFile(event.target.files?.[0] || null);
                    setSaved(false);
                  }}
                  disabled={!isEditing || isSavingProfile}
                  style={{ display: "block", marginTop: "6px" }}
                />
              </label>
            </div>
          </div>

          {/* Cancel & Save Changes Buttons placed properly under Section B */}
          {isEditing && (
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                borderTop: "1px solid #eef0f3",
                paddingTop: "16px",
                flexWrap: "wrap",
              }}
            >
            <button
              type="button"
              disabled={isSavingProfile}
              onClick={() => {
                setPlayer({
                  fullName: profileBaseline.name || "",
                  phone: profileBaseline.phno || "",
                  email: profileBaseline.email || "",
                  gender: profileBaseline.gender || "",
                  club: profileBaseline.clubName || "",
                  address: profileBaseline.address || "",
                });
                setBirthday(profileBaseline.birthday?.slice(0, 10) || "");
                setCategories(
                  mapUserCategories(
                    profileBaseline.categories,
                    categoryOptions,
                  ),
                );
                setIdentityDocuments(
                  profileBaseline.identityDocuments || {
                    frontUploaded: false,
                    backUploaded: false,
                    verificationStatus: null,
                  },
                );
                setProfileImage(
                  resolveApiAssetUrl(profileBaseline.profileImageUrl),
                );
                setProfileImageFile(null);
                setFrontIdFile(null);
                setBackIdFile(null);
                setShowImageMenu(false);
                setIsEditing(false);
                setSaved(false);
                setMessage("Changes have been cancelled.");
              }}
              style={{
                background: "#f1f5f9",
                color: "#334155",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                padding: "10px 20px",
                fontSize: "13px",
                fontWeight: "900",
                cursor: "pointer",
                flex: "1 1 auto",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={isSavingProfile}
              style={{
                background: "#ae1236",
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                padding: "10px 22px",
                fontSize: "13px",
                fontWeight: "900",
                cursor: isSavingProfile ? "wait" : "pointer",
                opacity: isSavingProfile ? 0.7 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 4px 14px rgba(174,18,54,0.3)",
                flex: "2 1 auto",
              }}
            >
              <SaveRoundedIcon style={{ fontSize: "17px" }} />{" "}
              {isSavingProfile ? "Saving..." : "Save Changes"}
            </button>
            </div>
          )}

          {message && (
            <div
              style={{
                marginTop: "12px",
                padding: "10px 14px",
                borderRadius: "8px",
                background: saved ? "#e7f7ee" : "#fff5f7",
                color: saved ? "#21865b" : "#ae1236",
                fontSize: "12.5px",
                fontWeight: "800",
                textAlign: "center",
              }}
            >
              {message}
            </div>
          )}
        </div>

        {/* SECTION C: Tournament Registrations */}
        <section
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "20px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            boxSizing: "border-box",
          }}
        >
          <div style={{ marginBottom: "14px" }}>
            <h2
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#172033",
                margin: "0 0 4px",
              }}
            >
              C. My Tournament Registrations
            </h2>
            <p
              style={{
                fontSize: "12px",
                color: "#64748b",
                margin: 0,
                fontWeight: "600",
              }}
            >
              Your enrolled tournament categories, including doubles
              registrations created by your partner.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              maxHeight: "420px",
              overflowY: "auto",
              overscrollBehaviorY: "contain",
              paddingRight: "4px",
            }}
          >
            {registrationsLoading ? (
              <p role="status">Loading tournament registrations...</p>
            ) : registrationsError ? (
              <p role="alert" style={{ color: "#b91c1c", margin: 0 }}>
                Unable to load your registrations: {registrationsError}
              </p>
            ) : myRegistrations.length === 0 ? (
              <p style={{ color: "#64748b", margin: 0 }}>
                You have no tournament registrations yet.
              </p>
            ) : (
              myRegistrations.map((registration) => {
                const category = registration.category || {};
                const registrationStatus = (
                  registration.status?.name || "unknown"
                ).toLowerCase();
                const latestPayment = registration.payments?.[0];
                const participantNames = registration.members
                  ?.map((member) => member.user?.name)
                  .filter(Boolean)
                  .join(" & ");
                const registeredDate = registration.registeredAt
                  ? new Date(registration.registeredAt).toLocaleDateString()
                  : "Date not available";
                const statusColor =
                  registrationStatus === "confirmed"
                    ? { foreground: "#166534", background: "#dcfce7" }
                    : ["rejected", "cancelled"].includes(registrationStatus)
                      ? { foreground: "#991b1b", background: "#fee2e2" }
                      : { foreground: "#92400e", background: "#fef3c7" };

                return (
                  <article
                    key={registration.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      padding: "14px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      background: "#f8fafc",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: "1 1 220px" }}>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: "900",
                          color: "#172033",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {category.tournament?.title || "Tournament"}
                      </div>
                      <div
                        style={{
                          marginTop: "8px",
                          fontSize: "11px",
                          fontWeight: "700",
                          color: "#64748b",
                          textTransform: "uppercase",
                        }}
                      >
                        Enrolled category
                      </div>
                      <div
                        style={{
                          marginTop: "3px",
                          fontSize: "14px",
                          fontWeight: "900",
                          color: "#ae1236",
                        }}
                      >
                        {category.categoryName ||
                          category.categoryCode ||
                          "Category unavailable"}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "7px",
                          marginTop: "8px",
                        }}
                      >
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 9px",
                            borderRadius: "999px",
                            background: "#e2e8f0",
                            color: "#334155",
                            fontSize: "11px",
                            fontWeight: "800",
                          }}
                        >
                          Age group: {getAgeGroupLabel(category)}
                        </span>
                        {category.categoryCode && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "700",
                              color: "#64748b",
                            }}
                          >
                            Code: {category.categoryCode}
                          </span>
                        )}
                      </div>
                      {participantNames && (
                        <div
                          style={{
                            marginTop: "7px",
                            fontSize: "11px",
                            color: "#475569",
                          }}
                        >
                          Players: {participantNames}
                        </div>
                      )}
                      <div
                        style={{
                          marginTop: "5px",
                          fontSize: "11px",
                          color: "#64748b",
                        }}
                      >
                        Registered {registeredDate} · Registration #
                        {registration.id}
                        {latestPayment?.status
                          ? ` · Payment: ${latestPayment.status}`
                          : ""}
                      </div>
                    </div>
                    <span
                      style={{
                        flexShrink: 0,
                        padding: "5px 10px",
                        borderRadius: "999px",
                        color: statusColor.foreground,
                        background: statusColor.background,
                        fontSize: "11px",
                        fontWeight: "900",
                        textTransform: "capitalize",
                      }}
                    >
                      {registrationStatus}
                    </span>
                  </article>
                );
              })
            )}
          </div>

          {!registrationsLoading &&
            !registrationsError &&
            registrationPageCount > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: "8px",
                  marginTop: "12px",
                }}
              >
                <button
                  type="button"
                  disabled={registrationPage <= 1}
                  onClick={() => setRegistrationPage((page) => page - 1)}
                  style={{
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                    background: "#fff",
                    color: "#334155",
                    padding: "6px 9px",
                    fontSize: "11px",
                    fontWeight: "800",
                    cursor: registrationPage <= 1 ? "not-allowed" : "pointer",
                  }}
                >
                  Previous
                </button>
                <span style={{ fontSize: "11px", color: "#64748b" }}>
                  Page {registrationPage} of {registrationPageCount}
                </span>
                <button
                  type="button"
                  disabled={registrationPage >= registrationPageCount}
                  onClick={() => setRegistrationPage((page) => page + 1)}
                  style={{
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                    background: "#fff",
                    color: "#334155",
                    padding: "6px 9px",
                    fontSize: "11px",
                    fontWeight: "800",
                    cursor:
                      registrationPage >= registrationPageCount
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  Next
                </button>
              </div>
            )}
        </section>

        {/* SECTION D: Partner Invitations */}
        <section
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "20px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginBottom: "4px",
            }}
          >
            <h2
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#172033",
                margin: 0,
              }}
            >
              D. Partner Invitations
            </h2>
            <button
              type="button"
              onClick={() => setInvitationRefresh((value) => value + 1)}
              disabled={invitationsLoading}
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: "7px",
                background: "#fff",
                color: "#334155",
                padding: "7px 10px",
                fontSize: "11px",
                fontWeight: "800",
                cursor: invitationsLoading ? "wait" : "pointer",
              }}
            >
              Refresh
            </button>
          </div>
          <p
            style={{
              fontSize: "12px",
              color: "#64748b",
              margin: "0 0 16px",
              fontWeight: "600",
            }}
          >
            Track invitations you sent and respond to invitations from other
            players.
          </p>

          {invitationMessage && (
            <p
              role={invitationMessageIsError ? "alert" : "status"}
              style={{
                margin: "0 0 14px",
                padding: "10px 12px",
                borderRadius: "8px",
                color: invitationMessageIsError ? "#b91c1c" : "#166534",
                background: invitationMessageIsError ? "#fef2f2" : "#f0fdf4",
                fontSize: "12px",
                fontWeight: "700",
              }}
            >
              {invitationMessage}
            </p>
          )}
          {invitationsError && (
            <p
              role="alert"
              style={{
                margin: "0 0 14px",
                color: "#b91c1c",
                fontSize: "12px",
                fontWeight: "700",
              }}
            >
              {invitationsError}
            </p>
          )}

          {invitationsLoading ? (
            <p role="status" style={{ color: "#64748b", fontSize: "13px" }}>
              Loading invitations...
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "14px",
              }}
            >
              {[
                {
                  title: "Sent",
                  invitations: sentInvitations,
                  page: sentInvitationPage,
                  pageCount: sentInvitationPageCount,
                  setPage: setSentInvitationPage,
                  status: sentInvitationStatus,
                  setStatus: setSentInvitationStatus,
                  otherUser: (invitation) => invitation.invitedUser,
                  emptyText: "No sent invitations match this filter.",
                  actions: (invitation) =>
                    invitation.status === "pending" ? (
                      <button
                        type="button"
                        disabled={invitationActionId !== null}
                        onClick={() =>
                          handleInvitationAction(invitation, "cancel")
                        }
                        style={{
                          border: "1px solid #dc2626",
                          borderRadius: "7px",
                          background: "#fff",
                          color: "#b91c1c",
                          padding: "7px 10px",
                          fontSize: "11px",
                          fontWeight: "800",
                          cursor: "pointer",
                        }}
                      >
                        {invitationActionId === invitation.id
                          ? "Working..."
                          : "Cancel"}
                      </button>
                    ) : null,
                },
                {
                  title: "Received",
                  invitations: receivedInvitations,
                  page: receivedInvitationPage,
                  pageCount: receivedInvitationPageCount,
                  setPage: setReceivedInvitationPage,
                  status: receivedInvitationStatus,
                  setStatus: setReceivedInvitationStatus,
                  otherUser: (invitation) => invitation.inviter,
                  emptyText: "No received invitations match this filter.",
                  actions: (invitation) =>
                    invitation.status === "pending" ? (
                      <div style={{ display: "flex", gap: "7px" }}>
                        <button
                          type="button"
                          disabled={invitationActionId !== null}
                          onClick={() =>
                            handleInvitationAction(invitation, "accept")
                          }
                          style={{
                            border: "none",
                            borderRadius: "7px",
                            background: "#21865b",
                            color: "#fff",
                            padding: "7px 10px",
                            fontSize: "11px",
                            fontWeight: "800",
                            cursor: "pointer",
                          }}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={invitationActionId !== null}
                          onClick={() =>
                            handleInvitationAction(invitation, "decline")
                          }
                          style={{
                            border: "1px solid #dc2626",
                            borderRadius: "7px",
                            background: "#fff",
                            color: "#b91c1c",
                            padding: "7px 10px",
                            fontSize: "11px",
                            fontWeight: "800",
                            cursor: "pointer",
                          }}
                        >
                          Decline
                        </button>
                      </div>
                    ) : null,
                },
              ].map((group) => (
                <div
                  key={group.title}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "14px",
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginBottom: "10px",
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        color: "#172033",
                        fontSize: "14px",
                        fontWeight: "900",
                      }}
                    >
                      {group.title} ({group.invitations.length})
                    </h3>
                    <select
                      aria-label={`${group.title} invitation status`}
                      value={group.status}
                      disabled={invitationsLoading}
                      onChange={(event) => {
                        group.setPage(1);
                        group.setStatus(event.target.value);
                      }}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        background: "#fff",
                        color: "#334155",
                        padding: "6px 8px",
                        fontSize: "11px",
                        textTransform: "capitalize",
                      }}
                    >
                      {INVITATION_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status === "all" ? "All statuses" : status}
                        </option>
                      ))}
                    </select>
                  </div>
                  {group.invitations.length === 0 ? (
                    <p
                      style={{
                        margin: 0,
                        color: "#64748b",
                        fontSize: "12px",
                      }}
                    >
                      {group.emptyText}
                    </p>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "9px",
                        maxHeight: "360px",
                        overflowY: "auto",
                        overscrollBehaviorY: "contain",
                        paddingRight: "4px",
                      }}
                    >
                      {group.invitations.map((invitation) => {
                        const otherUser = group.otherUser(invitation);
                        const ageGroup = getAgeGroupLabel(
                          invitation.category || {},
                        );
                        return (
                          <article
                            key={invitation.id}
                            style={{
                              background: "#f8f9fa",
                              border: "1px solid #e2e8f0",
                              borderRadius: "9px",
                              padding: "11px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "8px",
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    color: "#172033",
                                    fontSize: "12px",
                                    fontWeight: "900",
                                  }}
                                >
                                  {otherUser?.name || "Player"}
                                </div>
                                <div
                                  style={{
                                    color: "#64748b",
                                    fontSize: "11px",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  {otherUser?.email || "Email unavailable"}
                                </div>
                              </div>
                              <span
                                style={{
                                  flexShrink: 0,
                                  color:
                                    invitation.status === "pending"
                                      ? "#92400e"
                                      : "#475569",
                                  background:
                                    invitation.status === "pending"
                                      ? "#fef3c7"
                                      : "#e2e8f0",
                                  borderRadius: "6px",
                                  padding: "3px 7px",
                                  fontSize: "10px",
                                  fontWeight: "800",
                                  textTransform: "capitalize",
                                }}
                              >
                                {invitation.status}
                              </span>
                            </div>
                            <div
                              style={{
                                marginTop: "8px",
                                color: "#334155",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              {invitation.category?.tournament?.title ||
                                "Tournament"}{" "}
                              ·{" "}
                              {invitation.category?.categoryName ||
                                "Category"}{" "}
                              ·{" "}
                              {ageGroup === "Open / no age limit"
                                ? "Open"
                                : ageGroup}
                            </div>
                            {invitation.createdAt && (
                              <div
                                style={{
                                  marginTop: "4px",
                                  color: "#64748b",
                                  fontSize: "10px",
                                }}
                              >
                                Sent {formatInvitationExpiry(invitation.createdAt)}
                              </div>
                            )}
                            {invitation.respondedAt && (
                              <div
                                style={{
                                  marginTop: "4px",
                                  color: "#64748b",
                                  fontSize: "10px",
                                }}
                              >
                                Responded{" "}
                                {formatInvitationExpiry(invitation.respondedAt)}
                              </div>
                            )}
                            {invitation.expiresAt && (
                              <div
                                style={{
                                  marginTop: "4px",
                                  color: "#64748b",
                                  fontSize: "10px",
                                }}
                              >
                                Expires{" "}
                                {formatInvitationExpiry(invitation.expiresAt)}
                              </div>
                            )}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                marginTop: "9px",
                              }}
                            >
                              {group.actions(invitation)}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {group.pageCount > 1 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "10px",
                      }}
                    >
                      <button
                        type="button"
                        disabled={invitationsLoading || group.page <= 1}
                        onClick={() => group.setPage((page) => page - 1)}
                        style={{
                          border: "1px solid #cbd5e1",
                          borderRadius: "7px",
                          background: "#fff",
                          color: "#334155",
                          padding: "6px 9px",
                          fontSize: "11px",
                          fontWeight: "800",
                          cursor: "pointer",
                        }}
                      >
                        Previous
                      </button>
                      <span style={{ color: "#64748b", fontSize: "11px" }}>
                        Page {group.page} of {group.pageCount}
                      </span>
                      <button
                        type="button"
                        disabled={
                          invitationsLoading || group.page >= group.pageCount
                        }
                        onClick={() => group.setPage((page) => page + 1)}
                        style={{
                          border: "1px solid #cbd5e1",
                          borderRadius: "7px",
                          background: "#fff",
                          color: "#334155",
                          padding: "6px 9px",
                          fontSize: "11px",
                          fontWeight: "800",
                          cursor: "pointer",
                        }}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION E: Tournament Payment Proof Slips History */}
        <div
          id="payment-history"
          style={{
            background: "#fff",
            border: "1px solid #eef0f3",
            borderRadius: "16px",
            padding: "20px 16px",
            boxShadow: "0 4px 16px rgba(20, 30, 50, 0.03)",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "16px",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "16px",
                  fontWeight: "900",
                  color: "#172033",
                  margin: "0 0 3px",
                }}
              >
                E. Tournament Payment Proof Slips History
              </h2>
              <p
                style={{
                  fontSize: "12px",
                  color: "#64748b",
                  margin: 0,
                  fontWeight: "600",
                }}
              >
                All transaction receipts submitted for tournament enrollments
              </p>
            </div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "800",
                color: "#21865b",
                background: "#e7f7ee",
                padding: "4px 8px",
                borderRadius: "6px",
              }}
            >
              {
                paymentSlips.filter((slip) =>
                  ["paid", "verified", "approved"].includes(
                    (slip.status || "").toLowerCase(),
                  ),
                ).length
              }{" "}
              Verified
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              maxHeight: "360px",
              overflowY: "auto",
              overscrollBehaviorY: "contain",
              paddingRight: "4px",
            }}
          >
            {paymentProofError && (
              <p role="alert" style={{ color: "#b91c1c", margin: 0 }}>
                {paymentProofError}
              </p>
            )}
            {paymentsLoading ? (
              <p role="status">Loading payment history...</p>
            ) : paymentsError ? (
              <p role="alert" style={{ color: "#b91c1c" }}>
                Unable to load payment history: {paymentsError}
              </p>
            ) : paymentSlips.length === 0 ? (
              <p>No tournament payment receipts yet.</p>
            ) : (
              paymentSlips.map((slip) => {
                const status = (slip.status || "unknown").toLowerCase();
                const isPaid = ["paid", "verified", "approved"].includes(
                  status,
                );
                const statusLabel = isPaid
                  ? "Verified"
                  : status.charAt(0).toUpperCase() + status.slice(1);
                const numericAmount = Number(slip.amount);
                const amount = Number.isFinite(numericAmount)
                  ? numericAmount.toLocaleString()
                  : slip.amount;
                const rejectionReason =
                  typeof slip.rejectionReason === "string"
                    ? slip.rejectionReason.trim()
                    : "";

                return (
                  <div
                    key={slip.id}
                    style={{
                      background: "#f8f9fa",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      padding: "14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                      boxSizing: "border-box",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        flex: "1 1 200px",
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          background: "#fff5f7",
                          color: "#ae1236",
                          borderRadius: "10px",
                          display: "grid",
                          placeItems: "center",
                          border: "1px solid #f8d7da",
                          flexShrink: 0,
                        }}
                      >
                        <ReceiptLongRoundedIcon style={{ fontSize: "20px" }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "13px",
                            fontWeight: "900",
                            color: "#172033",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {slip.registration?.category?.tournament?.title ||
                            "Tournament"}
                        </div>
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#64748b",
                            fontWeight: "700",
                            marginTop: "2px",
                          }}
                        >
                          {slip.paymentMethodName} •{" "}
                          <span style={{ color: "#ae1236" }}>
                            {amount} {slip.currency || ""}
                          </span>{" "}
                          • Registration #{slip.registrationId}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "800",
                          color: isPaid ? "#21865b" : "#92400e",
                          background: isPaid ? "#e7f7ee" : "#fef3c7",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        {isPaid && (
                          <CheckCircleRoundedIcon
                            style={{ fontSize: "13px" }}
                          />
                        )}
                        {statusLabel}
                      </span>
                      {slip.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => handleViewPaymentSlip(slip)}
                          disabled={paymentProofLoadingId === slip.id}
                          style={{
                            background: "#172033",
                            color: "#fff",
                            border: "none",
                            padding: "7px 12px",
                            borderRadius: "8px",
                            fontSize: "11.5px",
                            fontWeight: "800",
                            cursor:
                              paymentProofLoadingId === slip.id
                                ? "wait"
                                : "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          {paymentProofLoadingId === slip.id
                            ? "Loading Slip..."
                            : "View Slip"}{" "}
                          <OpenInNewRoundedIcon
                            style={{ fontSize: "13px" }}
                          />
                        </button>
                      )}
                    </div>
                    {status === "rejected" && (
                      <div
                        role="note"
                        style={{
                          flex: "1 1 100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          background: "#fef2f2",
                          border: "1px solid #fecaca",
                          color: "#991b1b",
                          fontSize: "12px",
                          lineHeight: 1.5,
                          overflowWrap: "anywhere",
                        }}
                      >
                        <strong>Rejection reason:</strong>{" "}
                        {rejectionReason || "No reason was provided."}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          {!paymentsLoading && !paymentsError && paymentPageCount > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: "8px",
                marginTop: "12px",
              }}
            >
              <button
                type="button"
                disabled={paymentPage <= 1}
                onClick={() => setPaymentPage((page) => page - 1)}
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: "7px",
                  background: "#fff",
                  color: "#334155",
                  padding: "6px 9px",
                  fontSize: "11px",
                  fontWeight: "800",
                  cursor: paymentPage <= 1 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>
              <span style={{ color: "#64748b", fontSize: "11px" }}>
                Page {paymentPage} of {paymentPageCount}
              </span>
              <button
                type="button"
                disabled={paymentPage >= paymentPageCount}
                onClick={() => setPaymentPage((page) => page + 1)}
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: "7px",
                  background: "#fff",
                  color: "#334155",
                  padding: "6px 9px",
                  fontSize: "11px",
                  fontWeight: "800",
                  cursor:
                    paymentPage >= paymentPageCount
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Account Bottom Actions (Password & Logout) */}
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            borderTop: "1px solid #eef0f3",
            paddingTop: "16px",
            boxSizing: "border-box",
          }}
        >
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            style={{
              background: "#fff",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              padding: "11px 18px",
              fontSize: "12.5px",
              fontWeight: "900",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flex: "1 1 auto",
              justifyContent: "center",
            }}
          >
            <LockResetRoundedIcon style={{ fontSize: "18px" }} /> Change
            Password
          </button>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            style={{
              background: "#fff5f7",
              color: "#dc2626",
              border: "1px solid #f8d7da",
              borderRadius: "10px",
              padding: "11px 18px",
              fontSize: "14px",
              fontWeight: "900",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flex: "1 1 auto",
              justifyContent: "center",
            }}
          >
            <LogoutRoundedIcon style={{ fontSize: "17px" }} /> Log Out of
            Account
          </button>
        </div>
      </div>

      {/* MODALS (Password confirmation, document preview, change password, logout) */}
      {showSavePasswordModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(9, 17, 29, 0.6)",
            backdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "380px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              textAlign: "center",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "#fff5f7",
                color: "#ae1236",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 14px",
                border: "1px solid #f8d7da",
              }}
            >
              <LockResetRoundedIcon style={{ fontSize: "22px" }} />
            </div>
            <h2
              style={{
                fontSize: "17px",
                fontWeight: "900",
                color: "#172033",
                margin: "0 0 6px",
              }}
            >
              Confirm Account Password
            </h2>
            <p
              style={{
                fontSize: "12.5px",
                color: "#64748b",
                margin: "0 0 16px",
                lineHeight: "1.4",
              }}
            >
              Enter your current password to confirm the email change.
            </p>
            <form
              onSubmit={verifyAndSave}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  placeholder="Enter your account password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 40px 11px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                  }}
                >
                  {showConfirmPassword ? (
                    <VisibilityOffOutlinedIcon style={{ fontSize: "18px" }} />
                  ) : (
                    <VisibilityOutlinedIcon style={{ fontSize: "18px" }} />
                  )}
                </button>
              </div>
              {message && !saved && (
                <p
                  role="alert"
                  style={{
                    color: "#b91c1c",
                    fontSize: "12px",
                    fontWeight: "700",
                    margin: 0,
                  }}
                >
                  {message}
                </p>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button
                  type="button"
                  disabled={isSavingProfile}
                  onClick={() => {
                    setShowSavePasswordModal(false);
                    setConfirmPasswordInput("");
                  }}
                  style={{
                    flex: 1,
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "none",
                    padding: "11px",
                    borderRadius: "10px",
                    fontWeight: "900",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  style={{
                    flex: 1,
                    background: "#ae1236",
                    color: "#fff",
                    border: "none",
                    padding: "11px",
                    borderRadius: "10px",
                    fontWeight: "900",
                    cursor: "pointer",
                  }}
                >
                  {isSavingProfile ? "Updating..." : "Confirm & Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedDocument && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(9, 17, 29, 0.7)",
            backdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
          onClick={() => setSelectedDocument(null)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "20px",
              maxWidth: "520px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: "900",
                  color: "#172033",
                  margin: 0,
                }}
              >
                {selectedDocument.title}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedDocument(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "50%",
                  width: "30px",
                  height: "30px",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
              >
                <CloseRoundedIcon style={{ fontSize: "16px" }} />
              </button>
            </div>
            <div
              style={{
                width: "100%",
                maxHeight: "320px",
                borderRadius: "10px",
                overflow: "hidden",
                border: "1px solid #cbd5e1",
                background: "#f8f9fa",
                marginBottom: "14px",
              }}
            >
              <img
                src={selectedDocument.file}
                alt="Document Preview"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedDocument(null)}
              style={{
                width: "100%",
                background: "#172033",
                color: "#fff",
                border: "none",
                padding: "11px",
                borderRadius: "10px",
                fontWeight: "900",
                cursor: "pointer",
              }}
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {showPasswordModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(9, 17, 29, 0.6)",
            backdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "380px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              textAlign: "center",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "#fff5f7",
                color: "#ae1236",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 14px",
                border: "1px solid #f8d7da",
              }}
            >
              <LockResetRoundedIcon style={{ fontSize: "22px" }} />
            </div>
            <h2
              style={{
                fontSize: "17px",
                fontWeight: "900",
                color: "#172033",
                margin: "0 0 5px",
              }}
            >
              Change Account Password
            </h2>
            <p
              style={{
                fontSize: "12.5px",
                color: "#64748b",
                margin: "0 0 16px",
                fontWeight: "600",
              }}
            >
              Secure your account with a strong new password.
            </p>

            <form
              onSubmit={changePassword}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <input
                  type={showPass1 ? "text" : "password"}
                  required
                  placeholder="Current Password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 40px 11px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass1(!showPass1)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                  }}
                >
                  {showPass1 ? (
                    <VisibilityOffOutlinedIcon style={{ fontSize: "18px" }} />
                  ) : (
                    <VisibilityOutlinedIcon style={{ fontSize: "18px" }} />
                  )}
                </button>
              </div>

              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <input
                  type={showPass2 ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="New Password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 40px 11px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass2(!showPass2)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                  }}
                >
                  {showPass2 ? (
                    <VisibilityOffOutlinedIcon style={{ fontSize: "18px" }} />
                  ) : (
                    <VisibilityOutlinedIcon style={{ fontSize: "18px" }} />
                  )}
                </button>
              </div>

              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <input
                  type={showPass3 ? "text" : "password"}
                  required
                  placeholder="Confirm New Password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 40px 11px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass3(!showPass3)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                  }}
                >
                  {showPass3 ? (
                    <VisibilityOffOutlinedIcon style={{ fontSize: "18px" }} />
                  ) : (
                    <VisibilityOutlinedIcon style={{ fontSize: "18px" }} />
                  )}
                </button>
              </div>

              {passwordChangeError && (
                <p
                  role="alert"
                  style={{
                    color: "#b91c1c",
                    fontSize: "12px",
                    fontWeight: "700",
                    margin: 0,
                  }}
                >
                  {passwordChangeError}
                </p>
              )}

              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button
                  type="button"
                  disabled={isChangingPassword}
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordChangeError("");
                  }}
                  style={{
                    flex: 1,
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "none",
                    padding: "11px",
                    borderRadius: "10px",
                    fontWeight: "900",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  style={{
                    flex: 1,
                    background: "#ae1236",
                    color: "#fff",
                    border: "none",
                    padding: "11px",
                    borderRadius: "10px",
                    fontWeight: "900",
                    cursor: "pointer",
                  }}
                >
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showLogoutModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(9, 17, 29, 0.6)",
            backdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "360px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "#fff5f7",
                color: "#dc2626",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 12px",
                border: "1px solid #f8d7da",
              }}
            >
              <LogoutRoundedIcon style={{ fontSize: "22px" }} />
            </div>
            <h2
              style={{
                fontSize: "17px",
                fontWeight: "900",
                color: "#172033",
                margin: "0 0 6px",
              }}
            >
              Log out of your account?
            </h2>
            <p
              style={{
                fontSize: "12.5px",
                color: "#64748b",
                margin: "0 0 18px",
                fontWeight: "600",
              }}
            >
              Are you sure you want to end your current session?
            </p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                style={{
                  flex: 1,
                  background: "#f1f5f9",
                  color: "#334155",
                  border: "none",
                  padding: "11px",
                  borderRadius: "10px",
                  fontWeight: "900",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                style={{
                  flex: 1,
                  background: "#dc2626",
                  color: "#fff",
                  border: "none",
                  padding: "11px",
                  borderRadius: "10px",
                  fontWeight: "900",
                  cursor: isLoggingOut ? "wait" : "pointer",
                }}
              >
                {isLoggingOut ? "Logging Out..." : "Log Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
