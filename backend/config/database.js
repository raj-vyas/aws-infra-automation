const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'raj',
  password: process.env.DB_PASSWORD || 'raj',
  database: process.env.DB_NAME || 'aws_infra_automation',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;