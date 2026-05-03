const { prisma } = require("../config/prisma");

async function createFeedback(input, authUser) {
  if (!input?.name?.trim()) {
    const e = new Error("Vui lòng nhập họ tên.");
    e.statusCode = 400;
    throw e;
  }
  if (!input?.email?.trim()) {
    const e = new Error("Vui lòng nhập email.");
    e.statusCode = 400;
    throw e;
  }
  if (!input?.message?.trim()) {
    const e = new Error("Vui lòng nhập nội dung phản hồi.");
    e.statusCode = 400;
    throw e;
  }
  let userId = null;
  let name = input.name.trim();
  let email = input.email.trim();
  if (authUser?.userId) {
    const user = await prisma.users.findUnique({ where: { UserId: authUser.userId } });
    if (user) {
      userId = user.UserId;
      name = user.FullName;
      email = user.Email;
    }
  }
  await prisma.feedbacks.create({
    data: {
      UserId: userId,
      Name: name,
      Email: email,
      Phone: input.phone?.trim() || null,
      Message: input.message.trim(),
      CreatedAt: new Date(),
    },
  });
  return { message: "Gửi phản hồi thành công." };
}

module.exports = { createFeedback };

