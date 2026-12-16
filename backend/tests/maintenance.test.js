const request = require('supertest');
const app = require('../src/app');
const systemSettingsService = require('../src/services/systemSettingsService');

describe('Maintenance Mode API & Middleware', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('GET /api/system-status remains accessible during maintenance mode', async () => {
    jest.spyOn(systemSettingsService, 'getSettings').mockResolvedValue({
      platform_name: 'BillJi POS',
      support_email: 'support@billji.in',
      maintenance_mode: true,
    });

    const res = await request(app).get('/api/system-status');
    expect(res.statusCode).toEqual(200);
    expect(res.body.status).toBe(true);
    expect(res.body.data.maintenance_mode).toBe(true);
    expect(res.body.data.platform_name).toBe('BillJi POS');
    expect(res.body.data.support_email).toBe('support@billji.in');
  });

  it('Blocks /api/* routes with 503 and maintenance: true when maintenance mode is enabled', async () => {
    jest.spyOn(systemSettingsService, 'isMaintenanceMode').mockResolvedValue(true);
    jest.spyOn(systemSettingsService, 'getSettings').mockResolvedValue({
      platform_name: 'BillJi POS',
      support_email: 'support@billji.in',
      maintenance_mode: true,
    });

    const res = await request(app).post('/api/dashboard').send({});
    expect(res.statusCode).toEqual(503);
    expect(res.body.status).toBe(false);
    expect(res.body.maintenance).toBe(true);
    expect(res.body.message).toMatch(/maintenance/i);
  });

  it('Allows /api/* routes to proceed normally when maintenance mode is disabled', async () => {
    jest.spyOn(systemSettingsService, 'isMaintenanceMode').mockResolvedValue(false);

    const res = await request(app).post('/api/dashboard').send({});
    expect(res.statusCode).toEqual(401);
  });
});
