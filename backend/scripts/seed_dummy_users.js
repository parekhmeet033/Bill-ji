const bcrypt = require('bcryptjs');
const { pool, initDatabase } = require('../src/config/database');

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const DUMMY_SHOPS = [
  {
    name: 'Spice Garden',
    email: 'spicegarden@billji.in',
    phone: '9876543210',
    slug: 'spice-garden',
    status: 1,
    plan_start_date: addDays(-30),
    plan_end_date: addDays(60),
    tables: 12,
    code: 'SG01',
    items: [
      { name: 'Paneer Tikka', price: 240 },
      { name: 'Butter Naan', price: 60 },
      { name: 'Dal Makhani', price: 220 },
    ],
    orders: [
      { token: 101, table_no: 3, customer: null, mobile: 'N/A', type: 'dine_in', pay: 'upi', status: 'completed', daysAgo: 0, qty: 2 },
      { token: 102, table_no: null, customer: 'Rahul Sharma', mobile: '9825011223', type: 'take_away', pay: 'cash', status: 'dispatched', daysAgo: 0, qty: 1 },
      { token: 103, table_no: 5, customer: 'Priya Patel', mobile: '9898012345', type: 'dine_in', pay: 'part_payment', status: 'completed', daysAgo: 1, qty: 3 },
    ],
  },
  {
    name: 'Chai Point',
    email: 'chaipoint@billji.in',
    phone: '9825098250',
    slug: 'chai-point',
    status: 1,
    plan_start_date: addDays(-20),
    plan_end_date: addDays(10),
    tables: 6,
    code: 'CP02',
    items: [
      { name: 'Masala Chai', price: 40 },
      { name: 'Bun Maska', price: 55 },
      { name: 'Veg Sandwich', price: 110 },
    ],
    orders: [
      { token: 201, table_no: null, customer: null, mobile: 'N/A', type: 'take_away', pay: 'upi', status: 'dispatched', daysAgo: 0, qty: 4 },
      { token: 202, table_no: 2, customer: null, mobile: 'N/A', type: 'dine_in', pay: 'cash', status: 'running', daysAgo: 0, qty: 2 },
      { token: 203, table_no: null, customer: 'Amit Verma', mobile: '9909011122', type: 'take_away', pay: 'upi', status: 'completed', daysAgo: 2, qty: 2 },
    ],
  },
  {
    name: 'Urban Bites',
    email: 'urbanbites@billji.in',
    phone: '9712345678',
    slug: 'urban-bites',
    status: 1,
    plan_start_date: addDays(-15),
    plan_end_date: addDays(90),
    tables: 10,
    code: 'UB03',
    items: [
      { name: 'Margherita Pizza', price: 299 },
      { name: 'Cheese Garlic Bread', price: 149 },
      { name: 'Cold Coffee', price: 120 },
    ],
    orders: [
      { token: 301, table_no: 4, customer: null, mobile: 'N/A', type: 'dine_in', pay: 'upi', status: 'completed', daysAgo: 0, qty: 2 },
      { token: 302, table_no: 1, customer: 'Neha Mehta', mobile: '9879011223', type: 'dine_in', pay: 'cash', status: 'pending', daysAgo: 0, qty: 1 },
      { token: 303, table_no: null, customer: null, mobile: 'N/A', type: 'take_away', pay: 'upi', status: 'dispatched', daysAgo: 3, qty: 2 },
    ],
  },
  {
    name: 'Royal Tandoor',
    email: 'royaltandoor@billji.in',
    phone: '9900112233',
    slug: 'royal-tandoor',
    status: 1,
    plan_start_date: addDays(-35),
    plan_end_date: addDays(-5),
    tables: 14,
    code: 'RT04',
    items: [
      { name: 'Tandoori Platter', price: 450 },
      { name: 'Jeera Rice', price: 160 },
    ],
    orders: [
      { token: 401, table_no: 7, customer: null, mobile: 'N/A', type: 'dine_in', pay: 'cash', status: 'completed', daysAgo: 1, qty: 2 },
      { token: 402, table_no: null, customer: 'Karan Joshi', mobile: '9824055667', type: 'take_away', pay: 'upi', status: 'dispatched', daysAgo: 4, qty: 1 },
    ],
  },
  {
    name: 'Kathi Junction',
    email: 'kathijunction@billji.in',
    phone: '9811223344',
    slug: 'kathi-junction',
    status: 0,
    plan_start_date: null,
    plan_end_date: null,
    tables: 8,
    code: 'KJ05',
    items: [
      { name: 'Paneer Kathi Roll', price: 150 },
      { name: 'Masala Fries', price: 90 },
    ],
    orders: [],
  },
];

async function run() {
  await initDatabase();
  const hashed = await bcrypt.hash('Password123!', 10);
  let createdCount = 0;

  for (const shop of DUMMY_SHOPS) {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [shop.email]);
    if (existing.length > 0) {
      console.log(`Skipping ${shop.name} (${shop.email}) — already exists (id=${existing[0].id})`);
      continue;
    }

    const [uRes] = await pool.query(
      `INSERT INTO users (name, email, password, phone, role, slug, status, plan_start_date, plan_end_date)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?)`,
      [shop.name, shop.email, hashed, shop.phone, shop.slug, shop.status, shop.plan_start_date, shop.plan_end_date]
    );
    const userId = uRes.insertId;
    createdCount++;

    await pool.query(
      `INSERT INTO restaurant_settings
        (user_id, shop_open, opration_mode_status, number_of_tables, generated_code, gst_enabled, legal_business_name)
       VALUES (?, '1', 'both', ?, ?, 1, ?)`,
      [userId, shop.tables, shop.code, shop.name]
    );

    const [catRes] = await pool.query(
      'INSERT INTO categories (user_id, name, status, sort_order) VALUES (?, ?, 1, 1)',
      [userId, 'Popular']
    );
    const catId = catRes.insertId;

    const productIds = [];
    for (let i = 0; i < shop.items.length; i++) {
      const it = shop.items[i];
      const [pRes] = await pool.query(
        'INSERT INTO products (user_id, category_id, name, unit, price, status, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)',
        [userId, catId, it.name, 'PLATE', it.price, i + 1]
      );
      productIds.push({ id: pRes.insertId, ...it });
    }

    for (const o of shop.orders) {
      const item = productIds[0];
      const subtotal = item.price * o.qty;
      const gst = Number((subtotal * 0.05).toFixed(2));
      const total = Number((subtotal + gst).toFixed(2));
      const upi = o.pay === 'upi' ? total : (o.pay === 'part_payment' ? Number((total / 2).toFixed(2)) : 0);
      const cash = o.pay === 'cash' ? total : (o.pay === 'part_payment' ? Number((total - upi).toFixed(2)) : 0);
      const customerName = o.customer || (o.type === 'dine_in' && o.table_no != null ? `Table ${o.table_no}` : 'Walk-in Customer');

      const [oRes] = await pool.query(
        `INSERT INTO orders
          (user_id, token_no, table_no, customer_name, customer_mobile, subtotal_amount, gst_amount, cgst_amount, sgst_amount, total_amount, order_status, status, order_type, payment_type, upi_amount, cash_amount, order_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY))`,
        [
          userId, o.token, o.table_no, customerName, o.mobile,
          subtotal, gst, Number((gst / 2).toFixed(2)), Number((gst / 2).toFixed(2)), total,
          o.status, o.status, o.type, o.pay, upi, cash, o.daysAgo,
        ]
      );
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, product_name, qty, quantity, unit, price, total)
         VALUES (?, ?, ?, ?, ?, 'PLATE', ?, ?)`,
        [oRes.insertId, item.id, item.name, o.qty, o.qty, item.price, subtotal]
      );
    }

    console.log(`Seeded ${shop.name} (id=${userId}, orders=${shop.orders.length})`);
  }

  console.log(`Done. Created ${createdCount} dummy user(s).`);
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
