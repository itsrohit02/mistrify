import { LOCATION_MAPPINGS, NEARBY_LOCATION_MAPPINGS } from "../config/locationMappings.js";

export const normalizeLocation = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

export const normalizePincode = (value) => String(value || "").replace(/\D/g, "").trim();

export const normalizeServiceAreas = (values) => {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  return values
    .map((value) => String(value || "").trim())
    .filter((value) => {
      const normalized = normalizeLocation(value);
      if (!normalized || seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
};

export const normalizePincodes = (values) => {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.map(normalizePincode).filter((value) => /^\d{4,10}$/.test(value)))];
};

export const parseLocationQuery = ({ location, city, area, pincode }) => ({
  location: normalizeLocation(location),
  city: normalizeLocation(city),
  area: normalizeLocation(area),
  pincode: normalizePincode(pincode),
});

const getCanonicalCity = (location) => {
  const normalized = normalizeLocation(location);
  for (const [city, mapping] of Object.entries(LOCATION_MAPPINGS)) {
    if (normalized === mapping.city || mapping.aliases.some((alias) => normalized === normalizeLocation(alias))) {
      return city;
    }
  }
  return normalized;
};

const isNearMappingMatch = (customerLocation, workerAreas) => {
  const customer = normalizeLocation(customerLocation);
  if (!customer) return false;
  const customerCity = getCanonicalCity(customer);
  const normalizedWorkerAreas = workerAreas.map(normalizeLocation);

  for (const [baseCity, nearbyAreas] of Object.entries(NEARBY_LOCATION_MAPPINGS)) {
    const normalizedNearbyAreas = nearbyAreas.map(normalizeLocation);
    const customerIsBaseCity = customerCity === baseCity;
    const customerIsNearby = normalizedNearbyAreas.includes(customer);

    if (customerIsBaseCity) {
      if (normalizedWorkerAreas.some((area) => normalizedNearbyAreas.includes(area))) return true;
    }
    if (customerIsNearby) {
      if (normalizedWorkerAreas.includes(normalizeLocation(baseCity))) return true;
      if (normalizedWorkerAreas.some((area) => getCanonicalCity(area) === baseCity)) return true;
    }
  }
  return false;
};

export const matchWorkerLocation = (profile, locationQuery) => {
  const query = parseLocationQuery(locationQuery || {});
  const workerAreas = normalizeServiceAreas(profile?.serviceAreas || []);
  const normalizedWorkerAreas = workerAreas.map(normalizeLocation);
  const workerPincodes = normalizePincodes(profile?.pincodes || []);

  if (query.pincode) {
    if (workerPincodes.includes(query.pincode)) {
      return { matchType: "exact", priority: 1, matchedBy: "pincode" };
    }
  }

  const exactArea = normalizeLocation(query.area || query.location);
  if (exactArea && normalizedWorkerAreas.includes(exactArea)) {
    return { matchType: "exact", priority: 2, matchedBy: "area" };
  }

  const exactCity = normalizeLocation(query.city || (query.location ? query.location : ""));
  if (exactCity) {
    const customerCanonicalCity = getCanonicalCity(exactCity);
    const workerCanonicalCities = normalizedWorkerAreas.map(getCanonicalCity);
    if (workerCanonicalCities.includes(customerCanonicalCity) || normalizedWorkerAreas.includes(exactCity)) {
      return { matchType: "exact", priority: 3, matchedBy: "city" };
    }
  }

  const nearbyLocation = query.location || query.area || query.city;
  if (nearbyLocation && isNearMappingMatch(nearbyLocation, workerAreas)) {
    return { matchType: "nearby", priority: 4, matchedBy: "configured_mapping" };
  }

  return { matchType: "none", priority: 5, matchedBy: null };
};

export const rankWorkersByLocation = (profiles, locationQuery) =>
  profiles
    .map((profile) => ({ profile, locationMatch: matchWorkerLocation(profile, locationQuery) }))
    .filter(({ locationMatch }) => locationMatch.matchType !== "none")
    .sort((a, b) => a.locationMatch.priority - b.locationMatch.priority);
