import { useState } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authService } from "../api/auth.service";

const ForgotPasswordVerifyPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  if (typeof email !== "string" || !email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const handleVerifyCode = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await authService.verifyPasswordResetCode(email, otp);
      navigate("/forgot-password/new-password", {
        state: { verificationToken: response.data.verificationToken },
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not verify reset code");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      await authService.requestPasswordReset(email);
      setOtp("");
      toast.success("If an account exists for this email, a new code has been sent");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send reset code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12">
      <Link to="/forgot-password" className="btn-ghost mb-5 w-fit gap-2 px-0">
        <ArrowLeft size={17} /> Change email
      </Link>
      <div className="flex items-center gap-2">
        <KeyRound size={20} className="text-denim" />
        <h1 className="text-2xl font-700">Verify reset code</h1>
      </div>
      <p className="mt-1 text-sm text-ink-400">
        If an account exists for <span className="font-medium">{email}</span>, a reset code has been sent.
        It expires in 15 minutes.
      </p>
      <form onSubmit={handleVerifyCode} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="reset-otp">Email verification code</label>
          <input
            id="reset-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className="input"
            placeholder="Enter 6-digit code"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Verifying..." : "Verify code"}
        </button>
      </form>
      <button
        type="button"
        onClick={handleResendCode}
        disabled={loading}
        className="mt-4 text-sm font-medium text-denim hover:underline disabled:opacity-50"
      >
        Resend code
      </button>
    </div>
  );
};

export default ForgotPasswordVerifyPage;
