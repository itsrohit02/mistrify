import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authService } from "../api/auth.service";
import { useAuthStore } from "../store/authStore";

const profilePaths = {
  user: "/profile",
  worker: "/worker/profile",
  admin: "/admin/profile",
};

const NewPasswordPage = ({ mode = "change" }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role);
  const isPasswordReset = mode === "reset";
  const verificationToken = location.state?.verificationToken;
  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [visible, setVisible] = useState({ newPassword: false, confirmPassword: false });
  const [saving, setSaving] = useState(false);

  if (!verificationToken) {
    return <Navigate to={isPasswordReset ? "/forgot-password" : "/change-password"} replace />;
  }

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }

    setSaving(true);
    try {
      if (isPasswordReset) {
        await authService.completePasswordReset({ verificationToken, ...form });
        toast.success("Password reset successfully");
        navigate("/login", { replace: true });
      } else {
        await authService.completePasswordChange({ verificationToken, ...form });
        toast.success("Password changed successfully");
        navigate(profilePaths[role] || "/", { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <Link to={isPasswordReset ? "/forgot-password" : "/change-password"} className="btn-ghost mb-5 gap-2 px-0">
        <ArrowLeft size={17} /> {isPasswordReset ? "Start over" : "Back"}
      </Link>
      <div className="flex items-center gap-2">
        <LockKeyhole size={20} className="text-denim" />
        <h1 className="text-2xl font-700">{isPasswordReset ? "Reset your password" : "Set a new password"}</h1>
      </div>
      <p className="mt-2 text-sm text-ink-500">Your verification code is confirmed. Choose your new password.</p>

      <form onSubmit={handleSubmit} className="mt-6 card space-y-4 p-5">
        <PasswordField
          id="new-password"
          label="New password"
          value={form.newPassword}
          visible={visible.newPassword}
          onChange={(value) => updateField("newPassword", value)}
          onToggle={() => setVisible((current) => ({ ...current, newPassword: !current.newPassword }))}
        />
        <PasswordField
          id="confirm-password"
          label="Confirm new password"
          value={form.confirmPassword}
          visible={visible.confirmPassword}
          onChange={(value) => updateField("confirmPassword", value)}
          onToggle={() => setVisible((current) => ({ ...current, confirmPassword: !current.confirmPassword }))}
        />
        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Saving..." : isPasswordReset ? "Reset password" : "Change password"}
        </button>
      </form>
    </div>
  );
};

const PasswordField = ({ id, label, value, visible, onChange, onToggle }) => (
  <div>
    <label className="label" htmlFor={id}>{label}</label>
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        minLength={6}
        autoComplete="new-password"
        className="input pr-11"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-ink-400 hover:text-brand"
        aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  </div>
);

export default NewPasswordPage;
