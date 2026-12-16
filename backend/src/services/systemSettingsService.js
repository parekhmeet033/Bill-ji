const { pool } = require('../config/database');

const DEFAULTS = {
  platform_name: 'BillJi POS',
  support_email: 'support@billji.in',
  default_trial_days: 14,
  default_gst_rate: 5,
  maintenance_mode: 0,
  allow_registrations: 1
};

let cached = null;
let tableReady = false;

async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id INT PRIMARY KEY,
      platform_name VARCHAR(255) NOT NULL DEFAULT 'BillJi POS',
      support_email VARCHAR(255) NOT NULL DEFAULT 'support@billji.in',
      default_trial_days INT NOT NULL DEFAULT 14,
      default_gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
      maintenance_mode TINYINT NOT NULL DEFAULT 0,
      allow_registrations TINYINT NOT NULL DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await pool.query(
    `INSERT IGNORE INTO system_settings
      (id, platform_name, support_email, default_trial_days, default_gst_rate, maintenance_mode, allow_registrations)
     VALUES (1, ?, ?, ?, ?, ?, ?)`,
    [
      DEFAULTS.platform_name,
      DEFAULTS.support_email,
      DEFAULTS.default_trial_days,
      DEFAULTS.default_gst_rate,
      DEFAULTS.maintenance_mode,
      DEFAULTS.allow_registrations
    ]
  );
  tableReady = true;
}

function normalize(row) {
  return {
    platform_name: row.platform_name || DEFAULTS.platform_name,
    support_email: row.support_email || DEFAULTS.support_email,
    default_trial_days: Number(row.default_trial_days ?? DEFAULTS.default_trial_days),
    default_gst_rate: Number(row.default_gst_rate ?? DEFAULTS.default_gst_rate),
    maintenance_mode: Boolean(Number(row.maintenance_mode)),
    allow_registrations: Boolean(Number(row.allow_registrations ?? 1))
  };
}

async function getSettings() {
  if (cached) return cached;
  await ensureTable();
  const [rows] = await pool.query('SELECT * FROM system_settings WHERE id = 1 LIMIT 1');
  cached = rows[0] ? normalize(rows[0]) : { ...DEFAULTS, maintenance_mode: false, allow_registrations: true };
  return cached;
}

async function updateSettings(input = {}) {
  const current = await getSettings();
  const next = {
    platform_name: input.platform_name !== undefined ? String(input.platform_name).trim() || DEFAULTS.platform_name : current.platform_name,
    support_email: input.support_email !== undefined ? String(input.support_email).trim() || DEFAULTS.support_email : current.support_email,
    default_trial_days: input.default_trial_days !== undefined ? Math.max(0, Number(input.default_trial_days) || 0) : current.default_trial_days,
    default_gst_rate: input.default_gst_rate !== undefined ? Math.max(0, Number(input.default_gst_rate) || 0) : current.default_gst_rate,
    maintenance_mode: input.maintenance_mode !== undefined ? Boolean(Number(input.maintenance_mode) || input.maintenance_mode === true || input.maintenance_mode === 'true') : current.maintenance_mode,
    allow_registrations: input.allow_registrations !== undefined ? Boolean(Number(input.allow_registrations) || input.allow_registrations === true || input.allow_registrations === 'true') : current.allow_registrations
  };

  await ensureTable();
  await pool.query(
    `UPDATE system_settings
     SET platform_name = ?, support_email = ?, default_trial_days = ?, default_gst_rate = ?,
         maintenance_mode = ?, allow_registrations = ?
     WHERE id = 1`,
    [
      next.platform_name,
      next.support_email,
      next.default_trial_days,
      next.default_gst_rate,
      next.maintenance_mode ? 1 : 0,
      next.allow_registrations ? 1 : 0
    ]
  );
  cached = next;
  return cached;
}

async function isMaintenanceMode() {
  const s = await getSettings();
  return Boolean(s.maintenance_mode);
}

module.exports = {
  getSettings,
  updateSettings,
  isMaintenanceMode
};