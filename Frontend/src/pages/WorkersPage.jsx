import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Users } from "lucide-react";
import { workerService } from "../api/worker.service";
import { Spinner, EmptyState } from "../components/ui/States";
import { notificationService } from "../api/misc.service";
import { useAuthStore } from "../store/authStore";

const WorkersPage = () => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState("");
  const [submittedLocation, setSubmittedLocation] = useState("");
  const [exactWorkers, setExactWorkers] = useState([]);
  const [nearbyWorkers, setNearbyWorkers] = useState([]);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    workerService
      .listWorkers(submittedLocation ? { location: submittedLocation } : {})
      .then((res) => {
        setWorkers(res.data.workers || []);
        setExactWorkers(res.data.exactWorkers || []);
        setNearbyWorkers(res.data.nearbyWorkers || []);
      })
      .catch(() => setWorkers([]))
      .finally(() => setLoading(false));
  }, [submittedLocation]);

  const handleLocationSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    setSubmittedLocation(location.trim());
  };

  const expandSearch = () => {
    setLoading(true);
    workerService
      .listWorkers({ location: submittedLocation, expand: "true" })
      .then((res) => {
        setWorkers(res.data.workers || []);
        setExactWorkers(res.data.exactWorkers || []);
        setNearbyWorkers(res.data.nearbyWorkers || []);
      })
      .finally(() => setLoading(false));
  };

  const notifyLocation = async () => {
    if (!isAuthenticated) return;
    await notificationService.createLocationAlert({ location: submittedLocation });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Local professionals</p>
          <h1 className="mt-2 text-2xl font-700">Find the right worker</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-400">Browse trusted professionals, compare their experience, and choose the right person for your work.</p>
        </div>
        {!loading && workers.length > 0 && <p className="text-sm font-medium text-ink-400">{workers.length} workers</p>}
      </div>

      <form onSubmit={handleLocationSearch} className="mt-5 flex max-w-xl gap-2">
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City, area or pincode"
          className="input"
        />
        <button type="submit" className="btn-primary shrink-0">Search</button>
      </form>

      <div className="mt-8">
        {loading ? (
          <Spinner label="Loading workers..." />
        ) : workers.length === 0 ? (
          submittedLocation ? (
            <div>
              <EmptyState icon={Users} title="No workers available in your location." description="Search nearby areas or wait for a local worker." />
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={expandSearch} className="btn-outline">Search Nearest Area</button>
                <button type="button" onClick={expandSearch} className="btn-outline">Expand Search Range</button>
                {isAuthenticated && (
                  <button type="button" onClick={notifyLocation} className="btn-primary">Notify Me When a Worker Joins</button>
                )}
              </div>
            </div>
          ) : (
            <EmptyState icon={Users} title="No workers available yet" />
          )
        ) : (
          <>
            {exactWorkers.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-700">Exact Location Matches</h2>
                <WorkerGrid workers={exactWorkers} />
              </section>
            )}
            {nearbyWorkers.length > 0 && (
              <section className={exactWorkers.length > 0 ? "mt-8" : ""}>
                <h2 className="mb-4 text-lg font-700">Nearby Workers</h2>
                <WorkerGrid workers={nearbyWorkers} />
              </section>
            )}
            {!submittedLocation && (
              <WorkerGrid workers={workers} />
            )}
          </>
        )}
      </div>
    </div>
  );
};

const WorkerGrid = ({ workers }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {workers.map((w) => (
      <Link key={w._id} to={`/workers/${w.user?._id}`} className="card p-5 transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_8px_24px_rgba(135,131,128,0.08)]">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-denim overflow-hidden flex items-center justify-center text-white font-semibold shrink-0">
            {w.user?.avatar?.url ? (
              <img src={w.user.avatar.url} alt="" className="h-full w-full object-cover" />
            ) : (
              w.user?.name?.charAt(0)
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-900 truncate">{w.user?.name}</p>
            <p className="text-xs text-ink-400 flex items-center gap-1">
              <Star size={12} className="fill-amber text-amber" /> {w.ratingAverage?.toFixed(1) || "New"} ({w.ratingCount || 0})
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-400 line-clamp-2">{w.bio || "No bio yet."}</p>
        {w.serviceAreas?.length > 0 && (
          <p className="mt-2 text-xs text-ink-600">Services: {w.serviceAreas.join(", ")}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {w.categories?.slice(0, 3).map((c) => (
            <span key={c._id} className="rounded-sm bg-ink-50 px-2 py-0.5 text-[11px] text-ink-600">
              {c.name}
            </span>
          ))}
        </div>
      </Link>
    ))}
  </div>
);

export default WorkersPage;
