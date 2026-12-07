const errorHandler = (error, req, res, next) => {
  const statusCode =
    Number.isInteger(error.statusCode) && error.statusCode >= 400
      ? error.statusCode
      : Number.isInteger(error.status) && error.status >= 400
        ? error.status
        : 500;

  let message = "Internal Server Error";

  if (statusCode === 413) {
    message = "Request payload is too large";
  } else if (statusCode === 400 && error.type === "entity.parse.failed") {
    message = "Invalid request";
  } else if (statusCode !== 500) {
    message = error.message || "Request failed";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
