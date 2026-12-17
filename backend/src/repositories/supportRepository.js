const { pool } = require('../config/database');

let tableReady = false;

async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      shop_name VARCHAR(255) NULL,
      name VARCHAR(255) NOT NULL,
      mobile VARCHAR(20) NOT NULL,
      email VARCHAR(255) NOT NULL,
      subject VARCHAR(255) NULL,
      message TEXT NOT NULL,
      status ENUM('open', 'in_progress', 'resolved') NOT NULL DEFAULT 'open',
      admin_reply TEXT NULL,
      resolved_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_support_user (user_id),
      INDEX idx_support_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  const [cols] = await pool.query("SHOW COLUMNS FROM support_tickets LIKE 'resolved_at'");
  if (cols.length === 0) {
    await pool.query('ALTER TABLE support_tickets ADD COLUMN resolved_at TIMESTAMP NULL AFTER admin_reply');
  }
  tableReady = true;
}

class SupportRepository {
  async createTicket({ userId, shopName, name, mobile, email, subject, message }) {
    await ensureTable();
    const [result] = await pool.query(
      `INSERT INTO support_tickets (user_id, shop_name, name, mobile, email, subject, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open')`,
      [userId, shopName || null, name, mobile, email, subject || null, message]
    );
    const [[row]] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [result.insertId]);
    return row;
  }

  async getTicketsByUser(userId) {
    await ensureTable();
    const [rows] = await pool.query(
      `SELECT id, subject, message, status, admin_reply, resolved_at, created_at, updated_at
       FROM support_tickets
       WHERE user_id = ?
         AND NOT (status = 'resolved' AND COALESCE(resolved_at, updated_at) < DATE_SUB(NOW(), INTERVAL 7 DAY))
       ORDER BY id DESC
       LIMIT 50`,
      [userId]
    );
    return rows;
  }

  async getAllTickets() {
    await ensureTable();
    const [rows] = await pool.query(
      `SELECT t.*, COALESCE(u.name, t.shop_name, 'Shop') AS display_shop
       FROM support_tickets t
       LEFT JOIN users u ON u.id = t.user_id
       ORDER BY t.id DESC
       LIMIT 200`
    );
    const summary = { open: 0, in_progress: 0, resolved: 0 };
    for (const r of rows) {
      if (r.status === 'in_progress') summary.in_progress++;
      else if (r.status === 'resolved') summary.resolved++;
      else summary.open++;
    }
    return { summary, tickets: rows };
  }

  async updateTicket(id, { status, admin_reply }) {
    await ensureTable();
    const sets = [];
    const params = [];
    if (status && ['open', 'in_progress', 'resolved'].includes(status)) {
      sets.push('status = ?');
      params.push(status);
      if (status === 'resolved') {
        sets.push('resolved_at = COALESCE(resolved_at, NOW())');
      } else {
        sets.push('resolved_at = NULL');
      }
    }
    if (admin_reply !== undefined) {
      sets.push('admin_reply = ?');
      params.push(admin_reply || null);
    }
    if (!sets.length) return false;
    params.push(id);
    const [res] = await pool.query(`UPDATE support_tickets SET ${sets.join(', ')} WHERE id = ?`, params);
    return res.affectedRows > 0;
  }
}

module.exports = new SupportRepository();
