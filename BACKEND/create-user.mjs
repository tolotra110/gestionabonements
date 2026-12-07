import pg from 'pg';

const pool = new pg.Pool({
  connectionString: 'postgresql://postgres.vtometzuixpbuwppzajr:18014020Anjoma.@aws-1-eu-central-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

const hash = '$2b$10$2/ecUbDzwzN6wu2o9UtqzOcTJjlUCAPKk5TfbaDENG3JlXfXnNg6.';

await pool.query(
  `INSERT INTO auth_users (email, password_hash, is_active) VALUES ('admin@anjomacenter.com', $1, true)
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [hash]
);

console.log('User created/updated');
await pool.end();