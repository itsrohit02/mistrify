import { useEffect, useState } from "react";
import { Users, Briefcase, CalendarCheck, Wallet, ShieldAlert, CheckCircle2 } from "lucide-react";
import { adminService } from "../../api/misc.service";
import { Spinner, ErrorState } from "../../components/ui/States";
import { Link } from "react-router-dom";

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = () =>
    adminService
      .getDashboard()
      .then((res) => setStats(res.data))
      .catch((requestError) => {
        setStats(null);
        setError(requestError.response?.data?.message || "We couldn't load the admin dashboard.");
      })
      .finally(() => setLoading(false));

  const load = () => {
    setLoading(true);
    setError("");
    fetchDashboard();
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return <ErrorState onRetry={load} />;

  const cards = [
    { icon: Users, label: "Customers", value: stats.totalUsers, to: "/admin/users" },
    { icon: Briefcase, label: "Workers", value: stats.totalWorkers, to: "/admin/workers?tab=all" },
    { icon: CalendarCheck, label: "Bookings", value: stats.totalBookings, to: "/admin/bookings" },
    { icon: CheckCircle2, label: "Completed", value: stats.completedBookings, to: "/admin/bookings?status=paid" },
    { icon: Wallet, label: "Payment", value: stats.totalPayments, to: "/admin/payments" },
    { icon: ShieldAlert, label: "Pending Verifications", value: stats.pendingVerifications, to: "/admin/workers?tab=pending" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-700">Admin Dashboard</h1>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card p-5 transition-colors hover:border-brand">
            <c.icon size={18} className="text-amber-dark" />
            <p className="mt-2 text-xl font-700 text-ink-900">{c.value}</p>
            <p className="text-xs text-ink-400">{c.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
