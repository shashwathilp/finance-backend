/**
 * Send a successful response.
 * @param {object} res         - Express response object
 * @param {any}    data        - The payload to return
 * @param {string} message     - Human-readable success message
 * @param {number} statusCode  - HTTP status code (default 200)
 */
const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send an error response.
 * @param {object} res         - Express response object
 * @param {string} message     - Human-readable error message
 * @param {number} statusCode  - HTTP status code (default 500)
 */
const errorResponse = (res, message = 'Something went wrong. Please try again.', statusCode = 500) => {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
  });
};

module.exports = { successResponse, errorResponse };
