
const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`
  });
};

const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message);

  // Prefer the status attached to the error itself (e.g. express.json()
  // sets err.status = 400 for malformed JSON), then one already set on
  // the response, and fall back to 500 for unexpected errors.
  const errStatus = err.status || err.statusCode;
  const statusCode =
    Number.isInteger(errStatus) && errStatus >= 400 && errStatus < 600
      ? errStatus
      : res.statusCode >= 400
        ? res.statusCode
        : 500;

  // Never send internal error text to the client. Known body-parser
  // errors get a fixed message; err.message is only logged above.
  const clientMessages = {
    "entity.parse.failed": "Malformed JSON in request body",
    "entity.too.large": "Request body is too large"
  };

  const message =
    statusCode >= 500
      ? "Internal server error"
      : clientMessages[err.type] || "Bad request";

  res.status(statusCode).json({
    success: false,
    message
  });
};

module.exports = { notFound, errorHandler };
