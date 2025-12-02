const Message = require("../models/message");
const User = require("../models/User");

module.exports = {
  // Get all messages for the logged-in user
  getMessages: async (req, res) => {
    try {
      const messages = await Message.find({
        $or: [
          { sender: req.user.id },
          { recipient: req.user.id }
        ]
      })
      .populate('sender', 'userName')
      .populate('recipient', 'userName')
      .sort({ createdAt: "desc" });

      res.render("message.ejs", { 
        message: messages,
        user: req.user 
      });
    } catch (err) {
      console.log(err);
      res.redirect("/feed");
    }
  },

  // Get message thread with a specific user
  getThread: async (req, res) => {
    try {
      const otherUser = await User.findById(req.params.userId);
      
      if (!otherUser) {
        req.flash('error_msg', 'User not found');
        return res.redirect('/message');
      }
      
      const messages = await Message.find({
        $or: [
          { sender: req.user.id, recipient: req.params.userId },
          { sender: req.params.userId, recipient: req.user.id }
        ]
      })
      .populate('sender', 'userName')
      .populate('recipient', 'userName')
      .sort({ createdAt: "asc" });
      
      res.render("messageThread.ejs", { 
        thread: messages,
        otherUser: otherUser,
        user: req.user 
      });
    } catch (err) {
      console.log(err);
      req.flash('error_msg', 'Error loading conversation');
      res.redirect('/message');
    }
  },

  // Send a message
  sendMessage: async (req, res) => {
    try {
      await Message.create({
        sender: req.user.id,
        recipient: req.params.recipientId,
        content: req.body.message,
      });
      
      req.flash('success_msg', 'Message sent successfully!');
      res.redirect(`/message/thread/${req.params.recipientId}`);
    } catch (err) {
      console.log(err);
      req.flash('error_msg', 'Failed to send message');
      res.redirect("back");
    }
  },

  // Delete a message
  deleteMessage: async (req, res) => {
    try {
      await Message.deleteOne({ _id: req.params.id });
      console.log("Deleted Message");
      res.redirect("/message");
    } catch (err) {
      res.redirect("/message");
    }
  },
};