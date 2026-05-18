const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (req,res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Faltan datos' });
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ message: 'Email ya registrado' });
  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password: hash });
  res.status(201).json({ id: user._id, email: user.email });
};

exports.loginCallback = (req,res) => {
  // user attached by passport
  const user = req.user;
  const secret = process.env.JWT_SECRET || 'secret_dev';
  const token = jwt.sign(
    { userId: user._id, role: user.role, tokenVersion: user.tokenVersion },
    secret,
    { expiresIn: '1h' }
  );
  res.cookie('authToken', token, { httpOnly: true, sameSite: 'Lax', secure: process.env.NODE_ENV === 'production', maxAge: 60*60*1000 });
  res.json({ token });
};

exports.logout = async (req,res) => {
  const user = req.user || req.userFromJwt;
  if (user && user._id) {
    await User.findByIdAndUpdate(user._id, { $inc: { tokenVersion: 1 } });
  }
  req.logout?.();
  req.session?.destroy(err => {
    res.clearCookie('connect.sid');
    res.clearCookie('authToken');
    return res.json({ message: 'Sesión finalizada' });
  });
};

exports.getProfile = (req,res) => {
  const user = req.user || req.userFromJwt;
  if (!user) return res.status(401).json({ message: 'No autenticado' });
  res.json({ id: user._id, email: user.email, role: user.role });
};
