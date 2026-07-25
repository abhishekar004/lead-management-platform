import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import app from './app';
import { config } from './config/env';
import { User } from './models/User';
import { Lead } from './models/Lead';
import { Note } from './models/Note';
import { ActivityLog } from './models/ActivityLog';

const seedInMemoryDatabase = async () => {
  console.log('[Database Seed] Seeding demo accounts into in-memory database...');
  await User.deleteMany({});
  await Lead.deleteMany({});
  await Note.deleteMany({});
  await ActivityLog.deleteMany({});

  const hashedAdminPassword = await bcrypt.hash('AdminPass123!', 10);
  const hashedMemberPassword = await bcrypt.hash('MemberPass123!', 10);

  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@example.com',
    password: hashedAdminPassword,
    role: 'admin'
  });

  const member = await User.create({
    name: 'Sales Rep Jane',
    email: 'member@example.com',
    password: hashedMemberPassword,
    role: 'member'
  });

  const lead1 = await Lead.create({
    name: 'Acme Corp Contact',
    email: 'john@acme.com',
    phone: '+1 555-0192',
    company: 'Acme Enterprises',
    message: 'Interested in enterprise pricing for 50 seats.',
    status: 'New',
    assignedTo: null
  });

  const lead2 = await Lead.create({
    name: 'Sarah Connor',
    email: 'sarah@cyberdyne.org',
    phone: '+1 555-0841',
    company: 'Cyberdyne Systems',
    message: 'Looking for qualification workflow audit.',
    status: 'Contacted',
    assignedTo: member._id
  });

  const lead3 = await Lead.create({
    name: 'Bruce Wayne',
    email: 'bruce@wayneenterprises.com',
    phone: '+1 555-0007',
    company: 'Wayne Enterprises',
    message: 'Need lead management setup for regional sales team.',
    status: 'Qualified',
    assignedTo: member._id
  });

  await ActivityLog.create([
    {
      leadId: lead1._id,
      actorId: null,
      action: 'LEAD_CREATED',
      details: { note: 'Lead created publicly by Acme Corp Contact' }
    },
    {
      leadId: lead2._id,
      actorId: null,
      action: 'LEAD_CREATED',
      details: { note: 'Lead created publicly by Sarah Connor' }
    },
    {
      leadId: lead2._id,
      actorId: admin._id,
      action: 'ASSIGNMENT_CHANGED',
      details: { oldValue: null, newValue: member._id, note: `Assigned to ${member.name}` }
    },
    {
      leadId: lead2._id,
      actorId: member._id,
      action: 'STATUS_CHANGED',
      details: { oldValue: 'New', newValue: 'Contacted' }
    },
    {
      leadId: lead3._id,
      actorId: member._id,
      action: 'LEAD_CREATED',
      details: { note: 'Lead created publicly by Bruce Wayne' }
    }
  ]);

  await Note.create({
    leadId: lead2._id,
    authorId: member._id,
    content: 'Scheduled discovery call for next Tuesday at 10 AM EST.'
  });

  console.log('[Database Seed] In-memory database seeded successfully!');
  console.log('  Admin Demo Account:  admin@example.com  / AdminPass123!');
  console.log('  Member Demo Account: member@example.com / MemberPass123!');
};

const startServer = async () => {
  try {
    console.log(`[Database] Attempting connection to MongoDB at: ${config.mongoUri}`);
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 3000 } as any);
    console.log('[Database] Successfully connected to MongoDB instance.');
  } catch (error: any) {
    console.warn('[Database Warning] Could not connect to local/external MongoDB instance.');
    console.log('[Database Fallback] Launching embedded in-memory MongoDB server (v7.0.3) for zero-setup dev/demo...');

    try {
      const mongoServer = await MongoMemoryServer.create({
        binary: {
          version: '7.0.3' // Enforces MongoDB 7.0.3 for Debian 12+ / Render compatibility
        }
      });
      const inMemoryUri = mongoServer.getUri();
      await mongoose.connect(inMemoryUri);
      console.log(`[Database Fallback] Connected to In-Memory MongoDB at: ${inMemoryUri}`);

      await seedInMemoryDatabase();
    } catch (fallbackError) {
      console.error('[Fatal Error] Failed to start in-memory database:', fallbackError);
      process.exit(1);
    }
  }

  app.listen(config.port, () => {
    console.log(`[Server] API is running on http://localhost:${config.port} in ${config.nodeEnv} mode.`);
  });
};

startServer();
