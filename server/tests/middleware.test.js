import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";

const createMockRes = () => {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
    return res;
};

describe("RBAC & Auth Middleware Unit Tests", () => {
    it("authorizeRoles denies unauthenticated requests with 401", () => {
        const middleware = authorizeRoles("admin");
        const req = {};
        const res = createMockRes();
        let nextCalled = false;

        middleware(req, res, () => {
            nextCalled = true;
        });

        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 401);
        assert.equal(res.body.success, false);
    });

    it("authorizeRoles denies unauthorized roles with 403", () => {
        const middleware = authorizeRoles("admin", "manager");
        const req = { user: { id: "123", role: "guest" } };
        const res = createMockRes();
        let nextCalled = false;

        middleware(req, res, () => {
            nextCalled = true;
        });

        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 403);
        assert.equal(res.body.success, false);
    });

    it("authorizeRoles allows permitted role and calls next", () => {
        const middleware = authorizeRoles("admin", "manager");
        const req = { user: { id: "123", role: "manager" } };
        const res = createMockRes();
        let nextCalled = false;

        middleware(req, res, () => {
            nextCalled = true;
        });

        assert.equal(nextCalled, true);
    });

    it("adminMiddleware restricts non-admin users", () => {
        const req = { user: { id: "123", role: "receptionist" } };
        const res = createMockRes();
        let nextCalled = false;

        adminMiddleware(req, res, () => {
            nextCalled = true;
        });

        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 403);
    });

    it("authMiddleware rejects missing token and accepts valid token when DB disconnected", async () => {
        process.env.JWT_SECRET = process.env.JWT_SECRET || "unit_test_secret";

        const reqMissing = { headers: {} };
        const resMissing = createMockRes();
        await authMiddleware(reqMissing, resMissing, () => {});
        assert.equal(resMissing.statusCode, 401);

        const token = jwt.sign({ id: "u1", role: "guest" }, process.env.JWT_SECRET);
        const reqValid = { headers: { authorization: `Bearer ${token}` } };
        const resValid = createMockRes();
        let nextCalled = false;

        await authMiddleware(reqValid, resValid, () => {
            nextCalled = true;
        });

        assert.equal(nextCalled, true);
        assert.equal(reqValid.user.id, "u1");
        assert.equal(reqValid.user.role, "guest");
    });
});
