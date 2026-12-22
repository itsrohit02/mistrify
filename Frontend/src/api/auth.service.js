import api from "./axios";

export const authService = {
  register: (data) => api.post("/auth/register", data).then((r) => r.data),
  login: (data) => api.post("/auth/login", data).then((r) => r.data),
  verifyEmail: (data) => api.post("/auth/verify-email", data).then((r) => r.data),
  resendEmailVerificationCode: (email) => api.post("/auth/resend-verification", { email }).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  getMe: () => api.get("/auth/me").then((r) => r.data),
  requestPasswordChangeCode: () => api.post("/auth/change-password/request-code").then((r) => r.data),
  verifyPasswordChangeCode: (otp) => api.post("/auth/change-password/verify-code", { otp }).then((r) => r.data),
  completePasswordChange: (data) => api.patch("/auth/change-password/complete", data).then((r) => r.data),
  requestPasswordReset: (email) => api.post("/auth/forgot-password", { email }).then((r) => r.data),
  verifyPasswordResetCode: (email, otp) =>
    api.post("/auth/forgot-password/verify-code", { email, otp }).then((r) => r.data),
  completePasswordReset: (data) => api.patch("/auth/forgot-password/complete", data).then((r) => r.data),
};
