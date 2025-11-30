/**
 * ============================================
 * STANDARDIZED API RESPONSE HANDLER
 * ============================================
 * 
 * Centralized response handling for consistent API responses
 * All endpoints will use these utilities for standardized status codes
 * and response formats
 */

/**
 * Send success response
 * @param {Object} res - Express response object
 * @param {*} data - Response data
 * @param {String} message - Optional success message
 * @param {Number} statusCode - HTTP status code (default: 200)
 */
export const sendSuccess = (res, data, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send error response
 * @param {Object} res - Express response object
 * @param {String} message - Error message
 * @param {Number} statusCode - HTTP status code (default: 500)
 * @param {*} error - Optional error details
 */
export const sendError = (res, message, statusCode = 500, error = null) => {
  const response = {
    success: false,
    message,
  };

  // Only include error details in development
  if (process.env.NODE_ENV === "development" && error) {
    response.error = error.message || error;
  }

  return res.status(statusCode).json(response);
};

/**
 * HTTP Status Code References
 * 200 - OK: Request successful
 * 201 - Created: Resource successfully created
 * 400 - Bad Request: Invalid request (validation error)
 * 401 - Unauthorized: Authentication required or failed
 * 403 - Forbidden: Authenticated but lacks permission
 * 404 - Not Found: Resource not found
 * 409 - Conflict: Resource already exists or conflicts with existing data
 * 500 - Internal Server Error: Server-side error
 */

export const HTTP_CODES = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};
