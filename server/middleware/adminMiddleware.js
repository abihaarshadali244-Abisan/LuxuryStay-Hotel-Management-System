// ========================================
// LUXURYSTAY - ROLE AUTHORIZATION MIDDLEWARE
// ========================================

/**
 * Middleware factory restricting access to specific user roles.
 * @param  {...string} roles Allowed roles (e.g. "admin", "manager", "receptionist", "staff")
 */
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Please login first.",
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role: ${roles.join(", ")}.`,
            });
        }

        next();
    };
};

// Backwards-compatible Admin-only middleware
const adminMiddleware = authorizeRoles("admin");

export default adminMiddleware;
