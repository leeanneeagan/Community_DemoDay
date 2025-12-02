const passport = require("passport");
const validator = require("validator");
const Organization = require("../models/Organization");
const bcrypt = require("bcrypt");

module.exports = {
  // Get organization signup page
  getOrgSignup: (req, res) => {
    if (req.user) {
      return res.redirect("/profile");
    }
    res.render("orgSignup.ejs", { error: "" });
  },

  // Post organization signup
  postOrgSignup: async (req, res, next) => {
    const validationErrors = [];
    
    if (!validator.isEmail(req.body.email))
      validationErrors.push({ msg: "Please enter a valid email address." });
    if (!validator.isLength(req.body.password, { min: 8 }))
      validationErrors.push({ msg: "Password must be at least 8 characters long" });
    if (req.body.password !== req.body.confirmPassword)
      validationErrors.push({ msg: "Passwords do not match" });

    if (validationErrors.length) {
      return res.render("orgSignup.ejs", { error: validationErrors[0].msg });
    }
    
    req.body.email = validator.normalizeEmail(req.body.email, {
      gmail_remove_dots: false,
    });

    try {
      // Check if organization email already exists
      const existingOrg = await Organization.findOne({ email: req.body.email });
      
      if (existingOrg) {
        return res.render("orgSignup.ejs", { 
          error: "An organization with that email address already exists." 
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(req.body.password, 10);

      // Create new organization
      const organization = new Organization({
        organizationName: req.body.organizationName,
        email: req.body.email,
        password: hashedPassword,
        contactPerson: req.body.contactPerson,
        phone: req.body.phone,
        website: req.body.website,
        address: req.body.address,
        description: req.body.description,
        taxIdNumber: req.body.taxIdNumber,
        isVerified: false, // Requires admin verification
      });

      await organization.save();

      // Show success message
      req.flash('success_msg', 
        'Your organization application has been submitted! You will receive an email once your account is verified (typically 1-2 business days).'
      );
      res.redirect("/login");
      
    } catch (err) {
      console.error(err);
      return next(err);
    }
  },

  // Get organization profile
  getOrgProfile: async (req, res) => {
    try {
      const Post = require("../models/Post");
      const posts = await Post.find({ user: req.user.id });
      
      res.render("orgProfile.ejs", { 
        organization: req.user,
        posts: posts 
      });
    } catch (err) {
      console.log(err);
      res.redirect("/feed");
    }
  },
};
