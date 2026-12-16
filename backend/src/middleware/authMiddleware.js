const { verifyToken } = require('../utils/tokenGenerator');
const { errorResponse } = require('../utils/responseFormatter');
const userRepository = require('../repositories/userRepository');
const { isPlanExpired } = require('../utils/planUtils');

async function authMiddleware(req, res, next) {
  let token = null;

  // Check Authorization header
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.headers['token']) {
    token = req.headers['token'];
  }

  if (!token) {
    return errorResponse(res, 'Authentication token missing', 401);
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return errorResponse(res, 'Token expired or invalid', 401);
  }

  try {
    const user = await userRepository.findById(decoded.id);
    if (user && isPlanExpired(user)) {
      if (Number(user.status) !== 0) {
        await userRepository.updateUser(user.id, { status: 0 });
      }
      return errorResponse(res, 'Your plan has expired. Please renew your subscription to continue.', 401);
    }
    if (user && user.status !== undefined && Number(user.status) === 0) {
      return errorResponse(res, 'Your shop access has been stopped by the administrator.', 401);
    }
  } catch (_) {}

  req.user = decoded; // { id, email, role }
  next();
}

module.exports = authMiddleware;
