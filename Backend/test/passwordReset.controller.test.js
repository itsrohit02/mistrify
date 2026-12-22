import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import User from "../src/models/user.model.js";
import {
  completePasswordReset,
  verifyPasswordResetCode,
} from "../src/controllers/auth.controller.js";

const createResponse = () => {
  let resolveResponse;
  const response = {
    statusCode: null,
    body: null,
    completed: new Promise((resolve) => {
      resolveResponse = resolve;
    }),
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      resolveResponse(this);
      return this;
    },
  };
  return response;
};

test("password reset requires code verification before one-time password completion", async () => {
  const originalFindOne = User.findOne;
  const otp = "123456";
  const user = {
    resetPasswordToken: crypto.createHash("sha256").update(otp).digest("hex"),
    resetPasswordExpires: new Date(Date.now() + 60_000),
    resetPasswordVerificationToken: undefined,
    resetPasswordVerificationExpires: undefined,
    refreshToken: "existing-refresh-token",
    async save() {},
  };

  try {
    User.findOne = (filter) => ({
      select: async () => {
        assert.equal(filter.email, "person@example.com");
        assert.equal(filter.resetPasswordToken, user.resetPasswordToken);
        return user;
      },
    });

    const verifyResponse = createResponse();
    verifyPasswordResetCode(
      { body: { email: "Person@Example.com", otp } },
      verifyResponse,
      (error) => {
        throw error;
      }
    );

    await verifyResponse.completed;
    assert.equal(verifyResponse.statusCode, 200);
    const verificationToken = verifyResponse.body.data.verificationToken;
    assert.match(verificationToken, /^[a-f0-9]{64}$/);
    assert.equal(user.resetPasswordToken, undefined);
    assert.equal(user.resetPasswordVerificationToken, crypto.createHash("sha256").update(verificationToken).digest("hex"));
    assert.ok(user.resetPasswordVerificationExpires > new Date());

    User.findOne = (filter) => ({
      select: async () => {
        assert.equal(
          filter.resetPasswordVerificationToken,
          crypto.createHash("sha256").update(verificationToken).digest("hex")
        );
        return user;
      },
    });

    const completeResponse = createResponse();
    completePasswordReset(
      {
        body: {
          verificationToken,
          newPassword: "new-password",
          confirmPassword: "new-password",
        },
      },
      completeResponse,
      (error) => {
        throw error;
      }
    );

    await completeResponse.completed;
    assert.equal(completeResponse.statusCode, 200);
    assert.equal(user.password, "new-password");
    assert.equal(user.refreshToken, undefined);
    assert.equal(user.resetPasswordVerificationToken, undefined);
    assert.equal(user.resetPasswordVerificationExpires, undefined);
  } finally {
    User.findOne = originalFindOne;
  }
});

test("password reset rejects malformed verification codes", async () => {
  const originalFindOne = User.findOne;
  User.findOne = () => {
    throw new Error("User lookup should not run for malformed codes");
  };

  try {
    await new Promise((resolve, reject) => {
      verifyPasswordResetCode(
        { body: { email: "person@example.com", otp: "123" } },
        createResponse(),
        (error) => {
          try {
            assert.equal(error.statusCode, 400);
            assert.equal(error.message, "Reset code must be 6 digits");
            resolve();
          } catch (assertionError) {
            reject(assertionError);
          }
        }
      );
    });
  } finally {
    User.findOne = originalFindOne;
  }
});
