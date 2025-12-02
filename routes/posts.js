const express = require("express");
const router = express.Router();
const upload = require("../middleware/multer");
const postsController = require("../controllers/posts");
const { ensureAuth } = require("../middleware/auth");
const Post = require("../models/Post"); // <--- needed

// IMPORTANT: Specific routes MUST come before dynamic routes like /:id

// Feed page - MUST be before /:id
router.get("/feed", ensureAuth, postsController.getFeed);

// Profile page - MUST be before /:id
router.get("/profile", ensureAuth, postsController.getProfile);

// Message page - MUST be before /:id
router.get("/message", ensureAuth, (req, res) => {
  res.render("message", {
    user: req.user,
    currentPage: "messages"
  });
});

// Create post
router.post("/createPost", upload.single("file"), postsController.createPost);

// Like post
router.put("/likePost/:id", ensureAuth, postsController.likePost);

// Delete post
router.delete("/deletePost/:id", ensureAuth, postsController.deletePost);

// Single post page - MUST be LAST because /:id matches everything
router.get("/:id", ensureAuth, postsController.getPost);

module.exports = router;