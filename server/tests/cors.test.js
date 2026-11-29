import request from 'supertest';
import { startTestDb, stopTestDb } from './setup.js';

let app;

beforeAll(async () => {
  await startTestDb();
  ({ default: app } = await import('../app.js'));
});

afterAll(async () => {
  await stopTestDb();
});

describe('CORS', () => {
  it('rejects a request from a non-allowlisted origin', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://not-an-allowed-origin.example');

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/not allowed by cors/i);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it.each(['https://cureneed.com', 'https://www.cureneed.com', 'https://admin.cureneed.com'])(
    'allows the production site %s with credentials, without any CORS_ORIGINS setting',
    async (origin) => {
      const res = await request(app).get('/api/medicines').set('Origin', origin);
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    }
  );

  it('answers the preflight for an inquiry POST from www.cureneed.com', async () => {
    const res = await request(app)
      .options('/api/inquiries')
      .set('Origin', 'https://www.cureneed.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://www.cureneed.com');
    expect(res.headers['access-control-allow-methods']).toMatch(/POST/);
    expect(res.headers['access-control-allow-headers']).toMatch(/content-type/i);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('refuses look-alike domains (no wildcard matching)', async () => {
    for (const origin of ['https://evilcureneed.com', 'https://cureneed.com.evil.example', 'http://www.cureneed.com']) {
      const res = await request(app).get('/api/health').set('Origin', origin);
      expect(res.status).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    }
  });

  it('allows a request from an allowlisted origin', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
