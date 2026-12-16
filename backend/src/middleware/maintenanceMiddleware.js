const systemSettingsService = require('../services/systemSettingsService');

/**
 * Blocks vendor/app JSON API requests with HTTP 503 when admin maintenance mode is enabled.
 */
async function maintenanceMiddleware(req, res, next) {
  try {
    if (!(await systemSettingsService.isMaintenanceMode())) {
      return next();
    }
    const settings = await systemSettingsService.getSettings();
    return res.status(503).json({
      status: false,
      success: false,
      maintenance: true,
      platform_name: settings.platform_name,
      support_email: settings.support_email,
      message: 'System is currently under maintenance. Please try again later.'
    });
  } catch (err) {
    return next();
  }
}

module.exports = maintenanceMiddleware;
