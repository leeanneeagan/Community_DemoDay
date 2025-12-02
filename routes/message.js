const express = require("express");
const router = express.Router();
const Message = require('../models/message');
const User = require('../models/User');
const { ensureAuth } = require('../middleware/auth');



// Inbox - all messages sent TO logged in user
router.get('/', ensureAuth, async (req, res) => {
  try {
    const message = await Message.find({ recipient: req.user.id })
      .populate('sender', 'userName')
      .sort({ createdAt: -1 });

    res.render('message', { message, user: req.user });

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading messages');
    res.redirect('/feed');
  }
});


// ⭐ THREAD PAGE — full conversation between two users
router.get('/thread/:userId', ensureAuth, async (req, res) => {
  try {
    // Validate userId format
    if (!req.params.userId.match(/^[0-9a-fA-F]{24}$/)) {
      req.flash('error_msg', 'Invalid user ID');
      return res.redirect('/message');
    }

    const otherUser = await User.findById(req.params.userId);
    if (!otherUser) {
      req.flash('error_msg', 'User not found');
      return res.redirect('/message');
    }

    // Prevent messaging yourself
    if (otherUser.id === req.user.id) {
      req.flash('error_msg', 'You cannot message yourself');
      return res.redirect('/message');
    }

    // Find all messages in both directions
    const thread = await Message.find({
      $or: [
        { sender: req.user.id, recipient: otherUser.id },
        { sender: otherUser.id, recipient: req.user.id }
      ]
    })
    .populate('sender', 'userName')
    .sort({ createdAt: 1 }); // chat order

    res.render('messageThread', {
      thread,
      otherUser,
      user: req.user
    });

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading message thread');
    res.redirect('/message');
  }
});


// Reply page (optional)
router.get('/reply/:userId', ensureAuth, async (req, res) => {
  try {
    // Validate userId format
    if (!req.params.userId.match(/^[0-9a-fA-F]{24}$/)) {
      req.flash('error_msg', 'Invalid user ID');
      return res.redirect('/message');
    }

    const recipient = await User.findById(req.params.userId);
    if (!recipient) {
      req.flash('error_msg', 'User not found');
      return res.redirect('/message');
    }

    // Prevent messaging yourself
    if (recipient.id === req.user.id) {
      req.flash('error_msg', 'You cannot message yourself');
      return res.redirect('/message');
    }

    res.render('messageReply', { recipient, user: req.user });

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading reply page');
    res.redirect('/message');
  }
});


// ⭐ SEND MESSAGE — redirects back to thread page
router.post('/send/:userId', ensureAuth, async (req, res) => {
  try {
    // Validate userId format
    if (!req.params.userId.match(/^[0-9a-fA-F]{24}$/)) {
      req.flash('error_msg', 'Invalid user ID');
      return res.redirect('/message');
    }

    // Validate message content
    if (!req.body.message || req.body.message.trim().length === 0) {
      req.flash('error_msg', 'Message cannot be empty');
      return res.redirect('/message/thread/' + req.params.userId);
    }

    // Add character limit
    if (req.body.message.trim().length > 1000) {
      req.flash('error_msg', 'Message is too long (max 1000 characters)');
      return res.redirect('/message/thread/' + req.params.userId);
    }

    const recipient = await User.findById(req.params.userId);
    if (!recipient) {
      req.flash('error_msg', 'User not found');
      return res.redirect('/message');
    }

    // Prevent messaging yourself
    if (recipient.id === req.user.id) {
      req.flash('error_msg', 'You cannot message yourself');
      return res.redirect('/message');
    }

    await Message.create({
      sender: req.user.id,
      recipient: recipient.id,
      content: req.body.message.trim()
    });

    req.flash('success_msg', 'Message sent!');
    res.redirect('/message/thread/' + req.params.userId);

  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error sending message');
    res.redirect('/message');
  }
});

router.get('/feed', ensureAuth, async (req, res) => {
  const posts = await Post.find({}); // example
  res.render('feed', {
    user: req.user,
    posts,
    currentPage: 'feed' // tell EJS this is the current page
  });
});

router.get('/profile', ensureAuth, (req, res) => {
  res.render('profile', {
    user: req.user,
    currentPage: 'profile'
  });
});

router.get('/message', ensureAuth, (req, res) => {
  res.render('message', {
    user: req.user,
    currentPage: 'messages'
  });
});


module.exports = router;