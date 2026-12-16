const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { pool } = require('../src/config/database');
const userRepository = require('../src/repositories/userRepository');
const { generateToken } = require('../src/utils/tokenGenerator');

describe('Auth & Settings APIs', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await pool.end();
  });

  it('POST /api/login with invalid credentials should return 400', async () => {
    const res = await request(app).post('/api/login').send({
      email: 'nonexistent@example.com',
      password: 'wrongpassword'
    });

    expect(res.statusCode).toEqual(400);
    expect(res.body.status).toEqual(false);
    expect(res.body.message).toBeDefined();
  });

  it('POST /api/login missing email or password should return 400', async () => {
    const res = await request(app).post('/api/login').send({
      email: 'test@example.com'
    });

    expect(res.statusCode).toEqual(400);
    expect(res.body.status).toEqual(false);
  });

  it('POST /api/login auto-stops access and shows plan expired message when plan_end_date has passed', async () => {
    const hashed = await bcrypt.hash('password123', 10);
    jest.spyOn(userRepository, 'findByEmail').mockResolvedValue({
      id: 99,
      name: 'Expired Cafe',
      email: 'expired@example.com',
      password: hashed,
      status: 1,
      plan_end_date: '2020-01-01',
    });
    const updateSpy = jest.spyOn(userRepository, 'updateUser').mockResolvedValue();

    const res = await request(app).post('/api/login').send({
      email: 'expired@example.com',
      password: 'password123',
    });

    expect(res.statusCode).toEqual(400);
    expect(res.body.status).toBe(false);
    expect(res.body.message).toMatch(/plan has expired/i);
    expect(updateSpy).toHaveBeenCalledWith(99, { status: 0 });
  });

  it('GET /api/me auto-stops access with 401 when plan_end_date has passed', async () => {
    const token = generateToken({ id: 99, email: 'expired@example.com', role: 'admin' });
    jest.spyOn(userRepository, 'findById').mockResolvedValue({
      id: 99,
      name: 'Expired Cafe',
      email: 'expired@example.com',
      status: 1,
      plan_end_date: '2020-01-01',
    });
    const updateSpy = jest.spyOn(userRepository, 'updateUser').mockResolvedValue();

    const res = await request(app)
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(401);
    expect(res.body.status).toBe(false);
    expect(res.body.message).toMatch(/plan has expired/i);
    expect(updateSpy).toHaveBeenCalledWith(99, { status: 0 });
  });
});
