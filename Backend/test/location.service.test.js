import test from "node:test";
import assert from "node:assert/strict";
import {
  matchWorkerLocation,
  normalizePincodes,
  normalizeServiceAreas,
} from "../src/services/location.service.js";

test("matches same pincode as exact priority 1", () => {
  const result = matchWorkerLocation(
    { serviceAreas: ["Jaipur"], pincodes: ["302020"] },
    { city: "Jaipur", pincode: "302020" }
  );
  assert.equal(result.matchType, "exact");
  assert.equal(result.priority, 1);
  assert.equal(result.matchedBy, "pincode");
});

test("matches same locality before city", () => {
  const result = matchWorkerLocation(
    { serviceAreas: ["Mansarovar"] },
    { location: "Mansarovar", city: "Jaipur" }
  );
  assert.equal(result.matchType, "exact");
  assert.equal(result.priority, 2);
});

test("worker with one of multiple service areas is eligible", () => {
  const result = matchWorkerLocation(
    { serviceAreas: ["Jaipur", "Mansarovar", "Malviya Nagar"] },
    { city: "Jaipur", area: "Malviya Nagar" }
  );
  assert.equal(result.matchType, "exact");
});

test("configured nearby area is identified separately", () => {
  const result = matchWorkerLocation(
    { serviceAreas: ["Bagru"] },
    { location: "Jaipur", city: "Jaipur" }
  );
  assert.equal(result.matchType, "nearby");
  assert.equal(result.priority, 4);
});

test("unrelated location is not returned or booked", () => {
  const result = matchWorkerLocation(
    { serviceAreas: ["Delhi"] },
    { city: "Jaipur", pincode: "302020" }
  );
  assert.equal(result.matchType, "none");
});

test("location names and pincodes are normalized", () => {
  assert.deepEqual(normalizeServiceAreas([" Mansarovar ", "mansarovar", "Vaishali Nagar"]), ["Mansarovar", "Vaishali Nagar"]);
  assert.deepEqual(normalizePincodes(["302020", "302020", "302021"]), ["302020", "302021"]);
});
