const Message = require("../models/message");
const User = require("../models/User");
const Organization = require("../models/Organization");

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
      .sort({ createdAt: "desc" })
      .lean();

      // Manually populate recipient based on recipientModel
      for (let msg of messages) {
        if (msg.recipientModel === 'Organization') {
          const org = await Organization.findById(msg.recipient).select('organizationName').lean();
          if (org) {
            msg.recipient = { 
              _id: org._id, 
              userName: org.organizationName 
            };
          } else {
            msg.recipient = null;
          }
        } else {
          const user = await User.findById(msg.recipient).select('userName').lean();
          msg.recipient = user;
        }
      }

      // Filter out messages with null recipients (deleted users/orgs)
      const validMessages = messages.filter(msg => msg.recipient);

      res.render("message.ejs", { 
        message: validMessages,
        user: req.user 
      });
    } catch (err) {
      console.log(err);
      res.redirect("/feed");
    }
  },

  // Get message thread with a specific user or organization
  getThread: async (req, res) => {
    try {
      // Try to find as user first
      let otherUser = await User.findById(req.params.userId);
      let isOrganization = false;
      
      // If not found, try as organization
      if (!otherUser) {
        otherUser = await Organization.findById(req.params.userId);
        if (otherUser) {
          isOrganization = true;
          // Normalize the data structure
          otherUser = {
            _id: otherUser._id,
            userName: otherUser.organizationName
          };
        }
      }
      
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
      .sort({ createdAt: "asc" })
      .lean();

      // Manually populate recipient
      for (let msg of messages) {
        if (msg.recipientModel === 'Organization') {
          const org = await Organization.findById(msg.recipient).select('organizationName').lean();
          if (org) {
            msg.recipient = { 
              _id: org._id, 
              userName: org.organizationName 
            };
          }
        } else {
          const user = await User.findById(msg.recipient).select('userName').lean();
          msg.recipient = user;
        }
      }
      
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
      const recipientId = req.params.recipientId;
      
      console.log('=== SEND MESSAGE DEBUG ===');
      console.log('Sender ID:', req.user.id);
      console.log('Sender accountType:', req.user.accountType);
      console.log('Recipient ID:', recipientId);
      console.log('Message content:', req.body.message || req.body.content);

      // Determine if recipient is a user or organization
      let recipientModel = 'User';
      let recipient = await User.findById(recipientId);
      
      if (!recipient) {
        recipient = await Organization.findById(recipientId);
        if (recipient) {
          recipientModel = 'Organization';
        }
      }

      if (!recipient) {
        console.log('❌ Recipient not found!');
        req.flash('error_msg', 'Recipient not found');
        return res.redirect("/feed");
      }

      console.log('Recipient model:', recipientModel);
      console.log('Recipient name:', recipient.userName || recipient.organizationName);

      // Create message (handle both 'message' and 'content' field names)
      const messageContent = req.body.message || req.body.content;
      
      if (!messageContent) {
        req.flash('error_msg', 'Message content is required');
        return res.redirect("back");
      }

      await Message.create({
        sender: req.user.id,
        recipient: recipientId,
        recipientModel: recipientModel,
        content: messageContent,
      });

      console.log('✅ Message sent successfully!');
      console.log('========================');
      
      req.flash('success_msg', 'Message sent successfully!');
      res.redirect(`/message/thread/${recipientId}`);
    } catch (err) {
      console.log(err);
      req.flash('error_msg', 'Failed to send message');
      res.redirect("back");
    }
  },

  // Delete a message
  deleteMessage: async (req, res) => {
    try {
      const message = await Message.findById(req.params.id);

      if (!message) {
        req.flash('error_msg', 'Message not found');
        return res.redirect("/message");
      }

      // Only sender can delete
      if (message.sender.toString() !== req.user.id) {
        req.flash('error_msg', 'You can only delete your own messages');
        return res.redirect("/message");
      }

      await Message.deleteOne({ _id: req.params.id });
      console.log("Deleted Message");
      req.flash('success_msg', 'Message deleted');
      res.redirect("/message");
    } catch (err) {
      console.log(err);
      res.redirect("/message");
    }
  },
};