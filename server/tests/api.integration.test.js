import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "integration_test_secret_key";

import app from "../app.js";
import User from "../models/User.js";

let server;
let baseUrl;

const api = async (path, { method = "GET", token, body } = {}) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await res.json()
        : await res.arrayBuffer();

    return { status: res.status, headers: res.headers, data };
};

describe("LuxuryStay End-to-End Backend Integration Tests", () => {
    let adminToken;
    let guestToken;
    let guest2Token;
    let staffToken;
    let guestId;
    let roomId;
    let serviceId;
    let bookingId;
    let invoiceId;
    let housekeepingTaskId;
    let maintenanceId;
    let reviewId;

    before(async () => {
        const baseMongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/LuxuryStayDB";
        const testMongoUri = baseMongoUri.replace(/\/[^/?]+(\?|$)/, "/LuxuryStayDB_Test$1");

        await mongoose.connect(testMongoUri);
        await mongoose.connection.db.dropDatabase();

        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}`;
                resolve();
            });
        });

        // Create Admin user directly for test setup
        await User.create({
            fullName: "Admin User",
            email: "admin@test.com",
            password: "Password123!",
            role: "admin",
            status: "active",
        });

        const adminLogin = await api("/api/auth/login", {
            method: "POST",
            body: { email: "admin@test.com", password: "Password123!" },
        });
        adminToken = adminLogin.data.token;
    });

    after(async () => {
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.db.dropDatabase();
            await mongoose.disconnect();
        }
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
    });

    it("Health check reports online and database Connected", async () => {
        const res = await api("/api/health");
        assert.equal(res.status, 200);
        assert.equal(res.data.status, "Online");
        assert.equal(res.data.database, "Connected");
    });

    it("Auth flow: register, login, /me, logout & token invalidation", async () => {
        const reg = await api("/api/auth/register", {
            method: "POST",
            body: {
                fullName: "Ayesha Khan",
                email: "ayesha@test.com",
                password: "Password123!",
                phone: "03001234567",
                gdprConsent: true,
            },
        });
        assert.equal(reg.status, 201);
        guestId = reg.data.data.user._id;

        const login = await api("/api/auth/login", {
            method: "POST",
            body: { email: "ayesha@test.com", password: "Password123!" },
        });
        assert.equal(login.status, 200);
        guestToken = login.data.token;

        const me = await api("/api/auth/me", { token: guestToken });
        assert.equal(me.status, 200);
        assert.equal(me.data.data.user.email, "ayesha@test.com");

        // Logout invalidates token
        const logout = await api("/api/auth/logout", {
            method: "POST",
            token: guestToken,
        });
        assert.equal(logout.status, 200);

        const afterLogout = await api("/api/auth/me", { token: guestToken });
        assert.equal(afterLogout.status, 401);

        // Re-login for remaining tests
        const login2 = await api("/api/auth/login", {
            method: "POST",
            body: { email: "ayesha@test.com", password: "Password123!" },
        });
        guestToken = login2.data.token;

        // Second guest for ownership/authorization checks
        await api("/api/auth/register", {
            method: "POST",
            body: {
                fullName: "Second Guest",
                email: "guest2@test.com",
                password: "Password123!",
            },
        });
        const g2Login = await api("/api/auth/login", {
            method: "POST",
            body: { email: "guest2@test.com", password: "Password123!" },
        });
        guest2Token = g2Login.data.token;
    });

    it("User Management & GDPR privacy endpoints work cleanly", async () => {
        const consent = await api("/api/users/consent", {
            method: "PATCH",
            token: guestToken,
            body: {
                gdprConsent: true,
                dataProcessingPurposes: { marketing: false, analytics: true },
            },
        });
        assert.equal(consent.status, 200);
        assert.equal(consent.data.privacy.dataProcessingPurposes.analytics, true);

        const exported = await api("/api/users/export-data", { token: guestToken });
        assert.equal(exported.status, 200);
        assert.equal(exported.data.data.profile.email, "ayesha@test.com");

        const usersList = await api("/api/users", { token: adminToken });
        assert.equal(usersList.status, 200);
        assert.ok(usersList.data.totalUsers >= 3);

        // Guest cannot access user directory
        const forbidden = await api("/api/users", { token: guestToken });
        assert.equal(forbidden.status, 403);
    });

    it("Staff creation maps department to role and creates login", async () => {
        const res = await api("/api/staff", {
            method: "POST",
            token: adminToken,
            body: {
                fullName: "Bilal Receptionist",
                email: "bilal@luxurystay.com",
                password: "Password123!",
                phone: "03111111111",
                position: "Front Desk Officer",
                department: "Reception",
                salary: 50000,
            },
        });
        assert.equal(res.status, 201);

        const staffLogin = await api("/api/auth/login", {
            method: "POST",
            body: { email: "bilal@luxurystay.com", password: "Password123!" },
        });
        assert.equal(staffLogin.status, 200);
        assert.equal(staffLogin.data.data.user.role, "receptionist");
        staffToken = staffLogin.data.token;
    });

    it("Settings, Room inventory, availability, and real-time status", async () => {
        const settingsUpdate = await api("/api/settings", {
            method: "PUT",
            token: adminToken,
            body: { taxRate: 10 },
        });
        assert.equal(settingsUpdate.status, 200);
        assert.equal(settingsUpdate.data.settings.taxRate, 10);

        const roomRes = await api("/api/rooms", {
            method: "POST",
            token: adminToken,
            body: {
                roomNumber: "101",
                roomType: "Deluxe",
                pricePerNight: 15000,
                capacity: 3,
                floor: 1,
                amenities: ["WiFi", "AC"],
            },
        });
        assert.equal(roomRes.status, 201);
        roomId = roomRes.data.room._id;

        const avail = await api(
            "/api/rooms/availability?checkInDate=2027-01-10&checkOutDate=2027-01-12"
        );
        assert.equal(avail.status, 200);
        assert.equal(avail.data.totalAvailable, 1);

        // Staff can update room status
        const statusUpdate = await api(`/api/rooms/${roomId}/status`, {
            method: "PATCH",
            token: staffToken,
            body: { status: "Available" },
        });
        assert.equal(statusUpdate.status, 200);
    });

    it("Full Booking -> Check-In -> Service Request -> Invoice/PDF -> Payment -> Check-Out -> Housekeeping lifecycle", async () => {
        // 1. Receptionist books room on behalf of guest
        const bookRes = await api("/api/bookings", {
            method: "POST",
            token: staffToken,
            body: {
                room: roomId,
                guestId,
                checkInDate: "2027-01-10",
                checkOutDate: "2027-01-12",
                adults: 2,
                confirmImmediately: true,
            },
        });
        assert.equal(bookRes.status, 201);
        bookingId = bookRes.data.booking._id;
        assert.equal(bookRes.data.booking.totalPrice, 30000);

        // Date availability now shows 0 rooms
        const availDuring = await api(
            "/api/rooms/availability?checkInDate=2027-01-10&checkOutDate=2027-01-12"
        );
        assert.equal(availDuring.data.totalAvailable, 0);

        // 2. Receptionist checks guest in and issues RoomKey
        const checkIn = await api(`/api/bookings/${bookingId}/checkin`, {
            method: "PATCH",
            token: staffToken,
            body: { issueKey: true, keyType: "Key Card" },
        });
        assert.equal(checkIn.status, 200);
        assert.equal(checkIn.data.roomStatus, "Occupied");
        assert.ok(checkIn.data.roomKey);

        // 3. Admin adds service & Guest requests it
        const svcRes = await api("/api/services", {
            method: "POST",
            token: adminToken,
            body: {
                serviceName: "Airport Transfer",
                category: "Airport Transfer",
                description: "Luxury sedan pickup",
                price: 5000,
            },
        });
        assert.equal(svcRes.status, 201);
        serviceId = svcRes.data.service._id;

        const reqRes = await api("/api/service-requests", {
            method: "POST",
            token: guestToken,
            body: {
                bookingId,
                serviceId,
                quantity: 1,
                specialInstructions: "Terminal 1",
            },
        });
        assert.equal(reqRes.status, 201);
        assert.equal(reqRes.data.serviceRequest.service.serviceName, "Airport Transfer");

        // Staff completes service request
        const svcComplete = await api(
            `/api/service-requests/${reqRes.data.serviceRequest._id}/status`,
            {
                method: "PUT",
                token: staffToken,
                body: { status: "Completed" },
            }
        );
        assert.equal(svcComplete.status, 200);

        // 4. Create Invoice -> auto-aggregates 5000 service charge & 10% settings taxRate!
        // Room (30000) + Service (5000) = 35000; 10% tax = 3500; Total = 38500
        const invRes = await api("/api/invoices", {
            method: "POST",
            token: staffToken,
            body: { bookingId },
        });
        assert.equal(invRes.status, 201);
        invoiceId = invRes.data.invoice._id;
        assert.equal(invRes.data.invoice.serviceCharges, 5000);
        assert.equal(invRes.data.invoice.taxRate, 10);
        assert.equal(invRes.data.invoice.totalAmount, 38500);

        // Print PDF invoice
        const pdfRes = await api(`/api/invoices/${invoiceId}/print`, {
            token: guestToken,
        });
        assert.equal(pdfRes.status, 200);
        assert.ok(pdfRes.headers.get("content-type").includes("application/pdf"));

        // 5. Partial payment via /api/payments syncs Invoice, then remaining payment marks Paid
        const pay1 = await api("/api/payments", {
            method: "POST",
            token: guestToken,
            body: {
                booking: bookingId,
                amount: 20000,
                paymentMethod: "Credit Card",
            },
        });
        assert.equal(pay1.status, 201);

        const invMid = await api(`/api/invoices/${invoiceId}`, { token: guestToken });
        assert.equal(invMid.data.invoice.paymentStatus, "Partially Paid");
        assert.equal(invMid.data.invoice.balanceDue, 18500);

        const pay2 = await api("/api/payments", {
            method: "POST",
            token: staffToken,
            body: {
                booking: bookingId,
                amount: 18500,
                paymentMethod: "Cash",
            },
        });
        assert.equal(pay2.status, 201);

        const invPaid = await api(`/api/invoices/${invoiceId}`, { token: guestToken });
        assert.equal(invPaid.data.invoice.paymentStatus, "Paid");
        assert.equal(invPaid.data.invoice.balanceDue, 0);

        // 6. Check-Out -> room becomes Cleaning, RoomKey returned, Housekeeping task created!
        const checkOut = await api(`/api/bookings/${bookingId}/checkout`, {
            method: "PATCH",
            token: staffToken,
        });
        assert.equal(checkOut.status, 200);
        assert.equal(checkOut.data.roomStatus, "Cleaning");
        assert.ok(checkOut.data.cleaningTask);
        housekeepingTaskId = checkOut.data.cleaningTask._id;

        // 7. Complete Housekeeping task -> room returns to Available!
        const hkDone = await api(`/api/housekeeping/${housekeepingTaskId}/complete`, {
            method: "PATCH",
            token: staffToken,
        });
        assert.equal(hkDone.status, 200);

        const roomAfter = await api(`/api/rooms/${roomId}`);
        assert.equal(roomAfter.data.room.status, "Available");
    });

    it("Maintenance, Reviews RBAC, Analytics, Reports & Notifications work end-to-end", async () => {
        // Guest creates maintenance request
        const maintRes = await api("/api/maintenance", {
            method: "POST",
            token: guestToken,
            body: {
                room: roomId,
                title: "AC Noise",
                description: "Air conditioner rattling",
                category: "Air Conditioning",
                priority: "High",
            },
        });
        assert.equal(maintRes.status, 201);
        maintenanceId = maintRes.data.maintenance._id;

        // Guest creates review; guest2 CANNOT delete it (403)
        const revRes = await api("/api/reviews", {
            method: "POST",
            token: guestToken,
            body: {
                room: roomId,
                rating: 5,
                comment: "Amazing luxury suite!",
                category: "Room",
            },
        });
        assert.equal(revRes.status, 201);
        reviewId = revRes.data.review._id;

        const revForbidden = await api(`/api/reviews/${reviewId}`, {
            method: "DELETE",
            token: guest2Token,
        });
        assert.equal(revForbidden.status, 403);

        // Guest CANNOT access housekeeping or dashboard stats
        const hkForbidden = await api("/api/housekeeping", { token: guestToken });
        assert.equal(hkForbidden.status, 403);

        const dashForbidden = await api("/api/dashboard/stats", { token: guestToken });
        assert.equal(dashForbidden.status, 403);

        // Admin can access dashboard, reports, forecast, pricing analytics
        const dash = await api("/api/dashboard/stats", { token: adminToken });
        assert.equal(dash.status, 200);
        assert.equal(dash.data.stats.totalRooms, 1);
        assert.equal(dash.data.stats.totalRevenue, 38500);

        const pricing = await api("/api/pricing-analytics", { token: adminToken });
        assert.equal(pricing.status, 200);
        assert.ok(Array.isArray(pricing.data.analytics.pricingRecommendations));

        const forecast = await api("/api/demand-forecast", { token: adminToken });
        assert.equal(forecast.status, 200);

        const revReport = await api("/api/reports/revenue", { token: adminToken });
        assert.equal(revReport.status, 200);
        assert.equal(revReport.data.report.summary.totalRevenue, 38500);

        // Notifications were auto-generated for staff/admin
        const notifs = await api("/api/notifications", { token: staffToken });
        assert.equal(notifs.status, 200);
        assert.ok(notifs.data.totalNotifications > 0);
    });

    it("Automated check-in key issuance, automated checkout billing, room reassignment & cancellation", async () => {
        // Create two more rooms for reassignment & auto-billing tests
        const r2 = await api("/api/rooms", {
            method: "POST",
            token: adminToken,
            body: {
                roomNumber: "102",
                roomType: "Suite",
                pricePerNight: 25000,
                capacity: 4,
                floor: 1,
            },
        });
        assert.equal(r2.status, 201);
        const room2Id = r2.data.room._id;

        const r3 = await api("/api/rooms", {
            method: "POST",
            token: adminToken,
            body: {
                roomNumber: "103",
                roomType: "Suite",
                pricePerNight: 25000,
                capacity: 4,
                floor: 1,
            },
        });
        assert.equal(r3.status, 201);
        const room3Id = r3.data.room._id;

        // Guest creates a booking (Pending)
        const bRes = await api("/api/bookings", {
            method: "POST",
            token: guestToken,
            body: {
                room: room2Id,
                checkInDate: "2027-02-01",
                checkOutDate: "2027-02-03",
                adults: 2,
            },
        });
        assert.equal(bRes.status, 201);
        assert.ok(bRes.data.confirmationCode);
        const bId = bRes.data.booking._id;

        // Confirm booking -> Room 102 becomes Reserved
        const confirmRes = await api(`/api/bookings/${bId}/confirm`, {
            method: "PATCH",
            token: staffToken,
        });
        assert.equal(confirmRes.status, 200);

        // Reassign room 102 -> 103
        const reassignRes = await api(`/api/bookings/${bId}/assign-room`, {
            method: "PATCH",
            token: staffToken,
            body: { roomId: room3Id },
        });
        assert.equal(reassignRes.status, 200);
        assert.equal(reassignRes.data.booking.room, room3Id);

        // Check in with empty body -> automatically issues RoomKey!
        const checkInAuto = await api(`/api/bookings/${bId}/checkin`, {
            method: "PATCH",
            token: staffToken,
            body: {},
        });
        assert.equal(checkInAuto.status, 200);
        assert.ok(checkInAuto.data.roomKey);
        assert.equal(checkInAuto.data.roomKey.status, "Issued");

        // Check out without creating invoice first -> automatically generates invoice!
        const checkOutAuto = await api(`/api/bookings/${bId}/checkout`, {
            method: "PATCH",
            token: staffToken,
        });
        assert.equal(checkOutAuto.status, 200);
        assert.ok(checkOutAuto.data.invoice);
        assert.equal(checkOutAuto.data.invoice.roomCharges, 50000);
        assert.equal(checkOutAuto.data.invoice.taxRate, 10);
        assert.equal(checkOutAuto.data.invoice.totalAmount, 55000);

        // Guest creates and cancels another booking
        const bCancelRes = await api("/api/bookings", {
            method: "POST",
            token: guest2Token,
            body: {
                room: room2Id,
                checkInDate: "2027-03-01",
                checkOutDate: "2027-03-02",
                adults: 1,
            },
        });
        assert.equal(bCancelRes.status, 201);

        const cancelled = await api(`/api/bookings/${bCancelRes.data.booking._id}/cancel`, {
            method: "PATCH",
            token: guest2Token,
        });
        assert.equal(cancelled.status, 200);
        assert.equal(cancelled.data.booking.bookingStatus, "Cancelled");
    });

    it("Maintenance assignment/resolution, regex-safe search, staff deactivation, backup & GDPR deletion", async () => {
        // Assign maintenance to staff user & resolve it -> restores room if under Maintenance
        const staffLogin = await api("/api/auth/login", {
            method: "POST",
            body: { email: "bilal@luxurystay.com", password: "Password123!" },
        });
        const bilalId = staffLogin.data.data.user._id;

        const assignMaint = await api(`/api/maintenance/${maintenanceId}/assign`, {
            method: "PUT",
            token: adminToken,
            body: { assignedTo: bilalId },
        });
        assert.equal(assignMaint.status, 200);
        assert.equal(assignMaint.data.maintenance.status, "Assigned");

        const resolveMaint = await api(`/api/maintenance/${maintenanceId}/status`, {
            method: "PUT",
            token: staffLogin.data.token,
            body: { status: "Resolved", resolutionNotes: "Replaced fan bearing" },
        });
        assert.equal(resolveMaint.status, 200);
        assert.equal(resolveMaint.data.maintenance.status, "Resolved");

        // Regex special chars in user search should not crash (returns 200)
        const safeSearch = await api("/api/users?search=a%5Bb(", { token: adminToken });
        assert.equal(safeSearch.status, 200);

        // Staff deactivation invalidates existing token immediately
        const staffList = await api("/api/staff", { token: adminToken });
        const bilalStaffId = staffList.data.staff[0]._id;
        const deactivateRes = await api(`/api/staff/${bilalStaffId}/status`, {
            method: "PATCH",
            token: adminToken,
            body: { status: "Inactive" },
        });
        assert.equal(deactivateRes.status, 200);

        const afterDeactivate = await api("/api/auth/me", {
            token: staffLogin.data.token,
        });
        assert.equal(afterDeactivate.status, 403);

        // Database backup trigger & list
        const backupCreate = await api("/api/settings/backup", {
            method: "POST",
            token: adminToken,
        });
        assert.equal(backupCreate.status, 201);
        assert.ok(backupCreate.data.backup.fileName.endsWith(".json"));

        const backupList = await api("/api/settings/backups", { token: adminToken });
        assert.equal(backupList.status, 200);
        assert.ok(backupList.data.totalBackups >= 1);

        // GDPR account deletion/anonymization for guest2
        const delAccount = await api("/api/users/account", {
            method: "DELETE",
            token: guest2Token,
        });
        assert.equal(delAccount.status, 200);

        const afterDelete = await api("/api/auth/me", { token: guest2Token });
        assert.equal(afterDelete.status, 403);
    });
});
