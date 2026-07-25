import request from 'supertest';
import app from '../src/app';
import { User } from '../src/models/User';
import { Lead } from '../src/models/Lead';
import bcrypt from 'bcryptjs';

describe('Public Lead Capture, Pagination & Filtering Tests', () => {
  let adminToken: string;

  beforeEach(async () => {
    const hashedPass = await bcrypt.hash('Password123!', 10);
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: hashedPass,
      role: 'admin'
    });

    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.com', password: 'Password123!' });
    adminToken = adminRes.body.data.token;
  });

  test('1. Public lead submission creates a lead with status New', async () => {
    const res = await request(app)
      .post('/api/v1/leads/public')
      .send({
        name: 'Public Prospect',
        email: 'prospect@gmail.com',
        phone: '+1 800 555 0199',
        company: 'Prospect LLC',
        message: 'Interested in demo'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const leadInDb = await Lead.findOne({ email: 'prospect@gmail.com' });
    expect(leadInDb).not.toBeNull();
    expect(leadInDb?.status).toBe('New');
  });

  test('2. Honeypot field silently drops spam bot submissions', async () => {
    const res = await request(app)
      .post('/api/v1/leads/public')
      .send({
        name: 'Spam Bot',
        email: 'bot@spam.com',
        phone: '000000000',
        company: 'Spam Inc',
        message: 'Buy cheap stuff',
        hp_website: 'http://spambot.com' // Honeypot filled!
      });

    // Returns 201 Created to deceive bot
    expect(res.status).toBe(201);

    // But lead was NOT inserted into DB
    const leadInDb = await Lead.findOne({ email: 'bot@spam.com' });
    expect(leadInDb).toBeNull();
  });

  test('3. Pagination & Filtering by status works accurately', async () => {
    // Seed multiple leads
    await Lead.create([
      { name: 'Lead A', email: 'a@t.com', phone: '1', company: 'Co A', message: 'M', status: 'New' },
      { name: 'Lead B', email: 'b@t.com', phone: '2', company: 'Co B', message: 'M', status: 'Contacted' },
      { name: 'Lead C', email: 'c@t.com', phone: '3', company: 'Co C', message: 'M', status: 'Qualified' },
      { name: 'Lead D', email: 'd@t.com', phone: '4', company: 'Co D', message: 'M', status: 'Qualified' }
    ]);

    // Test status filter
    const qualifiedRes = await request(app)
      .get('/api/v1/leads?status=Qualified')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(qualifiedRes.status).toBe(200);
    expect(qualifiedRes.body.data.length).toBe(2);
    expect(qualifiedRes.body.meta.total).toBe(2);

    // Test pagination (page=1, limit=2)
    const pageRes = await request(app)
      .get('/api/v1/leads?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(pageRes.status).toBe(200);
    expect(pageRes.body.data.length).toBe(2);
    expect(pageRes.body.meta.total).toBe(4);
    expect(pageRes.body.meta.totalPages).toBe(2);
  });
});
