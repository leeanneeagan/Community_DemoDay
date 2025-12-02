const mongoose = require("mongoose");
require("dotenv").config({ path: "./config/.env" });
const Post = require("./models/Post");

const checkPosts = async () => {
  try {
    await mongoose.connect(process.env.DB_STRING);
    console.log("MongoDB Connected");

    const allPosts = await Post.find({});
    console.log(`\nTotal posts in database: ${allPosts.length}\n`);
    
    allPosts.forEach((post, index) => {
      console.log(`Post ${index + 1}:`);
      console.log(`  ID: ${post._id}`);
      console.log(`  Title: ${post.title}`);
      console.log(`  Category: ${post.category || 'MISSING'}`);
      console.log(`  User: ${post.user}`);
      console.log('---');
    });
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

checkPosts();