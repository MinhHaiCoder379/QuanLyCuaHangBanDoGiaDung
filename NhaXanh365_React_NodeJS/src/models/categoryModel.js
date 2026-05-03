const { prisma } = require("../config/prisma");

async function findAll() {
  return prisma.categories.findMany({ orderBy: { Name: "asc" } });
}

module.exports = { findAll };

