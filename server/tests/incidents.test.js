const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Only the Express app is imported: it neither listens nor loads .env,
// so these tests never touch Atlas or the real server.
const app = require('../src/app');
const Incident = require('../src/models/Incident');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  // MongoDB driver 7 loads `os` with a dynamic import(), which Jest's CommonJS
  // sandbox rejects. The driver then silently sends empty client metadata and
  // the server refuses the handshake ("Missing required sub-document 'driver'").
  // Handing it `os` directly avoids the dynamic import. Tests only: plain Node
  // (npm start / npm run dev) is unaffected.
  await mongoose.connect(mongod.getUri(), { runtimeAdapters: { os: require('os') } });
  // Generous limit: the first run downloads a mongod binary once; later runs
  // use the cached copy in node_modules/.cache and start in seconds.
}, 15 * 60 * 1000);

beforeEach(async () => {
  await Incident.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

const validBody = (overrides = {}) => ({
  title: 'Login page returns 500',
  description: 'Users cannot log in since the last deploy.',
  service: 'auth-service',
  severity: 'P2',
  reportedBy: 'Alex',
  ...overrides,
});

// Creates an incident through the API and returns its data.
const createIncident = async (overrides) => {
  const res = await request(app).post('/api/incidents').send(validBody(overrides));
  expect(res.status).toBe(201);
  return res.body.data;
};

const changeStatus = (id, body) => request(app).patch(`/api/incidents/${id}/status`).send(body);

const expectError = (res, status, message) => {
  expect(res.status).toBe(status);
  expect(res.body.success).toBe(false);
  if (message) expect(res.body.message).toBe(message);
};

// Raw documents with exact dates (bypasses Mongoose timestamps and defaults).
const MINUTE = 60 * 1000;
const BASE = new Date('2026-01-01T00:00:00.000Z');
const rawIncident = (fields) => ({
  title: 'Seeded incident',
  description: 'Seeded for tests',
  service: 'frontend',
  severity: 'P3',
  status: 'Open',
  reportedBy: 'Seeder',
  updates: [],
  createdAt: BASE,
  updatedAt: BASE,
  ...fields,
});

describe('GET /api/health', () => {
  it('reports the API is running', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: 'API is running' });
  });
});

describe('POST /api/incidents', () => {
  it('creates a valid incident as Open with an initial update', async () => {
    const res = await request(app).post('/api/incidents').send(validBody());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const incident = res.body.data;
    expect(incident).toMatchObject({ ...validBody(), status: 'Open' });
    expect(incident.updates).toHaveLength(1);
    expect(incident.updates[0]).toMatchObject({ message: 'Incident reported', status: 'Open' });

    expect(await Incident.countDocuments()).toBe(1);
  });

  it('rejects a missing title', async () => {
    const { title, ...body } = validBody();
    const res = await request(app).post('/api/incidents').send(body);
    expectError(res, 400, 'Title is required');
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('rejects severity P9', async () => {
    const res = await request(app).post('/api/incidents').send(validBody({ severity: 'P9' }));
    expectError(res, 400, 'Severity must be one of P1, P2, P3, P4');
  });

  it('rejects an unknown service', async () => {
    const res = await request(app).post('/api/incidents').send(validBody({ service: 'billing' }));
    expectError(res, 400);
    expect(res.body.message).toMatch(/^Service must be one of auth-service/);
  });

  it('ignores status, updates and resolvedAt in the body', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send(
        validBody({
          status: 'Resolved',
          resolvedAt: '2026-01-01T00:00:00.000Z',
          updates: [{ message: 'Injected', status: 'Resolved' }],
        })
      );

    expect(res.status).toBe(201);
    const stored = await Incident.findById(res.body.data._id).lean();
    expect(stored.status).toBe('Open');
    expect(stored.resolvedAt).toBeUndefined();
    expect(stored.updates).toHaveLength(1);
    expect(stored.updates[0].message).toBe('Incident reported');
  });
});

describe('GET /api/incidents filters', () => {
  beforeEach(async () => {
    await Incident.collection.insertMany([
      rawIncident({
        title: 'Payment timeout',
        description: 'Checkout hangs',
        service: 'payment-service',
        severity: 'P1',
        status: 'Open',
        createdAt: new Date(BASE.getTime() + 1 * MINUTE),
      }),
      rawIncident({
        title: 'Slow dashboard',
        description: 'The DATABASE is slow to respond',
        service: 'frontend',
        severity: 'P3',
        status: 'Investigating',
        createdAt: new Date(BASE.getTime() + 2 * MINUTE),
      }),
      rawIncident({
        title: 'Old login bug',
        description: 'Fixed already',
        service: 'auth-service',
        severity: 'P1',
        status: 'Resolved',
        rootCause: 'Expired certificate',
        resolvedAt: new Date(BASE.getTime() + 10 * MINUTE),
        createdAt: new Date(BASE.getTime() + 3 * MINUTE),
      }),
    ]);
  });

  const list = async (query) => {
    const res = await request(app).get(`/api/incidents${query}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    return res.body.data.map((incident) => incident.title);
  };

  it('lists everything, newest first', async () => {
    expect(await list('')).toEqual(['Old login bug', 'Slow dashboard', 'Payment timeout']);
  });

  it('filters by severity', async () => {
    expect(await list('?severity=P1')).toEqual(['Old login bug', 'Payment timeout']);
  });

  it('filters by status', async () => {
    expect(await list('?status=Investigating')).toEqual(['Slow dashboard']);
  });

  it('filters by service', async () => {
    expect(await list('?service=payment-service')).toEqual(['Payment timeout']);
  });

  it('searches title and description case-insensitively', async () => {
    expect(await list('?search=database')).toEqual(['Slow dashboard']);
    expect(await list('?search=PAYMENT')).toEqual(['Payment timeout']);
  });

  it('treats search text literally, not as a regex', async () => {
    expect(await list('?search=.*')).toEqual([]);
  });

  it('filters unresolved=true, alone and with severity', async () => {
    expect(await list('?unresolved=true')).toEqual(['Slow dashboard', 'Payment timeout']);
    expect(await list('?severity=P1&unresolved=true')).toEqual(['Payment timeout']);
  });

  it('ignores unresolved values other than "true"', async () => {
    expect(await list('?unresolved=TRUE')).toHaveLength(3);
    expect(await list('?unresolved=1')).toHaveLength(3);
  });

  it('ignores [$ne] operator injection in filters', async () => {
    expect(await list('?status[$ne]=Resolved')).toHaveLength(3);
    expect(await list('?severity[$ne]=P1')).toHaveLength(3);
    expect(await list('?unresolved[$ne]=x')).toHaveLength(3);
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns an existing incident', async () => {
    const created = await createIncident();
    const res = await request(app).get(`/api/incidents/${created._id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe(created.title);
  });

  it('rejects an invalid id with 400', async () => {
    const res = await request(app).get('/api/incidents/abc');
    expectError(res, 400, 'Invalid incident ID');
  });

  it('returns 404 for a missing incident', async () => {
    const res = await request(app).get(`/api/incidents/${new mongoose.Types.ObjectId()}`);
    expectError(res, 404, 'Incident not found');
  });
});

describe('PATCH /api/incidents/:id', () => {
  it('updates allowed fields', async () => {
    const created = await createIncident();
    const res = await request(app)
      .patch(`/api/incidents/${created._id}`)
      .send({ title: 'Login page returns 503', severity: 'P1' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Login page returns 503', severity: 'P1' });
    const stored = await Incident.findById(created._id).lean();
    expect(stored.title).toBe('Login page returns 503');
  });

  it('rejects invalid values', async () => {
    const created = await createIncident();
    const res = await request(app).patch(`/api/incidents/${created._id}`).send({ title: 'Hi' });
    expectError(res, 400, 'Title must be between 5 and 100 characters');
    const stored = await Incident.findById(created._id).lean();
    expect(stored.title).toBe(created.title);
  });

  it('cannot change status', async () => {
    const created = await createIncident();
    const res = await request(app)
      .patch(`/api/incidents/${created._id}`)
      .send({ status: 'Resolved', title: 'Still open incident' });

    expect(res.status).toBe(200);
    const stored = await Incident.findById(created._id).lean();
    expect(stored.status).toBe('Open');
    expect(stored.title).toBe('Still open incident');
  });

  it('returns 404 for a missing incident', async () => {
    const res = await request(app)
      .patch(`/api/incidents/${new mongoose.Types.ObjectId()}`)
      .send({ title: 'Does not matter' });
    expectError(res, 404, 'Incident not found');
  });
});

describe('PATCH /api/incidents/:id/status', () => {
  it('blocks Open -> Resolved', async () => {
    const created = await createIncident();
    const res = await changeStatus(created._id, { status: 'Resolved', rootCause: 'Anything' });
    expectError(res, 400, 'Cannot change status from Open to Resolved');
    expect((await Incident.findById(created._id).lean()).status).toBe('Open');
  });

  it('allows Open -> Investigating and records an update', async () => {
    const created = await createIncident();
    const res = await changeStatus(created._id, { status: 'Investigating' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Investigating');
    expect(res.body.data.updates).toHaveLength(2);
    expect(res.body.data.updates[1]).toMatchObject({
      message: 'Status changed to Investigating',
      status: 'Investigating',
    });
  });

  it('requires a root cause to resolve', async () => {
    const created = await createIncident();
    await changeStatus(created._id, { status: 'Investigating' });

    const res = await changeStatus(created._id, { status: 'Resolved', rootCause: '   ' });
    expectError(res, 400, 'Root cause is required to resolve an incident');
    expect((await Incident.findById(created._id).lean()).status).toBe('Investigating');
  });

  it('resolves with a root cause and sets resolvedAt', async () => {
    const created = await createIncident();
    await changeStatus(created._id, { status: 'Investigating' });

    const before = Date.now();
    const res = await changeStatus(created._id, {
      status: 'Resolved',
      rootCause: '  Expired TLS certificate  ',
      message: 'Certificate renewed',
    });

    expect(res.status).toBe(200);
    const stored = await Incident.findById(created._id).lean();
    expect(stored.status).toBe('Resolved');
    expect(stored.rootCause).toBe('Expired TLS certificate');
    expect(stored.resolvedAt).toBeInstanceOf(Date);
    expect(stored.resolvedAt.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(stored.updates.at(-1)).toMatchObject({ message: 'Certificate renewed', status: 'Resolved' });
  });

  it('reopening clears rootCause and resolvedAt', async () => {
    const created = await createIncident();
    await changeStatus(created._id, { status: 'Investigating' });
    await changeStatus(created._id, { status: 'Resolved', rootCause: 'Bad config' });

    const res = await changeStatus(created._id, { status: 'Investigating' });

    expect(res.status).toBe(200);
    const stored = await Incident.findById(created._id).lean();
    expect(stored.status).toBe('Investigating');
    expect(stored.rootCause).toBeUndefined();
    expect(stored.resolvedAt).toBeUndefined();
  });

  it('returns 404 for a missing incident', async () => {
    const res = await changeStatus(new mongoose.Types.ObjectId(), { status: 'Investigating' });
    expectError(res, 404, 'Incident not found');
  });
});

describe('POST /api/incidents/:id/updates', () => {
  it('adds an update tagged with the current status', async () => {
    const created = await createIncident();
    await changeStatus(created._id, { status: 'Investigating' });

    const res = await request(app)
      .post(`/api/incidents/${created._id}/updates`)
      .send({ message: '  Rolled back the deploy  ' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updates.at(-1)).toMatchObject({
      message: 'Rolled back the deploy',
      status: 'Investigating',
    });
  });

  it('rejects a blank message', async () => {
    const created = await createIncident();
    const res = await request(app).post(`/api/incidents/${created._id}/updates`).send({ message: '   ' });
    expectError(res, 400, 'Message is required');
    expect((await Incident.findById(created._id).lean()).updates).toHaveLength(1);
  });
});

describe('DELETE /api/incidents/:id', () => {
  it('deletes, then returns 404', async () => {
    const created = await createIncident();

    const res = await request(app).delete(`/api/incidents/${created._id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Incident deleted successfully');

    const again = await request(app).delete(`/api/incidents/${created._id}`);
    expectError(again, 404, 'Incident not found');
    const get = await request(app).get(`/api/incidents/${created._id}`);
    expectError(get, 404, 'Incident not found');
  });
});

describe('GET /api/incidents/stats', () => {
  it('returns zeros and null MTTR when empty', async () => {
    const res = await request(app).get('/api/incidents/stats');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        total: 0,
        open: 0,
        bySeverity: { P1: 0, P2: 0, P3: 0, P4: 0 },
        byStatus: { Open: 0, Investigating: 0, Resolved: 0 },
        byService: [],
        mttrMinutes: null,
      },
    });
  });

  it('computes counts, service order and MTTR', async () => {
    await Incident.collection.insertMany([
      rawIncident({ service: 'frontend', severity: 'P1', status: 'Open' }),
      rawIncident({ service: 'frontend', severity: 'P2', status: 'Investigating' }),
      rawIncident({ service: 'database', severity: 'P1', status: 'Open' }),
      rawIncident({ service: 'api-gateway', severity: 'P4', status: 'Open' }),
      // Resolved after 30 and 61 minutes: average 45.5, rounded to 46.
      rawIncident({
        service: 'database',
        severity: 'P1',
        status: 'Resolved',
        rootCause: 'Disk full',
        resolvedAt: new Date(BASE.getTime() + 30 * MINUTE),
      }),
      rawIncident({
        service: 'frontend',
        severity: 'P3',
        status: 'Resolved',
        rootCause: 'Bad deploy',
        resolvedAt: new Date(BASE.getTime() + 61 * MINUTE),
      }),
    ]);

    const res = await request(app).get('/api/incidents/stats');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      total: 6,
      open: 4,
      // Unresolved only: the resolved P1 and P3 are not counted.
      bySeverity: { P1: 2, P2: 1, P3: 0, P4: 1 },
      byStatus: { Open: 3, Investigating: 1, Resolved: 2 },
      // Count descending, ties by service name.
      byService: [
        { service: 'frontend', count: 3 },
        { service: 'database', count: 2 },
        { service: 'api-gateway', count: 1 },
      ],
      mttrMinutes: 46,
    });
  });

  it('is not treated as an incident id', async () => {
    const res = await request(app).get('/api/incidents/stats');
    expect(res.body.message).not.toBe('Invalid incident ID');
  });
});
