const { pool } = require('../config/database');
const logger = require('../utils/logger');

class UserRepository {
  async findByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  }

  async updateDeviceAndFcmToken(userId, deviceId, deviceType, fcmToken) {
    if (!deviceId) return;
    try {
      const [existing] = await pool.query(
        'SELECT id FROM user_devices WHERE user_id = ? AND device_id = ? LIMIT 1',
        [userId, deviceId]
      );
      if (existing.length > 0) {
        await pool.query(
          'UPDATE user_devices SET device_type = ?, fcm_token = ?, updated_at = NOW() WHERE id = ?',
          [deviceType || null, fcmToken || null, existing[0].id]
        );
      } else {
        await pool.query(
          'INSERT INTO user_devices (user_id, device_id, device_type, fcm_token, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())',
          [userId, deviceId, deviceType || null, fcmToken || null]
        );
      }
    } catch (err) {
      logger.warn(`[AUTH] Device registration skipped (${err.code || 'error'}).`);
    }
  }

  async updatePin(userId, newPin) {
    await pool.query('UPDATE users SET user_pin = ? WHERE id = ?', [newPin, userId]);
  }

  async createUser(userData) {
    const { name, email, password, phone, role } = userData;
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, password, phone || null, role || 'admin']
    );
    return result.insertId;
  }

  // --- Admin Panel methods ---

  async getAllUsers(search = '') {
    await pool.query(
      'UPDATE users SET status = 0 WHERE status = 1 AND plan_end_date IS NOT NULL AND plan_end_date < CURDATE()'
    );
    const cols = "id, name, email, phone, role, slug, status, " +
      "DATE_FORMAT(plan_start_date, '%Y-%m-%d') AS plan_start_date, " +
      "DATE_FORMAT(plan_end_date, '%Y-%m-%d') AS plan_end_date, " +
      "profile_image, created_at, updated_at";
    if (search && search.trim()) {
      const like = `%${search.trim()}%`;
      const [rows] = await pool.query(
        `SELECT ${cols} FROM users WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? ORDER BY id ASC`,
        [like, like, like]
      );
      return rows;
    }
    const [rows] = await pool.query(`SELECT ${cols} FROM users ORDER BY id ASC`);
    return rows;
  }

  async countUsers() {
    const [[row]] = await pool.query('SELECT COUNT(*) AS total FROM users');
    return row.total;
  }

  async updateUser(id, fields) {
    const allowed = ['name', 'email', 'phone', 'role', 'password', 'slug', 'status', 'plan_start_date', 'plan_end_date'];
    const sets = [];
    const values = [];
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        sets.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }
    if (sets.length === 0) return 0;
    values.push(id);
    const [result] = await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, values);
    return result.affectedRows;
  }

  async deleteUser(id) {
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows;
  }

  async getAdminDashboardStats() {
    const [[shops]] = await pool.query(
      `SELECT
        COUNT(*) AS total_shops,
        SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) AS active_shops,
        SUM(CASE WHEN plan_end_date IS NOT NULL AND plan_end_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS expiring_soon,
        SUM(CASE WHEN plan_end_date IS NOT NULL AND plan_end_date < CURDATE() THEN 1 ELSE 0 END) AS expired
       FROM users`
    );
    const [[orders]] = await pool.query(
      `SELECT
        COUNT(*) AS total_orders,
        SUM(CASE WHEN DATE(order_date) = CURDATE() THEN 1 ELSE 0 END) AS today_orders,
        COALESCE(SUM(CASE WHEN status IN ('completed','dispatched') THEN total_amount ELSE 0 END), 0) AS total_revenue
       FROM orders`
    );
    const [recent] = await pool.query(
      `SELECT id, name, email, role, status, DATE_FORMAT(plan_end_date, '%Y-%m-%d') AS plan_end_date, created_at
       FROM users ORDER BY id DESC LIMIT 5`
    );
    return {
      total_shops: Number(shops.total_shops || 0),
      active_shops: Number(shops.active_shops || 0),
      inactive_shops: Number(shops.total_shops || 0) - Number(shops.active_shops || 0),
      expiring_soon: Number(shops.expiring_soon || 0),
      expired: Number(shops.expired || 0),
      total_orders: Number(orders.total_orders || 0),
      today_orders: Number(orders.today_orders || 0),
      total_revenue: Number(orders.total_revenue || 0),
      recent_shops: recent
    };
  }

  async getShopBySlug(slug) {
    const [rows] = await pool.query('SELECT id, name, slug, status FROM users WHERE slug = ? LIMIT 1', [slug]);
    const user = rows[0];
    if (!user || Number(user.status) === 0) return null;
    const [s] = await pool.query(
      `SELECT generated_code, number_of_tables, opration_mode_status, shop_open, category_display,
              morning_start, morning_end, afternoon_start, afternoon_end, evening_start, evening_end,
              gst_enabled, gstin, legal_business_name, business_address, state, state_code
       FROM restaurant_settings WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    user.settings = s[0] || {};
    return user;
  }

  async getRestaurants(search = '') {
    const hasSearch = Boolean(search && search.trim());
    const where = hasSearch ? 'WHERE u.name LIKE ? OR u.email LIKE ? OR s.legal_business_name LIKE ?' : '';
    const params = hasSearch ? Array(3).fill(`%${search.trim()}%`) : [];
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.slug, u.role, u.created_at,
              s.shop_open, s.opration_mode_status, s.number_of_tables, s.gst_enabled, s.gstin,
              s.legal_business_name, s.business_address, s.state,
              (SELECT COUNT(*) FROM products p WHERE p.user_id = u.id) AS product_count,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count
       FROM users u
       LEFT JOIN shop_settings s ON s.user_id = u.id
       ${where}
       ORDER BY u.id DESC`,
      params
    );
    return rows;
  }

  async getAdminOrders({ userId = '', status = '', paymentType = '', search = '', limit = 100 } = {}) {
    const conds = [];
    const params = [];
    if (userId) {
      conds.push('o.user_id = ?');
      params.push(Number(userId));
    }
    if (status) {
      conds.push('(o.order_status = ? OR o.status = ?)');
      params.push(status, status);
    }
    if (paymentType) {
      conds.push('o.payment_type = ?');
      params.push(paymentType);
    }
    if (search && search.trim()) {
      const like = `%${search.trim()}%`;
      conds.push('(o.token_no LIKE ? OR o.customer_name LIKE ? OR u.name LIKE ?)');
      params.push(like, like, like);
    }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    params.push(Number(limit) || 100);
    const [rows] = await pool.query(
      `SELECT o.id, o.user_id, u.name AS shop_name, o.token_no, o.table_no,
              o.customer_name, o.customer_mobile, o.total_amount, o.gst_amount,
              COALESCE(o.order_status, o.status, 'pending') AS order_status,
              o.order_type, o.payment_type, o.upi_amount, o.cash_amount, o.order_date
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.id DESC
       LIMIT ?`,
      params
    );
    return rows;
  }

  async getAdminOrderById(id) {
    const [[order]] = await pool.query(
      `SELECT o.id, o.user_id, u.name AS shop_name, o.token_no, o.table_no,
              o.customer_name, o.customer_mobile, o.order_note,
              o.subtotal_amount, o.gst_amount, o.cgst_amount, o.sgst_amount, o.total_amount,
              COALESCE(o.order_status, o.status, 'pending') AS order_status,
              o.order_type, o.payment_type, o.upi_amount, o.cash_amount,
              o.order_date, o.created_at
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       WHERE o.id = ? LIMIT 1`,
      [id]
    );
    if (!order) return null;
    const [items] = await pool.query(
      `SELECT id, product_id, product_name, quantity, unit, price, gst_amount, total, note
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
      [id]
    );
    return { ...order, items };
  }

  async getAdminPayments({ paymentType = '', limit = 100 } = {}) {
    const where = paymentType ? 'WHERE o.payment_type = ?' : '';
    const params = paymentType ? [paymentType] : [];
    const [[summary]] = await pool.query(
      `SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(o.total_amount), 0) AS total_amount,
        COALESCE(SUM(o.upi_amount), 0) AS total_upi,
        COALESCE(SUM(o.cash_amount), 0) AS total_cash
       FROM orders o`
    );
    const [rows] = await pool.query(
      `SELECT o.id, o.token_no, o.table_no, o.order_type, u.name AS shop_name, o.customer_name,
              o.payment_type, o.upi_amount, o.cash_amount, o.total_amount,
              COALESCE(o.order_status, o.status, 'pending') AS order_status, o.order_date
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.id DESC
       LIMIT ?`,
      [...params, Number(limit) || 100]
    );
    return {
      summary: {
        total_transactions: Number(summary.total_transactions || 0),
        total_amount: Number(summary.total_amount || 0),
        total_upi: Number(summary.total_upi || 0),
        total_cash: Number(summary.total_cash || 0)
      },
      transactions: rows
    };
  }

  async getAdminReports() {
    const [topShops] = await pool.query(
      `SELECT u.id, u.name AS shop_name, u.email,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(o.total_amount), 0) AS revenue
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id, u.name, u.email
       ORDER BY revenue DESC, order_count DESC
       LIMIT 10`
    );
    const [daily] = await pool.query(
      `SELECT DATE_FORMAT(order_date, '%Y-%m-%d') AS day,
              COUNT(*) AS orders,
              COALESCE(SUM(total_amount), 0) AS revenue
       FROM orders
       WHERE order_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       GROUP BY DATE_FORMAT(order_date, '%Y-%m-%d')
       ORDER BY day DESC`
    );
    return { top_shops: topShops, daily };
  }
}

module.exports = new UserRepository();
