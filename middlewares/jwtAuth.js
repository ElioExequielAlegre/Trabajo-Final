const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function jwtAuth(req,res,next){
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : req.cookies?.authToken;
  if (!token) return res.status(401).json({ message: 'No autenticado' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.userId).select('-password tokenVersion');
    if (!user) return res.status(401).json({ message: 'Usuario no existe' });
    if (payload.tokenVersion !== user.tokenVersion) return res.status(401).json({ message: 'Token revocado' });
    req.userFromJwt = { userId: payload.userId, role: payload.role, tokenVersion: payload.tokenVersion };
    req.user = user;
    next();
  } catch (err) { return res.status(401).json({ message: 'Token inválido o expirado' }); }
};
