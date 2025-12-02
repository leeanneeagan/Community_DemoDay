const express = require("express");
const router = express.Router();
const upload = require("../middleware/multer");
const postsController = require("../controllers/posts");
const { ensureAuth } = require("../middleware/auth");

// Feed page
router.get("/feed", ensureAuth, postsController.getFeed);

// Single post page
router.get("/:id", ensureAuth, postsController.getPost);

// Create post
router.post("/createPost", upload.single("file"), postsController.createPost);

// Like post
router.put("/likePost/:id", ensureAuth, postsController.likePost);

// Delete post
router.delete("/deletePost/:id", ensureAuth, postsController.deletePost);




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