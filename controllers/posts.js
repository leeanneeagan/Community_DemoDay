const cloudinary = require("../middleware/cloudinary");
const Post = require("../models/Post");

module.exports = {
  getProfile: async (req, res) => {
    try {
      const posts = await Post.find({ user: req.user.id });
      res.render("profile.ejs", { posts: posts, user: req.user });
    } catch (err) {
      console.log(err);
    }
  },
  
  getFeed: async (req, res) => {
    try {
      const category = req.query.category; // Get category from query params
      
      let filter = {};
      if (category && category !== 'All') {
        filter.category = category;
      }
      
      const posts = await Post.find(filter)
        .populate('user', 'userName')
        .sort({ createdAt: "desc" })
        .lean();
        
      res.render("feed.ejs", { 
        posts: posts, 
        user: req.user,
        currentCategory: category || 'All'
      });
    } catch (err) {
      console.log(err);
    }
  },
  
  getPost: async (req, res) => {
    try {
      const post = await Post.findById(req.params.id)
        .populate('user')
        .populate('likes', 'userName');
      
      // Check if post exists
      if (!post) {
        req.flash('error_msg', 'Post not found');
        return res.redirect('/feed');
      }
      
      res.render("post.ejs", { post: post, user: req.user });
    } catch (err) {
      console.log(err);
      req.flash('error_msg', 'Error loading post');
      res.redirect('/feed');
    }
  },
  
  createPost: async (req, res) => {
    try {
      // Upload image to cloudinary
      const result = await cloudinary.uploader.upload(req.file.path);

      await Post.create({
        title: req.body.title,
        image: result.secure_url,
        cloudinaryId: result.public_id,
        caption: req.body.caption,
        category: req.body.category, // Add category from form
        likes: [],
        likesCount: 0,
        user: req.user.id,
      });
      console.log("Post has been added!");
      res.redirect("/profile");
    } catch (err) {
      console.log(err);
    }
  },

  likePost: async (req, res) => {
    try {
      const post = await Post.findById(req.params.id);
      
      // Check if user already liked
      if (post.likes.includes(req.user.id)) {
        // Remove like (unlike)
        await Post.findOneAndUpdate(
          { _id: req.params.id },
          {
            $pull: { likes: req.user.id },
            $inc: { likesCount: -1 }
          }
        );
        console.log("Interest removed");
      } else {
        // Add like
        await Post.findOneAndUpdate(
          { _id: req.params.id },
          {
            $push: { likes: req.user.id },
            $inc: { likesCount: 1 }
          }
        );
        console.log("Interest added");
      }
      
      res.redirect(`/post/${req.params.id}`);
    } catch (err) {
      console.log(err);
    }
  },

  deletePost: async (req, res) => {
    try {
      // Find post by id
      let post = await Post.findById({ _id: req.params.id });
      // Delete image from cloudinary
      await cloudinary.uploader.destroy(post.cloudinaryId);
      // Delete post from db
      await Post.deleteOne({ _id: req.params.id });
      console.log("Deleted Post");
      res.redirect("/profile");
    } catch (err) {
      res.redirect("/profile");
    }
  },
};