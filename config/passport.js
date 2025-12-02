const LocalStrategy = require("passport-local").Strategy;
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Organization = require("../models/Organization");

module.exports = (passport) => {
  passport.use(
    new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
      try {
        // First try to find a regular user
        let account = await User.findOne({ email: email.toLowerCase() });
        let accountType = "user";
        
        // If not found, try to find an organization
        if (!account) {
          account = await Organization.findOne({ email: email.toLowerCase() });
          accountType = "organization";
        }
        
        if (!account) {
          return done(null, false, { msg: `Email ${email} not found.` });
        }
        
        if (!account.password) {
          return done(null, false, {
            msg: "Your account was registered using a sign-in provider. To enable password login, sign in using a provider, and then set a password under your user profile.",
          });
        }

        // Handle password comparison differently based on account type
        if (accountType === "user") {
          // User model has comparePassword method
          account.comparePassword(password, (err, isMatch) => {
            if (err) {
              return done(err);
            }
            if (isMatch) {
              account.accountType = accountType;
              return done(null, account);
            }
            return done(null, false, { msg: "Invalid email or password." });
          });
        } else {
          // Organization uses bcrypt directly
          const isMatch = await bcrypt.compare(password, account.password);
          if (isMatch) {
            account.accountType = accountType;
            return done(null, account);
          }
          return done(null, false, { msg: "Invalid email or password." });
        }
      } catch (error) {
        return done(error);
      }
    })
  );

  passport.serializeUser((user, done) => {
    done(null, { id: user.id, type: user.accountType || "user" });
  });

  passport.deserializeUser(async (obj, done) => {
    try {
      let user;
      if (obj.type === "organization") {
        user = await Organization.findById(obj.id);
        if (user) {
          // CRITICAL: Add orgId property so createPost can reference it
          user.orgId = user._id;
          user.accountType = "organization";
        }
      } else {
        user = await User.findById(obj.id);
        if (user) {
          user.accountType = "user";
        }
      }
      return done(null, user);
    } catch (error) {
      return done(error);
    }
  });
};