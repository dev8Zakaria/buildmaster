export const isAdmin = (req, res, next) => {
  if (req.user?.role === 'Admin') return next();
  return res.status(403).json({ msg: 'Cette action nécessite les privilèges Admin' });
};

export const isCustomer = (req, res, next) => {
  if (req.user?.role === 'Customer') return next();
  return res.status(403).json({ msg: 'Cette action nécessite les privilèges Customer' });
};
