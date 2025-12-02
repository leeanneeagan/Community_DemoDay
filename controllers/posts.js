const Post = require("../models/Post");
const cloudinary = require("../middleware/cloudinary");
const mongoose = require("mongoose");

module.exports = {
  getFeed: async (req, res) => {
    try {
      const category = req.query.category;
      let filter = {};

      if (category && category !== 'All') {
        filter.category = category;
      }

      // Fetch posts WITHOUT populating likes first
      const posts = await Post.find(filter)
        .populate('user', 'userName')
        .populate('organization', 'organizationName')
        .sort({ createdAt: -1 })
        .lean();

      // Manually handle likes to avoid ObjectId cast errors
      for (let post of posts) {
        if (post.likes && Array.isArray(post.likes)) {
          post.likes = post.likes.filter(like => 
            mongoose.Types.ObjectId.isValid(like) && String(like).length === 24
          );
          post.likesCount = post.likes.length;
        } else {
          post.likes = [];
          post.likesCount = 0;
        }
      }

      res.render("feed.ejs", {
        posts: posts,
        user: req.user,
        currentCategory: category || 'All'
      });

    } catch (err) {
      console.error("Error in getFeed:", err);
      req.flash('error_msg', 'Unable to load feed');
      res.redirect("/profile");
    }
  },

  getProfile: async (req, res) => {
    try {
      const posts = await Post.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .lean();

      res.render("profile.ejs", {
        posts: posts,
        user: req.user
      });
    } catch (err) {
      console.error("Error in getProfile:", err);
      req.flash('error_msg', 'Unable to load profile');
      res.redirect("/feed");
    }
  },

  getPost: async (req, res) => {
    try {
      const post = await Post.findById(req.params.id)
        .populate('user', 'userName')
        .populate('organization', 'organizationName')
        .populate('likes', 'userName');

      if (!post) {
        req.flash('error_msg', 'Post not found');
        return res.redirect("/feed");
      }

      // Clean invalid likes
      if (post.likes && Array.isArray(post.likes)) {
        post.likes = post.likes.filter(like => 
          like && mongoose.Types.ObjectId.isValid(like._id)
        );
      } else {
        post.likes = [];
      }

      // Add likes count
      post.likesCount = post.likes.length;

      console.log('=== POST DEBUG ===');
      console.log('Post ID:', post._id);
      console.log('Has user?', !!post.user);
      console.log('Has org?', !!post.organization);
      console.log('User ID:', post.user?._id);
      console.log('Org ID:', post.organization?._id);
      console.log('Current user ID:', req.user.id);
      console.log('Current user orgId:', req.user.orgId);
      console.log('Current user accountType:', req.user.accountType);
      console.log('==================');

      res.render("post.ejs", {
        post: post,
        user: req.user
      });
    } catch (err) {
      console.error("Error in getPost:", err);
      req.flash('error_msg', 'Unable to load post');
      res.redirect("/feed");
    }
  },

  createPost: async (req, res) => {
    try {
      console.log('=== CREATE POST DEBUG ===');
      console.log('User ID:', req.user.id);
      console.log('User accountType:', req.user.accountType);
      console.log('User orgId:', req.user.orgId);
      console.log('========================');

      // Upload image to cloudinary
      const result = await cloudinary.uploader.upload(req.file.path);

      // Build post data
      const postData = {
        title: req.body.title,
        image: result.secure_url,
        cloudinaryId: result.public_id,
        caption: req.body.caption,
        category: req.body.category,
        likes: [],
      };

      // Assign to user or organization based on account type
      if (req.user.accountType === 'organization') {
        postData.organization = req.user.orgId || req.user.id;
        console.log('Creating post for organization:', postData.organization);
      } else {
        postData.user = req.user.id;
        console.log('Creating post for user:', postData.user);
      }

      await Post.create(postData);

      console.log("Post has been added!");
      req.flash('success_msg', 'Post created successfully');
      
      // Redirect based on account type
      if (req.user.accountType === 'organization') {
        res.redirect("/org/profile");
      } else {
        res.redirect("/profile");
      }
      
    } catch (err) {
      console.error("Error in createPost:", err);
      req.flash('error_msg', 'Unable to create post');
      res.redirect("/profile");
    }
  },

  likePost: async (req, res) => {
    try {
      const post = await Post.findById(req.params.id);
      
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Ensure likes is an array
      if (!Array.isArray(post.likes)) {
        post.likes = [];
      }

      // Clean invalid ObjectIds first
      post.likes = post.likes.filter(like => 
        mongoose.Types.ObjectId.isValid(like) && String(like).length === 24
      );

      // Check if user already liked
      const userIdString = req.user.id.toString();
      const alreadyLiked = post.likes.some(like => like.toString() === userIdString);

      if (alreadyLiked) {
        // Unlike
        post.likes = post.likes.filter(like => like.toString() !== userIdString);
      } else {
        // Like
        post.likes.push(req.user.id);
      }

      await post.save();

      console.log("Likes updated");
      res.redirect(`/post/${req.params.id}`);
    } catch (err) {
      console.error("Error in likePost:", err);
      res.redirect("/feed");
    }
  },

  deletePost: async (req, res) => {
    try {
      let post = await Post.findById(req.params.id);

      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Check ownership - can be either user or organization
      const isUserOwner = post.user && post.user.toString() === req.user.id;
      const isOrgOwner = post.organization && req.user.orgId && 
                         post.organization.toString() === req.user.orgId.toString();

      if (!isUserOwner && !isOrgOwner) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await cloudinary.uploader.destroy(post.cloudinaryId);
      await Post.deleteOne({ _id: req.params.id });

      console.log("Deleted Post");
      req.flash('success_msg', 'Post deleted successfully');
      
      if (req.user.accountType === 'organization') {
        res.redirect("/org/profile");
      } else {
        res.redirect("/profile");
      }
    } catch (err) {
      console.error("Error in deletePost:", err);
      res.redirect("/profile");
    }
  },
};