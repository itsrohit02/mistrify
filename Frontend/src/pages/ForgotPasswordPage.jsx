import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authService } from "../api/auth.service";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRequestCode = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await authService.requestPasswordReset(email);
      navigate("/forgot-password/verify", { state: { email } });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send reset code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12">
      <Link to="/login" className="btn-ghost mb-5 w-fit gap-2 px-0">
        <ArrowLeft size={17} /> Back to login
      </Link>
      <div className="flex items-center gap-2">
        <Mail size={20} className="text-denim" />
        <h1 className="text-2xl font-700">Forgot password?</h1>
      </div>
      <p className="mt-1 text-sm text-ink-400">
        Enter your registered email. If an account exists, we’ll send a 6-digit reset code.
      </p>
      <form onSubmit={handleRequestCode} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="reset-email">Email</label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            className="input"
            placeholder="Enter your registered email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Sending..." : "Send reset code"}
        </button>
      </form>
    </div>
  );
};

export default ForgotPasswordPage;
