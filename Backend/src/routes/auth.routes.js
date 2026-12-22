import { Router } from "express";
import {
  register,
  login,
  logout,
  refreshAccessToken,
  getCurrentUser,
  requestAuthenticatedPasswordChangeCode,
  verifyAuthenticatedPasswordChangeCode,
  completeAuthenticatedPasswordChange,
  requestPasswordReset,
  verifyPasswordResetCode,
  completePasswordReset,
  resendEmailVerificationCode,
  verifyEmail,
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  forgotPasswordEmailLimiter,
  forgotPasswordIpLimiter,
  emailVerificationAttemptEmailLimiter,
  emailVerificationAttemptLimiter,
  emailVerificationRequestEmailLimiter,
  emailVerificationRequestIpLimiter,
  loginLimiter,
  passwordResetLimiter,
  passwordResetEmailLimiter,
  passwordChangeCodeRequestLimiter,
  passwordChangeCodeVerifyLimiter,
  passwordChangeCompleteLimiter,
  refreshTokenLimiter,
  registrationLimiter,
} from "../middlewares/rateLimit.middleware.js";

const router = Router();

router.post("/register", registrationLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/resend-verification", emailVerificationRequestIpLimiter, emailVerificationRequestEmailLimiter, resendEmailVerificationCode);
router.post("/verify-email", emailVerificationAttemptLimiter, emailVerificationAttemptEmailLimiter, verifyEmail);
router.post("/forgot-password", forgotPasswordIpLimiter, forgotPasswordEmailLimiter, requestPasswordReset);
router.post(
  "/forgot-password/verify-code",
  passwordResetLimiter,
  passwordResetEmailLimiter,
  verifyPasswordResetCode
);
router.patch("/forgot-password/complete", passwordResetLimiter, completePasswordReset);
router.post("/refresh", refreshTokenLimiter, refreshAccessToken);
router.post("/logout", verifyJWT, logout);
router.get("/me", verifyJWT, getCurrentUser);
router.post(
  "/change-password/request-code",
  verifyJWT,
  passwordChangeCodeRequestLimiter,
  requestAuthenticatedPasswordChangeCode
);
router.post(
  "/change-password/verify-code",
  verifyJWT,
  passwordChangeCodeVerifyLimiter,
  verifyAuthenticatedPasswordChangeCode
);
router.patch(
  "/change-password/complete",
  verifyJWT,
  passwordChangeCompleteLimiter,
  completeAuthenticatedPasswordChange
);

export default router;
