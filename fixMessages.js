// Run this to update existing messages with recipientModel field
// Usage: node fixMessages.js

const mongoose = require('mongoose');
require('dotenv').config({ path: './config/.env' });

mongoose.connect(process.env.DB_STRING);

const Message = require('./models/message');
const User = require('./models/User');
const Organization = require('./models/Organization');

async function fixMessages() {
  try {
    console.log('Starting message fix...\n');
    
    // Get all messages
    const messages = await Message.find({});
    
    console.log(`Found ${messages.length} messages to check\n`);
    
    let fixedCount = 0;
    let deletedCount = 0;
    
    for (let msg of messages) {
      // Skip if already has recipientModel
      if (msg.recipientModel) {
        console.log(`Message ${msg._id}: Already has recipientModel (${msg.recipientModel})`);
        continue;
      }
      
      // Check if recipient is a User
      const user = await User.findById(msg.recipient);
      if (user) {
        msg.recipientModel = 'User';
        await msg.save();
        console.log(`✅ Message ${msg._id}: Set to User recipient`);
        fixedCount++;
        continue;
      }
      
      // Check if recipient is an Organization
      const org = await Organization.findById(msg.recipient);
      if (org) {
        msg.recipientModel = 'Organization';
        await msg.save();
        console.log(`✅ Message ${msg._id}: Set to Organization recipient`);
        fixedCount++;
        continue;
      }
      
      // Recipient doesn't exist - delete the message
      console.log(`⚠️  Message ${msg._id}: Recipient not found, deleting...`);
      await Message.deleteOne({ _id: msg._id });
      deletedCount++;
    }
    
    console.log(`\n✅ Fix complete!`);
    console.log(`   Fixed: ${fixedCount} messages`);
    console.log(`   Deleted: ${deletedCount} messages with missing recipients`);
    
    process.exit(0);
    
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

fixMessages();