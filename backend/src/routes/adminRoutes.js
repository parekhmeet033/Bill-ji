const express = require('express');
const rateLimit = require('express-rate-limit');
const adminController = require('../controllers/adminController');
const { requireAdminPage, requireAdminApi } = require('../middleware/adminAuthMiddleware');

const router = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => {
    const loc = String(res.getHeader('location') || '');
    return res.statusCode < 400 && !loc.includes('error=');
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.redirect('/admin/login?error=' + encodeURIComponent('Too many failed login attempts. Try again in 15 minutes.'));
  }
});

// Relax CSP for the admin panel only (CDN assets + inline scripts).
// The strict helmet policy still applies to the rest of the app.
router.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' data: https:",
      "connect-src 'self'"
    ].join('; ')
  );
  next();
});

// ---- Pages ----
router.get('/admin', requireAdminPage, (req, res) => res.redirect('/admin/dashboard'));
router.get('/admin/login', (req, res) => adminController.loginPage(req, res));
router.post('/admin/login', adminLoginLimiter, (req, res) => adminController.login(req, res));
router.get('/admin/logout', (req, res) => adminController.logout(req, res));
router.get('/admin/dashboard', requireAdminPage, (req, res) => adminController.dashboardPage(req, res));
router.get('/admin/restaurants', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/users', requireAdminPage, (req, res) => adminController.usersPage(req, res));
router.get('/admin/subscriptions', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/orders', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/payments', requireAdminPage, (req, res) => res.redirect('/admin/orders'));
router.get('/admin/reports', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/support', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/notifications', requireAdminPage, (req, res) => adminController.panelPage(req, res));
router.get('/admin/roles', requireAdminPage, (req, res) => res.redirect('/admin/dashboard'));
router.get('/admin/logs', requireAdminPage, (req, res) => res.redirect('/admin/dashboard'));
router.get('/admin/settings', requireAdminPage, (req, res) => adminController.panelPage(req, res));

// ---- JSON API (same-origin, cookie-protected) ----
router.get('/admin/api/me', requireAdminApi, (req, res) => adminController.me(req, res));
router.get('/admin/api/dashboard', requireAdminApi, (req, res) => adminController.dashboardData(req, res));
router.get('/admin/api/users', requireAdminApi, (req, res) => adminController.listUsers(req, res));
router.post('/admin/api/users', requireAdminApi, (req, res) => adminController.createUser(req, res));
router.put('/admin/api/users/:id', requireAdminApi, (req, res) => adminController.updateUser(req, res));
router.post('/admin/api/users/:id/approve', requireAdminApi, (req, res) => adminController.approveUser(req, res));
router.post('/admin/api/users/:id/stop', requireAdminApi, (req, res) => adminController.stopUser(req, res));
router.delete('/admin/api/users/:id', requireAdminApi, (req, res) => adminController.deleteUser(req, res));
router.get('/admin/api/restaurants', requireAdminApi, (req, res) => adminController.restaurants(req, res));
router.get('/admin/api/orders', requireAdminApi, (req, res) => adminController.orders(req, res));
router.get('/admin/api/orders/:id', requireAdminApi, (req, res) => adminController.orderDetail(req, res));
router.get('/admin/api/payments', requireAdminApi, (req, res) => adminController.payments(req, res));
router.get('/admin/api/reports', requireAdminApi, (req, res) => adminController.reports(req, res));
router.get('/admin/api/support', requireAdminApi, (req, res) => adminController.listSupport(req, res));
router.put('/admin/api/support/:id', requireAdminApi, (req, res) => adminController.updateSupport(req, res));
router.get('/admin/api/settings', requireAdminApi, (req, res) => adminController.getSettings(req, res));
router.put('/admin/api/settings', requireAdminApi, (req, res) => adminController.updateSettings(req, res));

module.exports = router;
