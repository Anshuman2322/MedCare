import request from 'supertest';
import { startTestDb, stopTestDb, clearCollections } from './setup.js';
import { createTestAdmin, createTestMedicine } from './helpers.js';
import Medicine from '../models/Medicine.js';

let app;

beforeAll(async () => {
  await startTestDb();
  ({ default: app } = await import('../app.js'));
});

afterAll(async () => {
  await stopTestDb();
});

afterEach(async () => {
  await clearCollections();
});

const slugs = (res) => res.body.map((m) => m.slug).sort();

async function adminAgent() {
  await createTestAdmin({ email: 'admin@test.local', password: 'Passw0rd!23' });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'admin@test.local', password: 'Passw0rd!23' });
  return agent;
}

describe('public catalogue cache', () => {
  it('serves a repeat list request without waiting for the database', async () => {
    await createTestMedicine({ slug: 'first' });
    expect(slugs(await request(app).get('/api/medicines'))).toEqual(['first']);

    // Written behind the API's back, so only the TTL would reveal it.
    await Medicine.create({ slug: 'sneaky', name: 'Sneaky', variants: [{ price: 1, stock: 1 }] });
    expect(slugs(await request(app).get('/api/medicines'))).toEqual(['first']);
  });

  it('clears as soon as an admin changes a medicine', async () => {
    const med = await createTestMedicine({ slug: 'first' });
    const agent = await adminAgent();
    await request(app).get('/api/medicines');

    const update = await agent.put(`/api/medicines/${med._id}`).send({ name: 'Renamed' });
    expect(update.status).toBe(200);

    const res = await request(app).get('/api/medicines');
    expect(res.body[0].name).toBe('Renamed');
  });

  it('keeps different filters apart', async () => {
    await createTestMedicine({ slug: 'a', category: 'Pain Relief' });
    await createTestMedicine({ slug: 'b', category: 'Antibiotics' });
    expect(slugs(await request(app).get('/api/medicines').query({ category: 'Antibiotics' }))).toEqual(['b']);
    expect(slugs(await request(app).get('/api/medicines'))).toEqual(['a', 'b']);
  });

  it('is not cleared by a failed write', async () => {
    await createTestMedicine({ slug: 'first' });
    await request(app).get('/api/medicines');
    await Medicine.create({ slug: 'sneaky', name: 'Sneaky', variants: [{ price: 1, stock: 1 }] });

    const rejected = await request(app).delete('/api/medicines/first');
    expect(rejected.status).toBe(401);
    expect(slugs(await request(app).get('/api/medicines'))).toEqual(['first']);
  });
});
