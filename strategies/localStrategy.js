const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const User = require('../models/User');

module.exports = function(passport){
  passport.use(new LocalStrategy({ usernameField: 'email' },
    async (email, password, done) => {
      try {
        const user = await User.findOne({ email });
        if (!user) return done(null, false, { message: 'Credenciales inválidas' });
        if (!user.password) return done(null, false, { message: 'Use OAuth' });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return done(null, false, { message: 'Credenciales inválidas' });
        return done(null, user);
      } catch (err) { return done(err); }
    }
  ));
};
