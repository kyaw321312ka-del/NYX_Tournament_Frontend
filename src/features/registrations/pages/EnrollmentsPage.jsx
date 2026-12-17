import { useEffect, useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { apiAssetRequest } from "../../../core/api/apiClient";
import {
  getAdminPayments,
  rejectPayment,
  verifyPayment,
} from "../../payments/api/paymentApi";
import {
  getAdminRegistrations,
  updateAdminRegistrationStatus,
} from "../api/registrationApi";
import { getAgeGroupLabel } from "../../tournaments/utils/ageGroup";

const PAGE_SIZE = 20;

const REGISTRATION_STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "waitlisted", label: "Waitlisted" },
];

const PAYMENT_STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "submitted", label: "Submitted" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
];

function formatPaymentDate(date) {
  if (!date) return "Date not set";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date not set";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(parsedDate);
}

function formatPaymentAmount(amount, currency) {
  const value = Number(amount);
  const formattedAmount = Number.isFinite(value)
    ? new Intl.NumberFormat(undefined, {
        maximumFractionDigits: 2,
      }).format(value)
    : String(amount || "0");
  return `${formattedAmount} ${currency || ""}`.trim();
}

function getTeamName(members, creator) {
  const teamNames = [
    ...new Set(
      members
        .map((member) => member.clubName || member.profile?.clubName)
        .filter((name) => typeof name === "string")
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  ];
  const creatorTeam = creator?.clubName || creator?.profile?.clubName;
  return teamNames.join(" & ") || creatorTeam?.trim() || "—";
}

function mapAdminPayment(payment) {
  const registration = payment.registration || {};
  const category = registration.category || {};
  const ageGroupLabel = getAgeGroupLabel(category);
  const members = Array.isArray(registration.members)
    ? registration.members
        .map((member) => member?.user || member?.player || member)
        .filter(Boolean)
    : [];
  const playerIds = members
    .map(
      (member) =>
        member.playerId ||
        (member.id != null ? `#NYX-${member.id}` : null),
    )
    .filter(Boolean);

  return {
    id: payment.id,
    registrationId: payment.registrationId ?? registration.id,
    recordType: "payment",
    playerName:
      members.map((member) => member.name).filter(Boolean).join(" & ") ||
      registration.creator?.name ||
      "Unknown player",
    playerId:
      playerIds.join(" & ") ||
      registration.creator?.playerId ||
      (registration.creator?.id != null
        ? `#NYX-${registration.creator.id}`
        : "—"),
    team: getTeamName(members, registration.creator),
    tournamentName: category.tournament?.title || "Unknown tournament",
    format: category.categoryName || category.categoryCode || "Unknown category",
    ageGroup:
      ageGroupLabel === "Open / no age limit" ? "Open" : ageGroupLabel,
    amount: formatPaymentAmount(payment.amount, payment.currency),
    amountValue: Number(payment.amount),
    currency: payment.currency || "",
    date: formatPaymentDate(payment.createdAt),
    method: payment.paymentMethodName || "—",
    proofImageUrl: payment.proofImageUrl || "",
    status: payment.status || "submitted",
    reason: payment.rejectionReason || "",
  };
}

function mapAdminRegistration(registration) {
  const category = registration.category || {};
  const ageGroupLabel = getAgeGroupLabel(category);
  const members = Array.isArray(registration.members)
    ? registration.members
        .map((member) => member?.user || member?.player || member)
        .filter(Boolean)
    : [];
  const playerIds = members
    .map(
      (member) =>
        member.playerId ||
        (member.id != null ? `#NYX-${member.id}` : null),
    )
    .filter(Boolean);
  return {
    id: registration.id,
    registrationId: registration.id,
    recordType: "registration",
    playerName:
      members.map((member) => member.name).filter(Boolean).join(" & ") ||
      registration.creator?.name ||
      "Unknown player",
    playerId:
      playerIds.join(" & ") ||
      registration.creator?.playerId ||
      (registration.creator?.id != null
        ? `#NYX-${registration.creator.id}`
        : "—"),
    team: getTeamName(members, registration.creator),
    tournamentName: category.tournament?.title || "Unknown tournament",
    format: category.categoryName || category.categoryCode || "Unknown category",
    ageGroup:
      ageGroupLabel === "Open / no age limit" ? "Open" : ageGroupLabel,
    date: formatPaymentDate(registration.registeredAt),
    status: registration.status?.name || "unknown",
  };
}

export default function EnrollmentsPage() {
  const [activeRecordType, setActiveRecordType] = useState("registrations");
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = PAGE_SIZE;
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
    pageCount: 1,
  });
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingRecordId, setUpdatingRecordId] = useState(null);

  // Reject Modal States
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [rejectActionType, setRejectActionType] = useState("payment");
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  // View Reason Modal States
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [currentReason, setCurrentReason] = useState("");

  // Payment Slip Preview Modal States
  const [showImageModal, setShowImageModal] = useState(false);
  const [currentImageSrc, setCurrentImageSrc] = useState("");
  const [selectedProofPayment, setSelectedProofPayment] = useState(null);
  const [isLoadingProof, setIsLoadingProof] = useState(false);
  const [proofError, setProofError] = useState("");

  const [enrollments, setEnrollments] = useState([]);
  const [statusCounts, setStatusCounts] = useState(null);
  const [paymentTotals, setPaymentTotals] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadEnrollments() {
      setIsLoadingRecords(true);
      setLoadError("");
      try {
        const result =
          activeRecordType === "registrations"
            ? await getAdminRegistrations({
                page: currentPage,
                pageSize: PAGE_SIZE,
                status: activeTab,
              })
            : await getAdminPayments({
                page: currentPage,
                pageSize: PAGE_SIZE,
                status: activeTab,
              });
        if (cancelled) return;
        setEnrollments(
          activeRecordType === "registrations"
            ? result.registrations.map(mapAdminRegistration)
            : result.payments.map(mapAdminPayment),
        );
        setPagination(result.pagination);
        setStatusCounts(result.statusCounts);
        setPaymentTotals(
          activeRecordType === "payments" ? result.paymentTotals : null,
        );
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load enrollment records.",
          );
          setEnrollments([]);
          setStatusCounts(null);
          setPaymentTotals(null);
        }
      } finally {
        if (!cancelled) setIsLoadingRecords(false);
      }
    }

    loadEnrollments();
    return () => {
      cancelled = true;
    };
  }, [activeRecordType, activeTab, currentPage]);

  const updateRecordStatusCount = (previousStatus, nextStatus) => {
    if (!previousStatus || !nextStatus || previousStatus === nextStatus) return;
    setStatusCounts((current) => {
      if (!current) return current;
      const next = { ...current };
      if (typeof next[previousStatus] === "number") {
        next[previousStatus] = Math.max(next[previousStatus] - 1, 0);
      }
      if (typeof next[nextStatus] === "number") {
        next[nextStatus] += 1;
      }
      return next;
    });
  };

  const removeReviewedPaymentFromTotal = (payment) => {
    if (activeTab !== "submitted" || !payment) return;
    setPaymentTotals((current) => {
      if (!current) return current;
      return current.map((total) => {
        if (total.currency !== payment.currency) return total;
        const remaining = Math.max(
          Number(total.amount) - payment.amountValue,
          0,
        );
        return { ...total, amount: String(remaining) };
      });
    });
  };

  useEffect(() => {
    if (!selectedProofPayment) return undefined;
    let cancelled = false;

    async function loadPaymentProof() {
      setIsLoadingProof(true);
      setProofError("");
      try {
        const blob = await apiAssetRequest(
          selectedProofPayment.proofImageUrl,
        );
        const imageUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(imageUrl);
          return;
        }
        setCurrentImageSrc(imageUrl);
      } catch (error) {
        if (!cancelled) {
          setProofError(
            error instanceof Error
              ? error.message
              : "Unable to load payment proof.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingProof(false);
      }
    }

    loadPaymentProof();
    return () => {
      cancelled = true;
    };
  }, [selectedProofPayment]);

  useEffect(
    () => () => {
      if (currentImageSrc.startsWith("blob:")) {
        URL.revokeObjectURL(currentImageSrc);
      }
    },
    [currentImageSrc],
  );

  const handleApprove = async (id) => {
    setUpdatingRecordId(id);
    setActionError("");
    try {
      const updatedPayment = await verifyPayment(id);
      const payment = enrollments.find((item) => item.id === id);
      const previousStatus = payment?.status;
      updateRecordStatusCount(previousStatus, updatedPayment.status);
      removeReviewedPaymentFromTotal(payment);
      setEnrollments((current) =>
        activeTab === "submitted"
          ? current.filter((item) => item.id !== id)
          : current.map((item) =>
              item.id === id
                ? {
                    ...item,
                    status: updatedPayment.status,
                    reason: updatedPayment.rejectionReason || "",
                  }
                : item,
            ),
      );
      if (activeTab === "submitted") {
        setPagination((current) => ({
          ...current,
          total: Math.max(Number(current.total) - 1, 0),
        }));
      }
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to approve payment.",
      );
    } finally {
      setUpdatingRecordId(null);
    }
  };

  const openRejectModal = (id, actionType = "payment") => {
    setSelectedEnrollmentId(id);
    setRejectActionType(actionType);
    setRejectReason("");
    setRejectError("");
    setActionError("");
    setShowRejectModal(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      setRejectError("A rejection reason is required.");
      return;
    }

    setUpdatingRecordId(selectedEnrollmentId);
    setRejectError("");
    setActionError("");
    try {
      if (rejectActionType === "registration") {
        const previousStatus = enrollments.find(
          (item) => item.id === selectedEnrollmentId,
        )?.status;
        const updatedRegistration = await updateAdminRegistrationStatus(
          selectedEnrollmentId,
          { status: "rejected", reason: rejectReason.trim() },
        );
        const nextStatus = updatedRegistration.status?.name || "rejected";
        updateRecordStatusCount(previousStatus, nextStatus);
        setEnrollments((current) =>
          activeTab === previousStatus
            ? current.filter((item) => item.id !== selectedEnrollmentId)
            : current.map((item) =>
                item.id === selectedEnrollmentId
                  ? { ...item, status: nextStatus }
                  : item,
              ),
        );
        if (activeTab === previousStatus) {
          setPagination((current) => ({
            ...current,
            total: Math.max(Number(current.total) - 1, 0),
          }));
        }
        setShowRejectModal(false);
        setSelectedEnrollmentId(null);
        setRejectReason("");
        return;
      }

      const updatedPayment = await rejectPayment(
        selectedEnrollmentId,
        rejectReason,
      );
      const payment = enrollments.find(
        (item) => item.id === selectedEnrollmentId,
      );
      const previousStatus = payment?.status;
      updateRecordStatusCount(previousStatus, updatedPayment.status);
      removeReviewedPaymentFromTotal(payment);
      setEnrollments((current) =>
        activeTab === "submitted"
          ? current.filter((item) => item.id !== selectedEnrollmentId)
          : current.map((item) =>
              item.id === selectedEnrollmentId
                ? {
                    ...item,
                    status: updatedPayment.status,
                    reason: updatedPayment.rejectionReason || rejectReason.trim(),
                  }
                : item,
            ),
      );
      if (activeTab === "submitted") {
        setPagination((current) => ({
          ...current,
          total: Math.max(Number(current.total) - 1, 0),
        }));
      }
      setShowRejectModal(false);
      setSelectedEnrollmentId(null);
      setRejectReason("");
    } catch (error) {
      setRejectError(
        error instanceof Error
          ? error.message
          : "Unable to reject payment.",
      );
    } finally {
      setUpdatingRecordId(null);
    }
  };

  const openPaymentProof = (payment) => {
    setSelectedProofPayment(payment);
    setCurrentImageSrc("");
    setProofError("");
    setShowImageModal(true);
  };

  const closePaymentProof = () => {
    setShowImageModal(false);
    setSelectedProofPayment(null);
    setCurrentImageSrc("");
    setProofError("");
  };

  const formatAgeGroupOptions = new Map(
    enrollments.map((item) => [
      JSON.stringify([item.format, item.ageGroup]),
      { format: item.format, ageGroup: item.ageGroup },
    ]),
  );
  if (formatFilter !== "All" && !formatAgeGroupOptions.has(formatFilter)) {
    const [format, ageGroup] = JSON.parse(formatFilter);
    formatAgeGroupOptions.set(formatFilter, { format, ageGroup });
  }
  const formatOptions = [...formatAgeGroupOptions.entries()];
  const filteredData = enrollments.filter((item) => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      item.playerName.toLowerCase().includes(normalizedQuery) ||
      item.tournamentName.toLowerCase().includes(normalizedQuery) ||
      item.team.toLowerCase().includes(normalizedQuery);
    const matchesFormat =
      formatFilter === "All" ||
      JSON.stringify([item.format, item.ageGroup]) === formatFilter;
    return matchesSearch && matchesFormat;
  });
  const currentRows = isLoadingRecords ? [] : filteredData;
  const totalPages = Math.max(Number(pagination.pageCount) || 1, 1);
  const statusTabs =
    activeRecordType === "registrations"
      ? REGISTRATION_STATUS_TABS
      : PAYMENT_STATUS_TABS;
  const selectedPaymentStatusLabel =
    PAYMENT_STATUS_TABS.find((tab) => tab.value === activeTab)?.label ||
    activeTab;
  const indexOfFirstRow = (currentPage - 1) * rowsPerPage;
  const indexOfLastRow = indexOfFirstRow + currentRows.length;
  const emptyRowsCount =
    currentRows.length > 0
      ? Math.max(rowsPerPage - currentRows.length, 0)
      : 0;
  const firstVisiblePage = Math.max(
    Math.min(currentPage - 2, totalPages - 4),
    1,
  );
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index,
  );
  const selectedEnrollment = enrollments.find(
    (item) => item.id === selectedEnrollmentId,
  );

  return (
    <div
      style={{
        padding: "24px",
        backgroundColor: "#f8fafc",
        minHeight: "calc(100vh - 75px)",
        boxSizing: "border-box",
        fontFamily: "sans-serif",
      }}
    >
      {/* Record type, status, format, search, and export filters */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div
            role="tablist"
            aria-label="Enrollment record type"
            style={{ display: "flex", gap: "6px" }}
          >
            {[
              { value: "registrations", label: "Registrations" },
              { value: "payments", label: "Payments" },
            ].map((type) => (
              <button
                key={type.value}
                type="button"
                role="tab"
                aria-selected={activeRecordType === type.value}
                onClick={() => {
                  setActiveRecordType(type.value);
                  setActiveTab("all");
                  setCurrentPage(1);
                  setStatusCounts(null);
                  setPaymentTotals(null);
                }}
                style={{
                  padding: "8px 12px",
                  backgroundColor:
                    activeRecordType === type.value ? "#0f172a" : "#e2e8f0",
                  color: activeRecordType === type.value ? "#fff" : "#475569",
                  border: "none",
                  borderRadius: "7px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {type.label}
              </button>
            ))}
          </div>
          <div
            role="tablist"
            aria-label={`${activeRecordType} status`}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              backgroundColor: "#e2e8f0",
              padding: "4px",
              borderRadius: "8px",
            }}
          >
            {statusTabs.map((tab) => {
              const isActive = activeTab === tab.value;
              const count =
                statusCounts?.[tab.value] ??
                (isActive ? pagination.total : null);
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab.value);
                    setCurrentPage(1);
                  }}
                  style={{
                    padding: "8px 12px",
                    backgroundColor: isActive ? "#ffffff" : "transparent",
                    color: isActive ? "#0f172a" : "#64748b",
                    border: "none",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: isActive ? "bold" : "600",
                    cursor: "pointer",
                    boxShadow: isActive ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  }}
                >
                  {tab.label}({count ?? "—"})
                </button>
              );
            })}
          </div>
        </div>

        {/* Play Format Filter & Search & Export */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          {/* Play Format and Age Group Dropdown Filter */}
          <select
            value={formatFilter}
            onChange={(e) => {
              setFormatFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              fontSize: "12px",
              fontWeight: "600",
              color: "#334155",
              outline: "none",
              cursor: "pointer",
            }}
          >
            <option value="All">Format / Age Group: All</option>
            {formatOptions.map(([value, option]) => (
              <option key={value} value={value}>
                {option.format} · {option.ageGroup}
              </option>
            ))}
          </select>

          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              width: "260px",
            }}
          >
            <SearchIcon
              style={{
                position: "absolute",
                left: "12px",
                color: "#94a3b8",
                fontSize: "18px",
              }}
            />
            <input
              type="text"
              placeholder="Search tournaments, players, or clubs..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                width: "100%",
                padding: "9px 12px 9px 38px",
                backgroundColor: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "12px",
                outline: "none",
              }}
            />
          </div>

          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              backgroundColor: "#0f172a",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            <FileDownloadOutlinedIcon style={{ fontSize: "16px" }} /> Export
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            color: "#b91c1c",
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            fontSize: "13px",
          }}
        >
          {actionError}
        </div>
      )}
      {/* Enrollments Table Card */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          overflowX: "auto",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            fontSize: "12px",
          }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                color: "#64748b",
                fontSize: "11px",
                fontWeight: "bold",
                textTransform: "uppercase",
              }}
            >
              <th style={{ padding: "14px 16px" }}>No.</th>
              <th style={{ padding: "14px 16px" }}>Registration ID</th>
              <th style={{ padding: "14px 16px" }}>Player ID</th>
              <th style={{ padding: "14px 16px" }}>Player Name</th>
              <th style={{ padding: "14px 16px" }}>Team</th>
              <th style={{ padding: "14px 16px" }}>Tournament</th>
              <th
                style={{
                  padding: "14px 16px",
                  verticalAlign: "middle",
                }}
              >
                Categories
              </th>
              {activeRecordType === "registrations" ? (
                <>
                  <th style={{ padding: "14px 16px" }}>Registered Date</th>
                  <th style={{ padding: "14px 16px" }}>Registration Status</th>
                </>
              ) : (
                <>
                  <th style={{ padding: "14px 16px" }}>Payment Details</th>
                  <th style={{ padding: "14px 16px" }}>Submission Date</th>
                  <th style={{ padding: "14px 16px" }}>Payment Status</th>
                </>
              )}
              <th style={{ padding: "14px 16px", textAlign: "center" }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {currentRows.length > 0 ? (
              currentRows.map((row, rowIndex) => (
                <tr
                  key={row.id}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    color: "#334155",
                  }}
                >
                  <td style={{ padding: "14px 16px", fontWeight: "bold" }}>
                    {indexOfFirstRow + rowIndex + 1}
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: "600" }}>
                    {row.registrationId != null
                      ? `#${row.registrationId}`
                      : "—"}
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: "600" }}>
                    {row.playerId}
                  </td>
                  <td
                    style={{
                      padding: "14px 16px",
                      fontWeight: "600",
                      color: "#0f172a",
                    }}
                  >
                    {row.playerName}
                  </td>
                  <td style={{ padding: "14px 16px" }}>{row.team}</td>
                  <td style={{ padding: "14px 16px" }}>{row.tournamentName}</td>
                  <td
                    style={{
                      padding: "14px 16px",
                      verticalAlign: "middle",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "7px",
                      }}
                    >
                      <span>{row.format}</span>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 9px",
                          borderRadius: "999px",
                          backgroundColor: "#f1f5f9",
                          color: "#475569",
                          fontSize: "11px",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.ageGroup}
                      </span>
                    </div>
                  </td>
                  {activeRecordType === "registrations" ? (
                    <>
                      <td style={{ padding: "14px 16px", color: "#64748b" }}>
                        {row.date}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 9px",
                            borderRadius: "999px",
                            backgroundColor:
                              row.status === "confirmed"
                                ? "#dcfce7"
                                : row.status === "rejected" ||
                                    row.status === "cancelled"
                                  ? "#fee2e2"
                                  : "#f1f5f9",
                            color:
                              row.status === "confirmed"
                                ? "#166534"
                                : row.status === "rejected" ||
                                    row.status === "cancelled"
                                  ? "#b91c1c"
                                  : "#475569",
                            fontSize: "11px",
                            fontWeight: 700,
                            textTransform: "capitalize",
                          }}
                        >
                          {row.status}
                        </span>
                      </td>
                    </>
                  ) : (
                    <>
                      <td
                        style={{
                          padding: "14px 16px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: "7px",
                          }}
                        >
                          <strong style={{ color: "#16a34a" }}>
                            Amount: {row.amount}
                          </strong>
                          <span
                            style={{
                              backgroundColor: "#f1f5f9",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: "bold",
                            }}
                          >
                            {row.method}
                          </span>
                          <button
                            type="button"
                            onClick={() => openPaymentProof(row)}
                            disabled={!row.proofImageUrl}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              padding: "6px 9px",
                              backgroundColor: row.proofImageUrl ? "#eff6ff" : "#f1f5f9",
                              color: row.proofImageUrl ? "#1d4ed8" : "#94a3b8",
                              border: "1px solid #bfdbfe",
                              borderRadius: "6px",
                              cursor: row.proofImageUrl ? "pointer" : "not-allowed",
                              fontSize: "11px",
                            }}
                          >
                            <VisibilityOutlinedIcon style={{ fontSize: "14px" }} />
                            {row.proofImageUrl ? "View proof" : "No proof"}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", color: "#64748b" }}>
                        {row.date}
                      </td>
                      <td style={{ padding: "14px 16px", textTransform: "capitalize" }}>
                        {row.status}
                      </td>
                    </>
                  )}
                  <td style={{ padding: "14px 16px", textAlign: "center" }}>
                    {activeRecordType === "registrations" ? (
                      ["pending", "confirmed"].includes(row.status) ? (
                        <button
                          type="button"
                          onClick={() => openRejectModal(row.id, "registration")}
                          disabled={updatingRecordId === row.id}
                          style={{
                            backgroundColor: "#dc2626",
                            color: "#fff",
                            border: "none",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "bold",
                            cursor:
                              updatingRecordId === row.id ? "wait" : "pointer",
                          }}
                        >
                          Reject registration
                        </button>
                      ) : (
                        "—"
                      )
                    ) : (
                      <>
                        {row.status === "submitted" && (
                          <div
                            style={{
                              display: "flex",
                              gap: "6px",
                              justifyContent: "center",
                            }}
                          >
                            <button
                              onClick={() => handleApprove(row.id)}
                              disabled={updatingRecordId === row.id}
                              style={{
                                backgroundColor: "#16a34a",
                                color: "#fff",
                                border: "none",
                                padding: "6px 12px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                cursor:
                                  updatingRecordId === row.id ? "wait" : "pointer",
                              }}
                            >
                              {updatingRecordId === row.id ? "Saving..." : "Approve"}
                            </button>
                            <button
                              onClick={() => openRejectModal(row.id, "payment")}
                              disabled={updatingRecordId === row.id}
                              style={{
                                backgroundColor: "#dc2626",
                                color: "#fff",
                                border: "none",
                                padding: "6px 12px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                cursor:
                                  updatingRecordId === row.id ? "wait" : "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {row.status === "paid" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              color: "#16a34a",
                              fontWeight: "bold",
                              backgroundColor: "#f0fdf4",
                              padding: "4px 10px",
                              borderRadius: "6px",
                            }}
                          >
                            <CheckCircleOutlineOutlinedIcon
                              style={{ fontSize: "14px" }}
                            />{" "}
                            Paid
                          </span>
                        )}
                        {row.status === "rejected" && (
                          <button
                            onClick={() => {
                              setCurrentReason(row.reason);
                              setShowReasonModal(true);
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              backgroundColor: "#fef2f2",
                              color: "#dc2626",
                              border: "1px solid #fecaca",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "bold",
                              cursor: "pointer",
                            }}
                          >
                            <VisibilityOutlinedIcon style={{ fontSize: "14px" }} />{" "}
                            View Reason
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={activeRecordType === "registrations" ? 10 : 11}
                  style={{
                    padding: "40px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  {isLoadingRecords
                    ? "Loading records..."
                    : loadError
                      ? loadError
                      : `No ${activeRecordType} found matching your filter criteria.`}
                </td>
              </tr>
            )}

            {/* Empty Rows to keep table height consistent */}
            {Array.from({ length: emptyRowsCount }).map((_, idx) => (
              <tr
                key={`empty-${idx}`}
                style={{ borderBottom: "1px solid #f1f5f9", height: "47px" }}
              >
                <td
                  colSpan={activeRecordType === "registrations" ? 6 : 8}
                  style={{ padding: "14px 16px", color: "transparent" }}
                >
                  -
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination Footer */}
        <div
          style={{
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              fontSize: "12px",
              color: "#64748b",
            }}
          >
            <span>
              Showing {currentRows.length > 0 ? indexOfFirstRow + 1 : 0} to{" "}
              {currentRows.length > 0 ? indexOfLastRow : 0} of{" "}
              {pagination.total} entries
            </span>
            {activeRecordType === "payments" && paymentTotals && (
              <strong style={{ color: "#166534" }}>
                Total payments for {selectedPaymentStatusLabel} (all pages):{" "}
                {paymentTotals.length
                  ? paymentTotals
                      .map((total) =>
                        formatPaymentAmount(total.amount, total.currency),
                      )
                      .join(" + ")
                  : "0"}
              </strong>
            )}
          </div>
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              style={{
                padding: "6px 12px",
                backgroundColor: "#fff",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: currentPage === 1 ? "not-allowed" : "pointer",
                color: currentPage === 1 ? "#94a3b8" : "#334155",
              }}
            >
              Previous
            </button>
            {visiblePages.map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor:
                    currentPage === page ? "#0f172a" : "#fff",
                  color: currentPage === page ? "#fff" : "#334155",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{
                padding: "6px 12px",
                backgroundColor: "#fff",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                fontSize: "12px",
                cursor:
                  currentPage === totalPages
                    ? "not-allowed"
                    : "pointer",
                color:
                  currentPage === totalPages
                    ? "#94a3b8"
                    : "#334155",
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
      {/* PAYMENT SLIP PREVIEW MODAL */}
      {showImageModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "600px",
              padding: "24px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              position: "relative",
            }}
          >
            {/* Close X Icon at Top Right */}
            <button
              onClick={closePaymentProof}
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <CloseIcon style={{ fontSize: "20px" }} />
            </button>

            {/* Image Preview Container */}
            <div
              style={{
                margin: "16px 0 24px 0",
                maxHeight: "400px",
                overflow: "hidden",
                display: "flex",
                justifyContent: "center",
              }}
            >
              {isLoadingProof ? (
                <p role="status" style={{ color: "#64748b" }}>
                  Loading payment proof...
                </p>
              ) : proofError ? (
                <p role="alert" style={{ color: "#b91c1c" }}>
                  {proofError}
                </p>
              ) : currentImageSrc ? (
                <img
                  src={currentImageSrc}
                  alt="Payment proof"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "380px",
                    objectFit: "contain",
                    borderRadius: "8px",
                  }}
                />
              ) : (
                <p style={{ color: "#64748b" }}>No payment proof available.</p>
              )}
            </div>

            {/* Bottom Action Bar with Close Preview Button aligned to the Right */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                width: "100%",
              }}
            >
              <button
                onClick={closePaymentProof}
                style={{
                  padding: "10px 24px",
                  backgroundColor: "#dc2626",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT REASON MODAL */}
      {showRejectModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "480px",
              padding: "28px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              position: "relative",
            }}
          >
            <button
              onClick={() => setShowRejectModal(false)}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <CloseIcon style={{ fontSize: "18px" }} />
            </button>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  backgroundColor: "#fef2f2",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#dc2626",
                }}
              >
                <ErrorOutlineIcon style={{ fontSize: "20px" }} />
              </div>
              <h2
                style={{
                  fontSize: "16px",
                  fontWeight: "bold",
                  color: "#0f172a",
                  margin: "0",
                }}
              >
                {rejectActionType === "registration"
                  ? "Reject Registration"
                  : "Reject Payment"}{" "}
                <span style={{ color: "#dc2626" }}>*</span>
              </h2>
            </div>

            {rejectActionType === "registration" &&
              selectedEnrollment?.status === "confirmed" && (
                <p
                  style={{
                    margin: "0 0 16px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    backgroundColor: "#fff7ed",
                    color: "#9a3412",
                    fontSize: "12px",
                    lineHeight: 1.5,
                  }}
                >
                  This rejects the registration only. Its payment remains marked
                  as paid; this action does not issue a refund.
                </p>
              )}

            <div style={{ marginBottom: "20px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "6px",
                }}
              >
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: "bold",
                    color: "#334155",
                  }}
                >
                  {rejectActionType === "registration"
                    ? "Reason for rejecting registration"
                    : "Additional Note / Athlete Feedback"}
                </label>
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>
                  Max {rejectActionType === "registration" ? 500 : 600} characters
                </span>
              </div>
              <textarea
                rows="4"
                maxLength={rejectActionType === "registration" ? 500 : 600}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  rejectActionType === "registration"
                    ? "Enter the reason for rejecting this registration..."
                    : "Enter additional note for the athlete... (e.g. Please re-upload a clear screenshot showing transaction time and bank reference number)"
                }
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              ></textarea>
              {rejectError && (
                <p
                  role="alert"
                  style={{ color: "#b91c1c", fontSize: "12px", margin: "8px 0 0" }}
                >
                  {rejectError}
                </p>
              )}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                onClick={() => setShowRejectModal(false)}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  color: "#334155",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={updatingRecordId === selectedEnrollmentId}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#dc2626",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  cursor:
                    updatingRecordId === selectedEnrollmentId
                      ? "wait"
                      : "pointer",
                }}
              >
                {updatingRecordId === selectedEnrollmentId
                  ? "Sending..."
                  : rejectActionType === "registration"
                    ? "Confirm Registration Rejection"
                    : "Confirm & Send Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW REASON MODAL */}
      {showReasonModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "440px",
              padding: "28px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              position: "relative",
            }}
          >
            <button
              onClick={() => setShowReasonModal(false)}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <CloseIcon style={{ fontSize: "18px" }} />
            </button>

            <h2
              style={{
                fontSize: "16px",
                fontWeight: "bold",
                color: "#0f172a",
                marginBottom: "12px",
              }}
            >
              Rejection Feedback Note
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: "#475569",
                backgroundColor: "#f8fafc",
                padding: "16px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                lineHeight: "1.5",
                margin: "0 0 20px 0",
              }}
            >
              {currentReason || "No specific feedback provided."}
            </p>

            <button
              onClick={() => setShowReasonModal(false)}
              style={{
                width: "100%",
                padding: "10px",
                backgroundColor: "#0f172a",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
