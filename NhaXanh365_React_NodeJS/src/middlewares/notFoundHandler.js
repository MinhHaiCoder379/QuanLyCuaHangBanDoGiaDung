function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: "Not Found", data: null });
}

module.exports = { notFoundHandler };

