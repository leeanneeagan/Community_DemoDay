const express = require("express");
const router = express.Router();
const Message = require('../models/message');
const User = require('../models/User');
const { ensureAuth } = require('../middleware/auth');

// Inbox - see messages
router.get('/', ensureAuth, async (req, res) => {
  try {
    const message = await Message.find({ recipient: req.user.id })
      .populate('sender', 'username')
      .sort({ createdAt: -1 });
    res.render('message', { message, user: req.user });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading messages');
    res.redirect('/feed');
  }
});

// Reply page - show form to reply to a specific user
router.get('/reply/:userId', ensureAuth, async (req, res) => {
  try {
    const recipient = await User.findById(req.params.userId);
    if (!recipient) {
      req.flash('error_msg', 'User not found');
      return res.redirect('/message');
    }
    res.render('messageReply', { recipient, user: req.user });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading reply page');
    res.redirect('/message');
  }
});

// Send a message to a user
router.post('/send/:userId', ensureAuth, async (req, res) => {
  try {
    const recipient = await User.findById(req.params.userId);
    if (!recipient) {
      req.flash('error_msg', 'User not found');
      return res.redirect('back');
    }

    await Message.create({
      sender: req.user.id,
      recipient: recipient.id,
      content: req.body.message,
    });

    req.flash('success_msg', 'Message sent successfully!');
    res.redirect('back');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error sending message');
    res.redirect('back');
  }
});

module.exports = router;