const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the JWT from Authorization header and attaches user to req.user
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    // Provide detailed error for debugging
    const msg = err.name === 'TokenExpiredError' ? 'Token expired' : err.message || 'Token is not valid';
    return res.status(401).json({ message: msg });
  }
};

/**
 * Only allows master_admin through. Must be used after protect middleware.
 */
const requireMasterAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'master_admin') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied. Master Admin only.' });
};

module.exports = { protect, requireMasterAdmin };
