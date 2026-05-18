const passport = require('passport');
const Local = require('../strategies/localStrategy');
const Github = require('../strategies/githubStrategy');
const User = require('../models/User');

module.exports = function(){
  // strategies
  Local(passport);
  Github(passport);

  passport.serializeUser((user, done) => done(null, user._id));
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id).select('-password');
      done(null, user);
    } catch (err) { done(err); }
  });
};
