import mysql from 'mysql2/promise';

let pool;
let activeConfig = null;

export function useDemo() { pool = null; activeConfig = { demo: true, database: 'college_demo' }; }
export async function connectDatabase(config) {
  const next = mysql.createPool({
    host: config.host, port: Number(config.port || 3306), user: config.user,
    password: config.password, database: config.database,
    waitForConnections: true, connectionLimit: 5, queueLimit: 0,
    connectTimeout: 8000, multipleStatements: false
  });
  const conn = await next.getConnection();
  await conn.query('SELECT 1');
  conn.release();
  if (pool) await pool.end();
  pool = next;
  activeConfig = { demo: false, database: config.database, host: config.host };
  return { connected: true, database: config.database, host: config.host };
}
export function getConnectionStatus() { return activeConfig || { demo: true, database: 'college_demo' }; }
export async function query(sql, params = []) {
  if (!pool) throw new Error('No live database connection. Use Demo Mode or connect MySQL.');
  return pool.execute(sql, params);
}
export async function closeDatabase() { if (pool) await pool.end(); pool = null; activeConfig = null; }
