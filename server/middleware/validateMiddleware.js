// ========================================
// LUXURYSTAY - REQUEST VALIDATION MIDDLEWARE
// ========================================

import { validationResult, param } from "express-validator";

/**
 * Checks express-validator results and returns 400 with clear errors if invalid.
 */
export const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: errors.array()[0].msg,
            errors: errors.array().map((err) => ({
                field: err.path,
                message: err.msg,
            })),
        });
    }
    next();
};

/**
 * Validates that a route parameter (default "id") is a valid MongoDB ObjectId.
 */
export const validateObjectId = (paramName = "id") => [
    param(paramName)
        .isMongoId()
        .withMessage(`Invalid ${paramName} format.`),
    validateRequest,
];
