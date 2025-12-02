const mongoose = require("mongoose");
require("dotenv").config({ path: "./config/.env" });
const Post = require("./models/Post");

const fixPosts = async () => {
  try {
    await mongoose.connect(process.env.DB_STRING);
    console.log("MongoDB Connected");

    // Add default category to posts without one
    const result = await Post.updateMany(
      { category: { $exists: false } },
      { $set: { category: 'Items Available' } }
    );

    console.log(`Updated ${result.modifiedCount} posts with default category`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

fixPosts();