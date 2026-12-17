import { apiRequest } from "../../../core/api/apiClient";
import {
  clearIdempotencyKey,
  getIdempotencyKey,
} from "../../../core/api/idempotency";

const ADMIN_PAYMENT_STATUSES = ["all", "submitted", "paid", "rejected"];

async function getAdminPaymentStatusCounts() {
  const counts = await Promise.all(
    ADMIN_PAYMENT_STATUSES.map(async (status) => {
      const query = new URLSearchParams({
        page: "1",
        pageSize: "1",
        status,
      });
      const response = await apiRequest(`/admin/payments?${query}`);
      const total = Number(response?.pagination?.total);
      if (
        response?.success !== true ||
        !Array.isArray(response.data) ||
        response.pagination?.total == null ||
        !Number.isFinite(total)
      ) {
        throw new Error(
          (typeof response?.message === "string" && response.message) ||
            "The server returned invalid payment status counts.",
        );
      }
      return total;
    }),
  );

  return Object.fromEntries(
    ADMIN_PAYMENT_STATUSES.map((status, index) => [status, counts[index]]),
  );
}

async function getAdminPaymentTotals(status) {
  const pageSize = 100;
  const getPage = async (page) => {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      status,
    });
    const response = await apiRequest(`/admin/payments?${query}`);
    if (response?.success !== true || !Array.isArray(response.data)) {
      throw new Error(
        (typeof response?.message === "string" && response.message) ||
          "The server returned an invalid payment list for totals.",
      );
    }
    return response;
  };

  const firstPage = await getPage(1);
  const total = Number(firstPage.pagination?.total);
  const pageCount = Number.isFinite(total)
    ? Math.ceil(total / pageSize)
    : Number(firstPage.pagination?.pageCount) || 1;
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(pageCount - 1, 0) }, (_, index) =>
      getPage(index + 2),
    ),
  );
  const amountByCurrency = new Map();

  for (const payment of [
    ...firstPage.data,
    ...remainingPages.flatMap((response) => response.data),
  ]) {
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount)) {
      throw new Error("The server returned an invalid payment amount.");
    }
    const currency = payment.currency || "";
    const currentMinorAmount = amountByCurrency.get(currency) || 0;
    amountByCurrency.set(
      currency,
      currentMinorAmount + Math.round(amount * 100),
    );
  }

  return [...amountByCurrency.entries()].map(([currency, amount]) => ({
    currency,
    amount: (amount / 100).toFixed(2),
  }));
}

async function fetchPaymentMethods(path) {
  const response = await apiRequest(path);
  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid payment method list.",
    );
  }

  return response.data;
}

export async function getPaymentMethods() {
  return fetchPaymentMethods("/admin/payment-methods");
}

export async function getEnrollmentPaymentMethods() {
  return fetchPaymentMethods("/payment-methods");
}

export async function getPendingPayments({ page = 1, pageSize = 20 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const response = await apiRequest(`/admin/payments/pending?${query}`);
  if (
    response?.success !== true ||
    !Array.isArray(response.data) ||
    response.data.some((payment) => !payment || payment.id == null)
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid pending payment list.",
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

export async function getAdminPayments({
  page = 1,
  pageSize = 20,
  status = "all",
} = {}) {
  if (!["all", "submitted", "paid", "rejected"].includes(status)) {
    throw new Error("Unsupported payment status filter.");
  }
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status,
  });
  const response = await apiRequest(`/admin/payments?${query}`);
  if (
    response?.success !== true ||
    !Array.isArray(response.data) ||
    response.data.some((payment) => !payment || payment.id == null)
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid payment list.",
    );
  }

  const pagination = response.pagination || {
    page,
    pageSize,
    total: response.data.length,
    pageCount: 1,
  };
  const [statusCounts, paymentTotals] = await Promise.all([
    response.statusCounts || getAdminPaymentStatusCounts(),
    Array.isArray(response.paymentTotals)
      ? response.paymentTotals
      : getAdminPaymentTotals(status),
  ]);

  return {
    payments: response.data,
    statusCounts,
    paymentTotals,
    pagination,
  };
}

export async function verifyPayment(id) {
  if (id == null || String(id).trim() === "") {
    throw new Error("A payment ID is required.");
  }
  const scope = `payment-verify:${id}`;
  const idempotencyKey = getIdempotencyKey(scope, { id, action: "verify" });
  const response = await apiRequest(
    `/admin/payments/${encodeURIComponent(id)}/verify`,
    {
      method: "PATCH",
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );
  if (
    response?.success !== true ||
    response.data?.id == null ||
    response.data.status !== "paid"
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm the payment as paid.",
    );
  }
  clearIdempotencyKey(scope, idempotencyKey);
  return response.data;
}

export async function rejectPayment(id, rejectionReason) {
  if (id == null || String(id).trim() === "") {
    throw new Error("A payment ID is required.");
  }
  if (typeof rejectionReason !== "string" || !rejectionReason.trim()) {
    throw new Error("A rejection reason is required.");
  }
  const normalizedReason = rejectionReason.trim();
  const scope = `payment-reject:${id}`;
  const idempotencyKey = getIdempotencyKey(scope, {
    id,
    action: "reject",
    rejectionReason: normalizedReason,
  });
  const response = await apiRequest(
    `/admin/payments/${encodeURIComponent(id)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason: normalizedReason }),
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );
  if (
    response?.success !== true ||
    response.data?.id == null ||
    response.data.status !== "rejected"
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm the payment as rejected.",
    );
  }
  clearIdempotencyKey(scope, idempotencyKey);
  return response.data;
}

export async function createPaymentMethod({
  paymentMethodName,
  accountName,
  accountNumber,
  qrImage,
}) {
  if (qrImage) {
    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(qrImage.type)) {
      throw new Error("Choose a JPEG, PNG, or WebP QR image.");
    }
    if (qrImage.size > 5 * 1024 * 1024) {
      throw new Error("The QR image must be 5 MB or smaller.");
    }
  }

  const body = new FormData();
  body.append("paymentMethodName", paymentMethodName);
  body.append("accountName", accountName);
  body.append("accountNumber", accountNumber);
  if (qrImage) body.append("qrImage", qrImage, qrImage.name);

  const response = await apiRequest("/admin/payment-methods", {
    method: "POST",
    body,
  });

  if (
    response?.success !== true ||
    !response.data ||
    response.data.id == null
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm payment method creation.",
    );
  }

  return response.data;
}

export async function updatePaymentMethodStatus(id, isActive) {
  const response = await apiRequest(
    `/admin/payment-methods/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    },
  );

  if (response?.success !== true) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm the payment method status update.",
    );
  }

  return response;
}
