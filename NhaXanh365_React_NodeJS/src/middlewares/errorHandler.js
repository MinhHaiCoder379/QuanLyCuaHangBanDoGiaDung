function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (statusCode === 500) {
    if (process.env.NODE_ENV === "development") {
      console.error("[error-handler]", err);
    }
    if (err.code === "P1001" || message.includes("database")) {
      statusCode = 503;
      message = "Database service unavailable - please ensure SQL Server is running";
    } else {
      message = "Internal Server Error";
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    data: null,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
}

module.exports = { errorHandler };

