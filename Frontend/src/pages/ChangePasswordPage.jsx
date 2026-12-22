import { useState } from "react";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authService } from "../api/auth.service";
import { useAuthStore } from "../store/authStore";

const profilePaths = {
  user: "/profile",
  worker: "/worker/profile",
  admin: "/admin/profile",
};

const ChangePasswordPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    setLoading(true);
    try {
      await authService.requestPasswordChangeCode();
      setCodeSent(true);
      toast.success("Verification code sent to your registered email");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await authService.verifyPasswordChangeCode(otp);
      navigate("/change-password/new-password", {
        state: { verificationToken: response.data.verificationToken },
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not verify the code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <Link to={profilePaths[user?.role] || "/"} className="btn-ghost mb-5 gap-2 px-0">
        <ArrowLeft size={17} /> Back to profile
      </Link>

      <div className="flex items-center gap-2">
        {codeSent ? <KeyRound size={20} className="text-denim" /> : <Mail size={20} className="text-denim" />}
        <h1 className="text-2xl font-700">{codeSent ? "Verify your email" : "Change password"}</h1>
      </div>

      {!codeSent ? (
        <>
          <p className="mt-2 text-sm text-ink-500">
            We’ll send a verification code to your registered email
            {user?.email ? <> <span className="font-medium text-ink-700">{user.email}</span></> : ""}.
          </p>
          <button type="button" onClick={handleRequestCode} disabled={loading} className="btn-primary mt-6 w-full">
            {loading ? "Sending..." : "Send verification code"}
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink-500">
            Enter the 6-digit code sent to your registered email. It expires in 15 minutes.
          </p>
          <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="password-change-otp">Verification code</label>
              <input
                id="password-change-otp"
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
            onClick={handleRequestCode}
            disabled={loading}
            className="mt-4 w-full text-sm font-medium text-denim hover:underline disabled:opacity-50"
          >
            Resend code
          </button>
        </>
      )}
    </div>
  );
};

export default ChangePasswordPage;
