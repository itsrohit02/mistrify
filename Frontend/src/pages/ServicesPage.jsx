import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import { serviceService, categoryService } from "../api/service.service";
import ServiceCard from "../components/ServiceCard";
import { Spinner } from "../components/ui/States";
import { EmptyState } from "../components/ui/States";
import { notificationService } from "../api/misc.service";
import { useAuthStore } from "../store/authStore";
import { toast } from "sonner";

const ServicesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [exactServices, setExactServices] = useState([]);
  const [nearbyServices, setNearbyServices] = useState([]);
  const category = searchParams.get("category") || "";
  const locationRef = useRef(null);
  const initialSearchRef = useRef({
    category,
    query: searchParams.get("q"),
  });
  const { isAuthenticated } = useAuthStore();
  const requiresLocation = Boolean(category && !searchParams.get("location"));

  useEffect(() => {
    categoryService
      .list()
      .then((res) => {
        const nextCategories = res.data.categories || [];
        setCategories(nextCategories);
        const { category: initialCategory, query: initialQuery } = initialSearchRef.current;
        if (initialCategory && !initialQuery) {
          const selected = nextCategories.find((item) => item._id === initialCategory);
          if (selected) setQ(selected.name);
        }
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Failed to load service categories.");
      });
  }, []);

  useEffect(() => {
    if (requiresLocation) return;

    serviceService
      .list({
        q: searchParams.get("q") || undefined,
        category: category || undefined,
        location: searchParams.get("location") || undefined,
        expand: searchParams.get("expand") || undefined,
      })
      .then((res) => {
        setServices(res.data.services || []);
        setExactServices(res.data.exactServices || []);
        setNearbyServices(res.data.nearbyServices || []);
      })
      .catch(() => {
        setServices([]);
        setExactServices([]);
        setNearbyServices([]);
      })
      .finally(() => setLoading(false));
  }, [searchParams, category, requiresLocation]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!location.trim()) {
      toast.error("Please enter your city, area, or pincode.");
      locationRef.current?.focus();
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (category) next.set("category", category);
    else next.delete("category");
    if (q) next.set("q", q);
    else next.delete("q");
    if (location) next.set("location", location);
    else next.delete("location");
    setLoading(true);
    setSearchParams(next);
  };

  const expandSearch = () => {
    const next = new URLSearchParams(searchParams);
    next.set("expand", "true");
    setLoading(true);
    setSearchParams(next);
  };

  const notifyLocation = async () => {
    if (!isAuthenticated) return;
    try {
      await notificationService.createLocationAlert({
        location,
        city: searchParams.get("city") || "",
        area: searchParams.get("area") || "",
        pincode: searchParams.get("pincode") || "",
      });
      toast.success("We’ll notify you when a worker joins this location.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save location alert.");
    }
  };

  const setCategory = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set("category", id);
    else next.delete("category");
    const selected = categories.find((item) => item._id === id);
    const nextQuery = selected?.name || "";
    setQ(nextQuery);

    if (!location.trim()) {
      if (nextQuery) next.set("q", nextQuery);
      else next.delete("q");
      setLoading(false);
      setSearchParams(next);
      toast.error("Please enter your city, area, or pincode.");
      requestAnimationFrame(() => locationRef.current?.focus());
      return;
    }

    if (nextQuery) next.set("q", nextQuery);
    else next.delete("q");
    if (location) next.set("location", location);
    else next.delete("location");
    setLoading(true);
    setSearchParams(next);
    requestAnimationFrame(() => locationRef.current?.focus());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-700">Browse Services</h1>

      <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-2 max-w-2xl sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search services..."
            className="input pl-10"
          />
        </div>
        <input
          ref={locationRef}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City, area or pincode"
          required
          className="input sm:w-48"
        />
        <button type="submit" className="btn-primary shrink-0">Search</button>
      </form>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => setCategory("")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
            !category ? "bg-ink-900 text-white border-ink-900" : "border-ink-100 text-ink-600"
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => setCategory(cat._id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              category === cat._id ? "bg-ink-900 text-white border-ink-900" : "border-ink-100 text-ink-600"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {requiresLocation ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="Enter your location to search services."
            description="Add your city, area, or pincode, then search again."
          />
        ) : loading ? (
          <Spinner label="Loading services..." />
        ) : services.length === 0 ? (
          <div>
            <EmptyState
              icon={SlidersHorizontal}
              title={location ? "No workers available in your location." : "No services found"}
              description={location ? "Try the nearest area or expand your search range." : "Try a different search term or category."}
            />
            {location && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={expandSearch} className="btn-outline">Search Nearest Area</button>
                <button type="button" onClick={expandSearch} className="btn-outline">Expand Search Range</button>
                {isAuthenticated && (
                  <button type="button" onClick={notifyLocation} className="btn-primary">Notify Me When a Worker Joins</button>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {location && exactServices.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-700">Exact Location Matches</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {exactServices.map((s) => <ServiceCard key={s._id} service={s} />)}
                </div>
              </section>
            )}
            {location && nearbyServices.length > 0 && (
              <section className={exactServices.length > 0 ? "mt-8" : ""}>
                <h2 className="mb-4 text-lg font-700">Nearby Workers</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {nearbyServices.map((s) => <ServiceCard key={s._id} service={s} />)}
                </div>
              </section>
            )}
            {!location && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {services.map((s) => <ServiceCard key={s._id} service={s} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ServicesPage;
