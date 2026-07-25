import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Lead } from '../models/Lead';
import { Note } from '../models/Note';
import { ActivityLog } from '../models/ActivityLog';
import { config } from '../config/env';

const seedDatabase = async () => {
  try {
    console.log('[Seed] Connecting to MongoDB...');
    await mongoose.connect(config.mongoUri);

    console.log('[Seed] Clearing existing collections...');
    await User.deleteMany({});
    await Lead.deleteMany({});
    await Note.deleteMany({});
    await ActivityLog.deleteMany({});

    console.log('[Seed] Creating demo users...');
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

    console.log(`[Seed] Admin created: ${admin.email} (password: AdminPass123!)`);
    console.log(`[Seed] Member created: ${member.email} (password: MemberPass123!)`);

    console.log('[Seed] Creating sample leads...');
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

    // Seed Activity Logs for sample leads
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

    // Seed Sample Note
    await Note.create({
      leadId: lead2._id,
      authorId: member._id,
      content: 'Scheduled discovery call for next Tuesday at 10 AM EST.'
    });

    console.log('[Seed] Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error] Failed to seed database:', error);
    process.exit(1);
  }
};

seedDatabase();
