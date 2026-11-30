const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

const TEST_EMAIL = 'integration.test@example.com';

beforeAll(async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await pool.query('DELETE FROM users WHERE email = $1', [TEST_EMAIL]);
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [TEST_EMAIL]);
  await pool.end();
});

describe('POST /users', () => {
  it('creates a user and stores it in the database', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'Test User', email: TEST_EMAIL, password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.email).toBe(TEST_EMAIL);

    const dbResult = await pool.query('SELECT * FROM users WHERE email = $1', [TEST_EMAIL]);
    expect(dbResult.rows).toHaveLength(1);
    expect(dbResult.rows[0].name).toBe('Test User');
    expect(dbResult.rows[0].password).not.toBe('Password123');
  });
});