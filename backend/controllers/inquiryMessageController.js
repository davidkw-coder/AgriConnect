const inquiryMessages = require('../models/inquiryMessageModel');

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function parseInquiryId(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    return null;
  }
  return Number(value);
}

const list = asyncHandler(async (req, res) => {
  const inquiryId = parseInquiryId(req.params.inquiryId);
  if (!inquiryId) return res.status(400).json({ success: false, message: 'A valid inquiry ID is required' });
  const messages = await inquiryMessages.listMessages(req.user.id, req.user.role, inquiryId);
  if (!messages) return res.status(404).json({ success: false, message: 'Inquiry not found' });
  return res.json({ success: true, data: { messages } });
});

const send = asyncHandler(async (req, res) => {
  const inquiryId = parseInquiryId(req.params.inquiryId);
  if (!inquiryId) return res.status(400).json({ success: false, message: 'A valid inquiry ID is required' });
  if (typeof req.body?.message !== 'string' || !req.body.message.trim() || req.body.message.length > 5000) {
    return res.status(400).json({ success: false, message: 'message is required and must be at most 5000 characters' });
  }
  const messages = await inquiryMessages.sendMessage(req.user.id, req.user.role, inquiryId, req.body.message.trim());
  if (!messages) return res.status(404).json({ success: false, message: 'Inquiry not found' });
  if (messages.error) return res.status(409).json({ success: false, message: messages.error });
  return res.status(201).json({ success: true, message: 'Message sent', data: { messages } });
});

module.exports = { list, send };
