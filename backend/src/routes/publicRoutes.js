const express = require('express');
const publicController = require('../controllers/publicController');
const systemSettingsService = require('../services/systemSettingsService');

const router = express.Router();

// Relax CSP for these public HTML pages (CDN assets + inline scripts).
router.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' data: https: http:",
      "connect-src 'self'"
    ].join('; ')
  );
  next();
});

// Privacy policy pages
router.get('/privacy-policy', (req, res) => publicController.privacyPage(req, res));
router.get('/privacy', (req, res) => publicController.privacyPage(req, res));

// Block public menu, POS, and public APIs when Maintenance Mode is enabled
router.use(async (req, res, next) => {
  try {
    const isPublicTarget =
      req.path.startsWith('/public-api/') ||
      req.path.startsWith('/menu/') ||
      /^\/[^/]+\/pos-order\//.test(req.path);
    if (!isPublicTarget) return next();
    if (!(await systemSettingsService.isMaintenanceMode())) return next();
    if (req.path.startsWith('/public-api/')) {
      return res.status(503).json({
        status: false,
        success: false,
        maintenance: true,
        message: 'System is currently under maintenance. Please try again later.'
      });
    }
    return res.status(503).send(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Maintenance · BillJi</title>' +
      '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f6f7fb;color:#1f2a52;padding:24px;text-align:center}' +
      '.card{background:#fff;padding:36px 28px;border-radius:16px;max-width:440px;box-shadow:0 10px 30px rgba(31,42,82,.08)}' +
      'h1{margin:0 0 10px;font-size:1.5rem}p{margin:0;color:#5c6885;line-height:1.5}</style></head>' +
      '<body><div class="card"><h1>We\'ll be right back</h1><p>This menu is temporarily paused for scheduled maintenance. Please check back shortly.</p></div></body></html>'
    );
  } catch (err) {
    next();
  }
});

// JSON data
router.get('/public-api/shop/:slug', (req, res) => publicController.shopData(req, res));
router.post('/public-api/pos/:slug/order', (req, res) => publicController.submitOrder(req, res));
router.post('/public-api/menu/:slug/order', (req, res) => publicController.submitMenuOrder(req, res));

// Order status, cancel, and edit endpoints
router.get('/public-api/order/:orderId', (req, res) => publicController.getOrderStatus(req, res));
router.post('/public-api/order/:orderId/cancel', (req, res) => publicController.cancelOrder(req, res));
router.post('/public-api/order/:orderId/edit', (req, res) => publicController.editOrder(req, res));

// Customer menu page: /menu/:slug
router.get('/menu/:slug', (req, res) => publicController.menuPage(req, res));

// Web POS page: /:code/pos-order/:slug
router.get('/:code/pos-order/:slug', (req, res) => publicController.posPage(req, res));

module.exports = router;
