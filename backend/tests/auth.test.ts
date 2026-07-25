import request from 'supertest';
import app from '../src/app';
import { User } from '../src/models/User';
import { Lead } from '../src/models/Lead';
import bcrypt from 'bcryptjs';

describe('Auth & Permission Correctness Tests', () => {
  let adminToken: string;
  let member1Token: string;
  let member2Token: string;
  let adminUser: any;
  let member1User: any;
  let member2User: any;

  beforeEach(async () => {
    const hashedPass = await bcrypt.hash('Password123!', 10);

    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: hashedPass,
      role: 'admin'
    });

    member1User = await User.create({
      name: 'Member One',
      email: 'member1@test.com',
      password: hashedPass,
      role: 'member'
    });

    member2User = await User.create({
      name: 'Member Two',
      email: 'member2@test.com',
      password: hashedPass,
      role: 'member'
    });

    // Login Admin
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.com', password: 'Password123!' });
    adminToken = adminRes.body.data.token;

    // Login Member 1
    const m1Res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'member1@test.com', password: 'Password123!' });
    member1Token = m1Res.body.data.token;

    // Login Member 2
    const m2Res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'member2@test.com', password: 'Password123!' });
    member2Token = m2Res.body.data.token;
  });

  test('1. Reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/leads');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test('2. Member cannot access Admin-only route /api/v1/users (403)', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${member1Token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('3. Admin CAN access /api/v1/users (200)', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.users.length).toBe(3);
  });

  test("4. Member CANNOT access another member's assigned lead (403)", async () => {
    // Create lead assigned to Member 2
    const leadAssignedToM2 = await Lead.create({
      name: 'Private Client',
      email: 'client@test.com',
      phone: '1234567890',
      company: 'Test Co',
      message: 'Private message',
      status: 'New',
      assignedTo: member2User._id
    });

    // Member 1 attempts to view Member 2's lead
    const res = await request(app)
      .get(`/api/v1/leads/${leadAssignedToM2._id}`)
      .set('Authorization', `Bearer ${member1Token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test("5. Member CAN access unassigned lead or lead assigned to themselves", async () => {
    const leadAssignedToM1 = await Lead.create({
      name: 'My Client',
      email: 'client1@test.com',
      phone: '1234567890',
      company: 'Client Co',
      message: 'Hello',
      status: 'New',
      assignedTo: member1User._id
    });

    const res = await request(app)
      .get(`/api/v1/leads/${leadAssignedToM1._id}`)
      .set('Authorization', `Bearer ${member1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.lead.name).toBe('My Client');
  });
});
