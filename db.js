require('dotenv').config({ override: true });

const { Pool } = require('pg');

const ssl = process.env.DATABASE_URL && (
  process.env.DATABASE_URL.includes('sslmode=require') ||
  process.env.NODE_ENV === 'production'
) ? { rejectUnauthorized: false } : false;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl,
});

module.exports = pool;
