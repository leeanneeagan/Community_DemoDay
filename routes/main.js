const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth");
const homeController = require("../controllers/home");
const postsController = require("../controllers/posts");
const messageController = require("../controllers/message");
const organizationController = require("../controllers/organization"); // ADD THIS LINE
const { ensureAuth, ensureGuest } = require("../middleware/auth");

//Main Routes
router.get("/", homeController.getIndex);
router.get("/profile", ensureAuth, postsController.getProfile);
router.get("/feed", ensureAuth, postsController.getFeed);
router.get("/guidelines", homeController.getGuidelines);
router.get("/login", authController.getLogin);
router.post("/login", authController.postLogin);
router.get("/logout", authController.logout);
router.get("/signup", authController.getSignup);
router.post("/signup", authController.postSignup);

// Organization Routes - ADD THESE LINES
router.get("/signupOrg", organizationController.getOrgSignup);
router.post("/signupOrg", organizationController.postOrgSignup);
router.get("/org/profile", ensureAuth, organizationController.getOrgProfile);

// Message routes
router.get('/message', ensureAuth, messageController.getMessages);
router.get('/message/thread/:userId', ensureAuth, messageController.getThread);
router.post('/message/send/:recipientId', ensureAuth, messageController.sendMessage);
router.delete('/message/delete/:id', ensureAuth, messageController.deleteMessage);

module.exports = router;