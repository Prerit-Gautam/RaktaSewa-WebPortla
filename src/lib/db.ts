import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var _pool: Pool | undefined;
}

let pool: Pool;

if (!global._pool) {
  global._pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });
}
pool = global._pool;

export default pool;
