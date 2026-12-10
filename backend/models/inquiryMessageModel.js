const prisma = require('../config/prisma');

function participantWhere(userId, role, inquiryId) {
  const where = { inquiry_id: Number(inquiryId) };
  if (role === 'BUYER') return { ...where, buyer_id: Number(userId) };
  if (role === 'FARMER') return { ...where, products: { farmer_profiles: { user_id: Number(userId) } } };
  return null;
}

function mapMessage(message) {
  return {
    id: message.message_id,
    senderId: message.sender_id,
    senderName: message.users.full_name,
    senderRole: message.users.roles.role_name.toUpperCase(),
    message: message.message_body,
    sentAt: message.sent_at,
  };
}

async function listMessages(userId, role, inquiryId) {
  const where = participantWhere(userId, role, inquiryId);
  if (!where) return null;
  const inquiry = await prisma.inquiries.findFirst({
    where,
    select: {
      inquiry_id: true,
      buyer_id: true,
      message: true,
      created_at: true,
      users: { select: { full_name: true } },
    },
  });
  if (!inquiry) return null;

  const messages = await prisma.inquiry_messages.findMany({
    where: { inquiry_id: inquiry.inquiry_id },
    include: { users: { select: { full_name: true, roles: { select: { role_name: true } } } } },
    orderBy: [{ sent_at: 'asc' }, { message_id: 'asc' }],
  });
  const mapped = messages.map(mapMessage);
  if (inquiry.message && !messages.some((message) => (
    message.sender_id === inquiry.buyer_id && message.message_body === inquiry.message
  ))) {
    mapped.unshift({
      id: 0,
      senderId: inquiry.buyer_id,
      senderName: inquiry.users.full_name,
      senderRole: 'BUYER',
      message: inquiry.message,
      sentAt: inquiry.created_at,
    });
  }
  return mapped;
}

async function sendMessage(userId, role, inquiryId, message) {
  const where = participantWhere(userId, role, inquiryId);
  if (!where) return null;
  const result = await prisma.$transaction(async (tx) => {
    const inquiry = await tx.inquiries.findFirst({
      where,
      select: { inquiry_id: true, inquiry_status: true },
    });
    if (!inquiry) return { notFound: true };
    if (inquiry.inquiry_status === 'closed') {
      return { error: 'This inquiry is closed and no longer accepts messages' };
    }
    await tx.inquiry_messages.create({
      data: {
        inquiry_id: inquiry.inquiry_id,
        sender_id: Number(userId),
        message_body: message,
      },
    });
    return { inquiryId: inquiry.inquiry_id };
  }, { isolationLevel: 'Serializable' });

  if (result.notFound) return null;
  if (result.error) return result;
  return listMessages(userId, role, result.inquiryId);
}

module.exports = { listMessages, sendMessage };
