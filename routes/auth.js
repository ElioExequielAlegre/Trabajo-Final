const express = require('express');
const passport = require('passport');
const router = express.Router();
const authCtrl = require('../controllers/authController');

router.post('/api/v1/auth/register', authCtrl.register);

router.post('/api/v1/auth/login', (req,res,next) => {
  passport.authenticate('local', (err,user,info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ message: info?.message || 'No autorizado' });
    req.login(user, { session: true }, (err) => {
      if (err) return next(err);
      authCtrl.loginCallback(req,res);
    });
  })(req,res,next);
});

// OAuth GitHub
router.get('/auth/github', passport.authenticate('github', { scope: [ 'user:email' ] }));
router.get('/auth/github/callback', passport.authenticate('github', { failureRedirect: '/' }), authCtrl.loginCallback);

router.post('/api/v1/auth/logout', authCtrl.logout);

module.exports = router;
