import { apiRequest } from "../../../core/api/apiClient";
import {
  clearIdempotencyKey,
  getFileFingerprint,
  getIdempotencyKey,
} from "../../../core/api/idempotency";

const ADMIN_REGISTRATION_STATUSES = [
  "all",
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "waitlisted",
];

function getErrorMessage(response, fallback) {
  return (
    (typeof response?.message === "string" && response.message) ||
    fallback
  );
}

async function getAdminRegistrationStatusCounts() {
  const counts = await Promise.all(
    ADMIN_REGISTRATION_STATUSES.map(async (status) => {
      const query = new URLSearchParams({
        page: "1",
        pageSize: "1",
        status,
      });
      const response = await apiRequest(`/admin/registrations?${query}`);
      const total = Number(response?.pagination?.total);
      if (
        response?.success !== true ||
        !Array.isArray(response.data) ||
        response.pagination?.total == null ||
        !Number.isFinite(total)
      ) {
        throw new Error(
          getErrorMessage(
            response,
            "The server returned invalid registration status counts.",
          ),
        );
      }
      return total;
    }),
  );

  return Object.fromEntries(
    ADMIN_REGISTRATION_STATUSES.map((status, index) => [
      status,
      counts[index],
    ]),
  );
}

export async function createTournamentRegistration(tournamentCategoryId) {
  const scope = `registration:${tournamentCategoryId}`;
  const idempotencyKey = getIdempotencyKey(scope, { tournamentCategoryId });
  const response = await apiRequest("/registrations", {
    method: "POST",
    body: JSON.stringify({ tournamentCategoryId }),
    headers: { "Idempotency-Key": idempotencyKey },
  });

  const registrationId =
    response?.data?.id ?? response?.data?.registrationId;
  if (response?.success !== true || registrationId == null) {
    throw new Error(
      getErrorMessage(
        response,
        "The server did not return a registration ID.",
      ),
    );
  }

  clearIdempotencyKey(scope, idempotencyKey);
  return { ...response.data, id: registrationId };
}

export async function cancelRegistrationForPartnerChange(registrationId) {
  if (registrationId == null || String(registrationId).trim() === "") {
    throw new Error("A registration ID is required to change partners.");
  }

  const response = await apiRequest(
    `/registrations/${encodeURIComponent(registrationId)}/change-partner`,
    { method: "POST" },
  );
  if (
    response?.success !== true ||
    String(response.data?.id) !== String(registrationId) ||
    response.data?.status?.name !== "cancelled"
  ) {
    throw new Error(
      getErrorMessage(
        response,
        "The server did not confirm cancellation of the previous registration.",
      ),
    );
  }

  return response.data;
}

export async function createPartnerInvitation(
  tournamentCategoryId,
  partnerEmail,
) {
  const response = await apiRequest("/registrations/partner-invitations", {
    method: "POST",
    body: JSON.stringify({ tournamentCategoryId, partnerEmail }),
  });

  if (
    response?.success !== true ||
    response.data?.id == null ||
    response.data?.invitedUserId == null
  ) {
    throw new Error(
      getErrorMessage(
        response,
        "The server did not confirm the partner invitation.",
      ),
    );
  }

  return response.data;
}

export async function getPartnerInvitations(
  direction,
  { page = 1, pageSize = 20, status = "all" } = {},
) {
  if (!["sent", "received"].includes(direction)) {
    throw new Error("Invitation direction must be sent or received.");
  }
  if (!["all", "pending", "accepted", "declined", "expired", "cancelled"].includes(status)) {
    throw new Error("Unsupported invitation status filter.");
  }

  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status,
  });
  const response = await apiRequest(
    `/registrations/partner-invitations/${direction}?${query}`,
  );

  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(
        response,
        `The server returned an invalid ${direction} invitations list.`,
      ),
    );
  }

  return {
    invitations: response.data,
    pagination: response.pagination || {
      page,
      pageSize,
      total: response.data.length,
      pageCount: 1,
    },
  };
}

export async function getAdminCategoryPartnerInvitations(
  categoryId,
  { page = 1, pageSize = 20, status = "all" } = {},
) {
  if (categoryId == null || String(categoryId).trim() === "") {
    throw new Error("A tournament category is required to load invitation history.");
  }
  if (!["all", "pending", "accepted", "declined", "expired", "cancelled"].includes(status)) {
    throw new Error("Unsupported invitation status filter.");
  }

  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status,
  });
  const response = await apiRequest(
    `/admin/tournament-categories/${encodeURIComponent(categoryId)}/partner-invitations?${query}`,
  );
  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(
        response,
        "The server returned an invalid category invitation history.",
      ),
    );
  }

  return {
    invitations: response.data,
    pagination: response.pagination || {
      page,
      pageSize,
      total: response.data.length,
      pageCount: 1,
    },
  };
}

export async function respondToPartnerInvitation(invitationId, action) {
  if (!["accept", "decline", "cancel"].includes(action)) {
    throw new Error("Unsupported partner invitation action.");
  }

  const scope = `partner-invitation-accept:${invitationId}`;
  const idempotencyKey =
    action === "accept"
      ? getIdempotencyKey(scope, { invitationId, action })
      : null;
  const response = await apiRequest(
    `/registrations/partner-invitations/${encodeURIComponent(invitationId)}/${action}`,
    {
      method: "POST",
      ...(idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : {}),
    },
  );

  if (response?.success !== true) {
    throw new Error(
      getErrorMessage(
        response,
        `The server did not confirm the invitation ${action}.`,
      ),
    );
  }

  if (idempotencyKey) clearIdempotencyKey(scope, idempotencyKey);
  return response.data;
}

export async function getMyRegistrationHistory({
  page = 1,
  pageSize = 20,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const response = await apiRequest(`/registrations/mine?${query}`);

  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(
        response,
        "The server returned an invalid registration list.",
      ),
    );
  }

  return {
    registrations: response.data,
    pagination: response.pagination || {
      page,
      pageSize,
      total: response.data.length,
      pageCount: 1,
    },
  };
}

export async function getMyRegistrations(options) {
  const result = await getMyRegistrationHistory(options);
  return result.registrations;
}

export async function getAdminRegistrations({
  page = 1,
  pageSize = 20,
  status = "all",
} = {}) {
  if (
    !["all", "pending", "confirmed", "rejected", "cancelled", "waitlisted"].includes(
      status,
    )
  ) {
    throw new Error("Unsupported registration status filter.");
  }
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status,
  });
  const response = await apiRequest(`/admin/registrations?${query}`);
  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(response, "The server returned an invalid registration list."),
    );
  }

  const pagination = response.pagination || {
    page,
    pageSize,
    total: response.data.length,
    pageCount: 1,
  };
  const statusCounts =
    response.statusCounts || (await getAdminRegistrationStatusCounts());

  return {
    registrations: response.data,
    statusCounts,
    pagination,
  };
}

export async function updateAdminRegistrationStatus(id, { status, reason } = {}) {
  if (id == null || String(id).trim() === "") {
    throw new Error("A registration ID is required.");
  }
  if (status !== "rejected") {
    throw new Error("Unsupported registration status action.");
  }

  const response = await apiRequest(
    `/admin/registrations/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, reason }),
    },
  );
  if (response?.success !== true || response.data?.id == null) {
    throw new Error(
      getErrorMessage(
        response,
        "The server did not confirm the registration rejection.",
      ),
    );
  }
  return response.data;
}

export async function getMyPayments({ page = 1, pageSize = 20 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const response = await apiRequest(`/payments/my?${query}`);

  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(response, "The server returned an invalid payment list."),
    );
  }

  return {
    payments: response.data,
    pagination: response.pagination || {
      page,
      pageSize,
      total: response.data.length,
      pageCount: 1,
    },
  };
}

export async function submitRegistrationPayment({
  registrationId,
  tournamentCategoryId,
  paymentMethodId,
  transactionReference,
  proof,
}) {
  const proofFingerprint = proof ? await getFileFingerprint(proof) : null;
  const createsRegistration = registrationId == null;
  if (createsRegistration && tournamentCategoryId == null) {
    throw new Error(
      "A tournament category is required to create a registration with payment.",
    );
  }
  const scope = createsRegistration
    ? `payment-submit-new-registration:${tournamentCategoryId}`
    : `payment-submit:${registrationId}`;
  const idempotencyPayload = {
    ...(createsRegistration ? { tournamentCategoryId } : { registrationId }),
    paymentMethodId,
    transactionReference: transactionReference?.trim() || "",
    proof: proof
      ? {
          name: proof.name,
          size: proof.size,
          type: proof.type,
          sha256: proofFingerprint,
        }
      : null,
  };
  const idempotencyKey = getIdempotencyKey(scope, idempotencyPayload);
  const formData = new FormData();
  formData.append("paymentMethodId", String(paymentMethodId));
  if (createsRegistration) {
    formData.append("tournamentCategoryId", String(tournamentCategoryId));
  }
  if (transactionReference?.trim()) {
    formData.append("transactionReference", transactionReference.trim());
  }
  formData.append("proof", proof, proof.name);

  const response = await apiRequest(
    createsRegistration
      ? "/registrations/payments"
      : `/registrations/${encodeURIComponent(registrationId)}/payments`,
    {
      method: "POST",
      body: formData,
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );

  if (response?.success !== true) {
    throw new Error(
      getErrorMessage(response, "The server did not confirm payment submission."),
    );
  }
  if (createsRegistration && response.data?.registrationId == null) {
    throw new Error(
      "The server did not confirm the registration created with this payment.",
    );
  }

  clearIdempotencyKey(scope, idempotencyKey);
  return response;
}
