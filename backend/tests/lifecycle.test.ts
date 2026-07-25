import request from 'supertest';
import app from '../src/app';
import { User } from '../src/models/User';
import { Lead } from '../src/models/Lead';
import { ActivityLog } from '../src/models/ActivityLog';
import bcrypt from 'bcryptjs';

describe('Full Lead Lifecycle & Activity Feed Integration Test', () => {
  let adminToken: string;
  let memberToken: string;
  let memberUser: any;

  beforeEach(async () => {
    const hashedPass = await bcrypt.hash('Password123!', 10);

    await User.create({
      name: 'Admin Boss',
      email: 'admin@boss.com',
      password: hashedPass,
      role: 'admin'
    });

    memberUser = await User.create({
      name: 'Member Sales',
      email: 'member@sales.com',
      password: hashedPass,
      role: 'member'
    });

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@boss.com', password: 'Password123!' });
    adminToken = adminLogin.body.data.token;

    const memberLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'member@sales.com', password: 'Password123!' });
    memberToken = memberLogin.body.data.token;
  });

  test('Complete Lifecycle: Create Lead -> Assign -> Change Status -> Add Note -> Verify Activity Trail', async () => {
    // 1. Create Lead via Public Endpoint
    const createRes = await request(app)
      .post('/api/v1/leads/public')
      .send({
        name: 'Enterprise Client',
        email: 'cto@bigcorp.com',
        phone: '9998887777',
        company: 'BigCorp Inc',
        message: 'Requesting RFP for sales platform'
      });

    expect(createRes.status).toBe(201);
    const leadId = createRes.body.data.lead.id;

    // 2. Admin Assigns Lead to Member
    const assignRes = await request(app)
      .patch(`/api/v1/leads/${leadId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: memberUser._id });

    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.lead.assignedTo._id).toBe(memberUser._id.toString());

    // 3. Member Updates Status: New -> Contacted
    const statusRes1 = await request(app)
      .patch(`/api/v1/leads/${leadId}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'Contacted' });

    expect(statusRes1.status).toBe(200);
    expect(statusRes1.body.data.lead.status).toBe('Contacted');

    // 4. Member Updates Status: Contacted -> Qualified
    const statusRes2 = await request(app)
      .patch(`/api/v1/leads/${leadId}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'Qualified' });

    expect(statusRes2.status).toBe(200);

    // 5. Member Adds Note
    const noteRes = await request(app)
      .post(`/api/v1/leads/${leadId}/notes`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'RFP documents received and validated.' });

    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.note.content).toBe('RFP documents received and validated.');

    // 6. Verify Immutable Activity Log Feed
    const activityRes = await request(app)
      .get(`/api/v1/leads/${leadId}/activity`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(activityRes.status).toBe(200);
    const activities = activityRes.body.data;
    
    // We expect 5 logged actions: LEAD_CREATED, ASSIGNMENT_CHANGED, STATUS_CHANGED (x2), NOTE_ADDED
    expect(activities.length).toBe(5);

    const actions = activities.map((a: any) => a.action);
    expect(actions).toContain('LEAD_CREATED');
    expect(actions).toContain('ASSIGNMENT_CHANGED');
    expect(actions).toContain('STATUS_CHANGED');
    expect(actions).toContain('NOTE_ADDED');
  });

  test('Non-standard status transition (e.g. New -> Won) flags isUnjustifiedTransition in ActivityLog', async () => {
    // 1. Create Lead
    const lead = await Lead.create({
      name: 'Quick Deal',
      email: 'quick@deal.com',
      phone: '1112223333',
      company: 'Fast Co',
      message: 'Fast buy',
      status: 'New',
      assignedTo: memberUser._id
    });

    // 2. Jump from New directly to Won
    const statusRes = await request(app)
      .patch(`/api/v1/leads/${lead._id}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'Won', reason: 'Existing client expanding scope' });

    expect(statusRes.status).toBe(200);

    // 3. Inspect Activity Log for unjustified flag
    const activityLogs = await ActivityLog.find({ leadId: lead._id, action: 'STATUS_CHANGED' });
    expect(activityLogs.length).toBe(1);
    expect(activityLogs[0].details.isUnjustifiedTransition).toBe(true);
    expect(activityLogs[0].details.reason).toContain('Existing client expanding scope');
  });
});
