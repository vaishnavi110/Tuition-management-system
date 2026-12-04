const jwt = require('jsonwebtoken');

const IS_PROD = process.env.NODE_ENV === 'production';
if (IS_PROD && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable must be configured in production.');
}

const JWT_SECRET = process.env.JWT_SECRET || 'development-super-secret-jwt-key-2026';

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// Middleware to restrict access by role (ADMIN, TEACHER, STUDENT)
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Access forbidden: Requires ${allowedRoles.join(' or ')} permission.` 
      });
    }
    next();
  };
};

/**
 * Checks whether the authenticated user owns a session (as assigned Teacher/Student) or is Admin.
 */
const isSessionOwnerOrAdmin = (reqUser, session) => {
  if (!reqUser || !session) return false;
  if (reqUser.role === 'ADMIN') return true;
  const teacherUserId = session.teacher?.userId || session.teacherId;
  const studentUserId = session.student?.userId || session.studentId;
  if (reqUser.role === 'TEACHER') return Boolean(teacherUserId && teacherUserId === reqUser.id);
  if (reqUser.role === 'STUDENT') return Boolean(studentUserId && studentUserId === reqUser.id);
  return false;
};

module.exports = {
  verifyToken,
  requireRole,
  isSessionOwnerOrAdmin,
  JWT_SECRET
};

