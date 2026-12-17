const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const supportRepository = require('../repositories/supportRepository');
const userRepository = require('../repositories/userRepository');
const { errorResponse } = require('../utils/responseFormatter');

const router = express.Router();

router.get('/support', authMiddleware, async (req, res) => {
  try {
    const tickets = await supportRepository.getTicketsByUser(req.user.id);
    return res.json({ status: true, success: true, data: tickets });
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to load support tickets', 500);
  }
});

router.post('/support', authMiddleware, async (req, res) => {
  try {
    const { name, mobile, email, subject, message } = req.body;
    if (!name || !String(name).trim() || !mobile || !email || !String(email).trim() || !message || !String(message).trim()) {
      return errorResponse(res, 'Name, mobile, email and message are required', 400);
    }
    const digits = String(mobile).replace(/\D/g, '');
    if (digits.length !== 10) {
      return errorResponse(res, 'Mobile number must be exactly 10 digits', 400);
    }
    const cleanEmail = String(email).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return errorResponse(res, 'Please enter a valid email address', 400);
    }
    const user = await userRepository.findById(req.user.id);
    const ticket = await supportRepository.createTicket({
      userId: req.user.id,
      shopName: user ? user.name : null,
      name: String(name).trim(),
      mobile: digits,
      email: String(email).trim(),
      subject: subject ? String(subject).trim() : null,
      message: String(message).trim(),
    });
    return res.status(201).json({
      status: true,
      success: true,
      message: 'Support ticket submitted successfully',
      data: ticket,
    });
  } catch (err) {
    return errorResponse(res, err.message || 'Failed to submit support ticket', 500);
  }
});

module.exports = router;
