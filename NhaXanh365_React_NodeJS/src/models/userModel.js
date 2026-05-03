const { prisma } = require("../config/prisma");

async function findByEmail(email) {
  return prisma.user.findUnique({ where: { Email: email } });
}

async function findByPhone(phone) {
  return prisma.user.findFirst({ where: { Phone: phone } });
}

async function findById(userId) {
  return prisma.user.findUnique({ where: { UserId: userId } });
}

async function createUser(data) {
  return prisma.user.create({
    data,
    select: {
      UserId: true,
      FullName: true,
      Email: true,
      Role: true,
      CreatedAt: true,
      RequiresPasswordChange: true,
    },
  });
}

module.exports = { findByEmail, findByPhone, findById, createUser };

