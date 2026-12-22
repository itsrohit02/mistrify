import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/user.model.js";
import WorkerProfile from "../src/models/workerProfile.model.js";
import { getVerifiedWorkerIds } from "../src/services/service.service.js";

test("available worker discovery excludes unavailable profiles without changing verified lookups", async () => {
  const originalUserDistinct = User.distinct;
  const originalProfileDistinct = WorkerProfile.distinct;
  const profileFilters = [];

  User.distinct = async () => ["worker-1"];
  WorkerProfile.distinct = async (_field, filter) => {
    profileFilters.push(filter);
    return ["worker-1"];
  };

  try {
    await getVerifiedWorkerIds({ availableOnly: true });
    await getVerifiedWorkerIds();

    assert.equal(profileFilters[0].isAvailable, true);
    assert.equal(Object.hasOwn(profileFilters[1], "isAvailable"), false);
  } finally {
    User.distinct = originalUserDistinct;
    WorkerProfile.distinct = originalProfileDistinct;
  }
});
