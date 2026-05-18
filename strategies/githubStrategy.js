const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');

module.exports = function(passport){
  if (process.env.GITHUB_ID && process.env.GITHUB_SECRET && process.env.GITHUB_CALLBACK) {
    passport.use(new GitHubStrategy({
      clientID: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK
    }, async (accessToken, refreshToken, profile, done) => {
    try {
      let user = await User.findOne({ 'github.id': profile.id });
      if (!user) {
        user = await User.create({
          email: profile.emails?.[0]?.value || `${profile.username}@github`,
          provider: 'github',
          github: { id: profile.id }
        });
      }
      return done(null, user);
    } catch (err) { return done(err); }
    }));
  }
};
