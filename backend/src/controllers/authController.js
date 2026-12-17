const authService = require('../services/authService');
const systemSettingsService = require('../services/systemSettingsService');
const userRepository = require('../repositories/userRepository');
const { toLocalDateStr } = require('../utils/planUtils');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

class AuthController {
  async login(req, res, next) {
    try {
      if (await systemSettingsService.isMaintenanceMode()) {
        return errorResponse(res, 'System is currently under maintenance. Please try again later.', 503);
      }

      const { email, password, device_id, device_type, fcm_token } = req.body;

      if (!email || !password) {
        return errorResponse(res, 'Email and password are required', 400);
      }

      const result = await authService.login(email, password, device_id, device_type, fcm_token);

      return res.status(200).json({
        status: true,
        success: true,
        message: 'Login successful',
        token: result.token,
        data: result.user
      });
    } catch (err) {
      return errorResponse(res, err.message || 'Login failed', 400);
    }
  }

  async logout(req, res, next) {
    try {
      const userId = req.user.id;
      const { device_id } = req.body;

      await authService.logout(userId, device_id);
      return successResponse(res, 'Successfully logged out');
    } catch (err) {
      return errorResponse(res, err.message || 'Logout failed', 400);
    }
  }

  async me(req, res) {
    try {
      const user = await userRepository.findById(req.user.id);
      if (!user) {
        return errorResponse(res, 'User not found', 404);
      }
      return res.status(200).json({
        status: true,
        success: true,
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone || null,
          role: user.role || 'user',
          profile_image: user.profile_image || null,
          plan_start_date: toLocalDateStr(user.plan_start_date) || null,
          plan_end_date: toLocalDateStr(user.plan_end_date) || null
        }
      });
    } catch (err) {
      return errorResponse(res, err.message || 'Failed to load profile', 400);
    }
  }

  async forgotPin(req, res, next) {
    try {
      const userId = req.user.id;
      const { old_pin, new_pin } = req.body;

      if (!old_pin || !new_pin) {
        return errorResponse(res, 'Old PIN and new PIN are required', 400);
      }

      await authService.forgotPin(userId, old_pin, new_pin);
      return successResponse(res, 'PIN updated successfully');
    } catch (err) {
      return errorResponse(res, err.message || 'Failed to update PIN', 400);
    }
  }
}

module.exports = new AuthController();
