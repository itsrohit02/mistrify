import Service from "../models/service.model.js";
import ApiError from "../utils/ApiError.js";
import { parsePagination } from "../utils/pagination.js";
import WorkerProfile from "../models/workerProfile.model.js";
import User from "../models/user.model.js";
import { matchWorkerLocation, parseLocationQuery } from "./location.service.js";

export const getVerifiedWorkerIds = async ({ availableOnly = false } = {}) => {
  const eligibleUserIds = await User.distinct("_id", {
    role: "worker",
    isBlocked: { $ne: true },
    isActive: { $ne: false },
  });

  const profileFilter = {
    user: { $in: eligibleUserIds },
    isBlocked: false,
    isSetupComplete: true,
    verificationStatus: "verified",
  };
  if (availableOnly) profileFilter.isAvailable = true;

  return WorkerProfile.distinct("user", profileFilter);
};

export const getServiceById = async (id) => {
  const service = await Service.findById(id)
    .populate("category", "name slug icon")
    .populate("worker", "name avatar phone");

  if (!service || !service.worker) throw new ApiError(404, "Service not found");
  const [workerProfile, eligibleUser] = await Promise.all([
    WorkerProfile.findOne({
      user: service.worker._id,
      isBlocked: false,
      isSetupComplete: true,
      verificationStatus: "verified",
    }).select("isAvailable"),
    User.exists({
      _id: service.worker._id,
      role: "worker",
      isBlocked: { $ne: true },
      isActive: { $ne: false },
    }),
  ]);
  if (!workerProfile || !eligibleUser) throw new ApiError(404, "Service not found");
  return { ...service.toObject(), workerIsAvailable: workerProfile.isAvailable };
};

export const listServicesQuery = async ({
  category,
  minPrice,
  maxPrice,
  pricingType,
  q,
  page,
  limit,
  sort = "-createdAt",
  location,
  city,
  area,
  pincode,
}) => {
  const verifiedWorkerIds = await getVerifiedWorkerIds({ availableOnly: true });
  const filter = { isActive: true, worker: { $in: verifiedWorkerIds } };
  if (category) filter.category = category;
  if (pricingType) filter["pricing.type"] = pricingType;
  if (minPrice || maxPrice) {
    filter["pricing.amount"] = {};
    if (minPrice) filter["pricing.amount"].$gte = Number(minPrice);
    if (maxPrice) filter["pricing.amount"].$lte = Number(maxPrice);
  }
  if (q) {
    filter.$text = { $search: q };
  }

  const pagination = parsePagination({ page, limit }, { defaultLimit: 12, maxLimit: 50 });
  const locationQuery = parseLocationQuery({ location, city, area, pincode });
  const hasLocation = Boolean(locationQuery.location || locationQuery.city || locationQuery.area || locationQuery.pincode);

  let services;
  let total;
  if (hasLocation) {
    [services, total] = await Promise.all([
      Service.find(filter)
        .populate("category", "name slug")
        .populate("worker", "name avatar")
        .sort(sort),
      Service.countDocuments(filter),
    ]);
  } else {
    [services, total] = await Promise.all([
      Service.find(filter)
        .populate("category", "name slug")
        .populate("worker", "name avatar")
        .sort(sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      Service.countDocuments(filter),
    ]);
  }

  if (hasLocation) {
    const workerIds = [...new Set(services.map((service) => String(service.worker?._id)).filter(Boolean))];
    const profiles = await WorkerProfile.find({ user: { $in: workerIds } })
      .select("user serviceAreas pincodes");
    const profileByUser = new Map(profiles.map((profile) => [String(profile.user), profile]));
    const exactServices = [];
    const nearbyServices = [];
    for (const service of services) {
      const profile = profileByUser.get(String(service.worker?._id));
      const match = profile ? matchWorkerLocation(profile, locationQuery) : { matchType: "none" };
      if (match.matchType === "exact") exactServices.push(service);
      if (match.matchType === "nearby") nearbyServices.push(service);
    }
    exactServices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    nearbyServices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const combined = [...exactServices, ...nearbyServices];
    const pagedCombined = combined.slice(pagination.skip, pagination.skip + pagination.limit);
    const pagedExact = exactServices.slice(pagination.skip, pagination.skip + pagination.limit);
    const pagedNearby = nearbyServices.slice(pagination.skip, pagination.skip + pagination.limit);
    return {
      services: pagedCombined,
      exactServices: pagedExact,
      nearbyServices: pagedNearby,
      exactCount: exactServices.length,
      nearbyCount: nearbyServices.length,
      total: combined.length,
      page: pagination.page,
      pages: Math.ceil(combined.length / pagination.limit),
      locationMatch: "exact_or_nearby",
    };
  }

  return {
    services,
    exactServices: services,
    nearbyServices: [],
    exactCount: services.length,
    nearbyCount: 0,
    total,
    page: pagination.page,
    pages: Math.ceil(total / pagination.limit),
    locationMatch: "all",
  };
};
