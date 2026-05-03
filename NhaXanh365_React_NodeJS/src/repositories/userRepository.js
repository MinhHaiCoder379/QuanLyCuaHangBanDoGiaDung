const { prisma } = require("../config/prisma");

async function findByEmail(email) {
  try {
    return await prisma.users.findUnique({ where: { Email: email } });
  } catch (error) {
    console.error("[userRepository.findByEmail] PRISMA ERROR:", error);
    throw error;
  }
}

async function findByPhone(phone) {
  try {
    return await prisma.users.findFirst({ where: { Phone: phone } });
  } catch (error) {
    console.error("[userRepository.findByPhone] PRISMA ERROR:", error);
    throw error;
  }
}

async function findById(userId) {
  try {
    return await prisma.users.findUnique({ where: { UserId: userId } });
  } catch (error) {
    console.error("[userRepository.findById] PRISMA ERROR:", error);
    throw error;
  }
}

async function createUser(data) {
  try {
    console.log("[userRepository.createUser] Creating user with email:", data.Email);
    return await prisma.users.create({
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
  } catch (error) {
    console.error("[userRepository.createUser] PRISMA ERROR:", error);
    console.error("[userRepository.createUser] Error code:", error.code);
    console.error("[userRepository.createUser] Error meta:", error.meta);
    throw error;
  }
}

async function updateUser(userId, data) {
  try {
    return await prisma.users.update({ where: { UserId: userId }, data });
  } catch (error) {
    console.error("[userRepository.updateUser] PRISMA ERROR:", error);
    throw error;
  }
}

module.exports = { findByEmail, findByPhone, findById, createUser, updateUser };
