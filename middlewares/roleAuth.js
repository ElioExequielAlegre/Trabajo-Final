module.exports = function roleAuth(required){
  return (req,res,next) => {
    const role = req.user?.role || req.userFromJwt?.role;
    if (!role) return res.status(401).json({ message: 'No autenticado' });
    if (role !== required) return res.status(403).json({ message: 'No autorizado' });
    next();
  };
};
