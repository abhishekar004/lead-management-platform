import { Types } from 'mongoose';
import { Lead, ILead, LeadStatus } from '../models/Lead';
import { User, IUser } from '../models/User';
import { AppError } from '../middleware/errorHandler';
import { validateStatusTransition } from '../utils/stateTransitions';
import { logActivity } from './activity.service';

export interface CreatePublicLeadInput {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  hp_website?: string; // Honeypot field
}

export interface GetLeadsQuery {
  page?: number;
  limit?: number;
  status?: LeadStatus;
  assignedTo?: string; // 'unassigned', userId, or undefined
  startDate?: string;
  endDate?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const createPublicLead = async (input: CreatePublicLeadInput): Promise<ILead | null> => {
  // Honeypot check for spam bots
  if (input.hp_website && input.hp_website.trim() !== '') {
    // Silently reject by returning null so bot thinks request succeeded
    return null;
  }

  const { name, email, phone, company, message } = input;

  if (!name || !email || !phone || !company || !message) {
    const error: AppError = new Error('All fields (name, email, phone, company, message) are required.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }

  // Basic email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    const error: AppError = new Error('Please provide a valid email address.');
    error.statusCode = 422;
    error.code = 'INVALID_EMAIL';
    throw error;
  }

  const lead = await Lead.create({
    name,
    email: email.toLowerCase(),
    phone,
    company,
    message,
    status: 'New',
    assignedTo: null
  });

  // Automatically record immutable activity log
  await logActivity({
    leadId: lead._id,
    actorId: null,
    action: 'LEAD_CREATED',
    details: {
      note: `Lead created publicly by ${name} (${email})`
    }
  });

  return lead;
};

export const getLeads = async (currentUser: IUser, query: GetLeadsQuery) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: any = {};

  // Server-side Role Isolation Rules:
  // Admin sees all leads.
  // Member sees only assigned to them OR unassigned leads.
  if (currentUser.role === 'member') {
    filter.$or = [
      { assignedTo: currentUser._id },
      { assignedTo: null }
    ];
  }

  // Optional Filtering
  if (query.status) {
    filter.status = query.status;
  }

  if (query.assignedTo) {
    if (query.assignedTo === 'unassigned') {
      filter.assignedTo = null;
    } else if (Types.ObjectId.isValid(query.assignedTo)) {
      // If member requested specific assignedTo, restrict it if member
      if (currentUser.role === 'member' && query.assignedTo !== currentUser._id.toString()) {
        const error: AppError = new Error('Members can only filter by their own assigned leads or unassigned leads.');
        error.statusCode = 403;
        error.code = 'FORBIDDEN';
        throw error;
      }
      filter.assignedTo = query.assignedTo;
    }
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      filter.createdAt.$lte = new Date(query.endDate);
    }
  }

  if (query.search) {
    const searchRegex = new RegExp(query.search, 'i');
    const searchConditions = [
      { name: searchRegex },
      { email: searchRegex },
      { company: searchRegex }
    ];
    if (filter.$or) {
      filter.$and = [
        { $or: filter.$or },
        { $or: searchConditions }
      ];
      delete filter.$or;
    } else {
      filter.$or = searchConditions;
    }
  }

  // Sorting
  const sortBy = query.sortBy || 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortOptions: any = { [sortBy]: sortOrder };

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('assignedTo', 'name email role')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit),
    Lead.countDocuments(filter)
  ]);

  return {
    leads,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

export const getLeadById = async (currentUser: IUser, leadId: string): Promise<ILead> => {
  if (!Types.ObjectId.isValid(leadId)) {
    const error: AppError = new Error('Invalid lead ID format.');
    error.statusCode = 400;
    error.code = 'INVALID_ID';
    throw error;
  }

  const lead = await Lead.findById(leadId).populate('assignedTo', 'name email role');
  if (!lead) {
    const error: AppError = new Error('Lead not found.');
    error.statusCode = 404;
    error.code = 'NOT_FOUND';
    throw error;
  }

  // Role Enforcement: Members can only access leads assigned to them or unassigned
  if (currentUser.role === 'member') {
    const isAssigned = lead.assignedTo && lead.assignedTo._id.toString() === currentUser._id.toString();
    const isUnassigned = lead.assignedTo === null;
    if (!isAssigned && !isUnassigned) {
      const error: AppError = new Error('Access denied. You do not have permission to view this lead.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }
  }

  return lead;
};

export const updateLeadStatus = async (
  currentUser: IUser,
  leadId: string,
  newStatus: LeadStatus,
  reason?: string
): Promise<ILead> => {
  const lead = await getLeadById(currentUser, leadId);

  const transitionCheck = validateStatusTransition(lead.status, newStatus);
  if (!transitionCheck.isValid) {
    const error: AppError = new Error(transitionCheck.reason || 'Invalid status transition.');
    error.statusCode = 400;
    error.code = 'INVALID_TRANSITION';
    throw error;
  }

  const oldStatus = lead.status;
  lead.status = newStatus;
  await lead.save();

  // Log activity trail
  await logActivity({
    leadId: lead._id,
    actorId: currentUser._id,
    action: 'STATUS_CHANGED',
    details: {
      oldValue: oldStatus,
      newValue: newStatus,
      isUnjustifiedTransition: transitionCheck.isUnjustified,
      reason: transitionCheck.isUnjustified ? reason || transitionCheck.reason : ''
    }
  });

  return lead;
};

export const assignLead = async (
  currentUser: IUser,
  leadId: string,
  targetUserId: string | null
): Promise<ILead> => {
  const lead = await getLeadById(currentUser, leadId);

  // Authorization check:
  // Admin can assign lead to any member or unassign (null).
  // Member can only self-assign an unassigned lead (claim lead).
  if (currentUser.role === 'member') {
    if (lead.assignedTo !== null) {
      const error: AppError = new Error('Members can only claim unassigned leads.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }
    if (targetUserId !== currentUser._id.toString()) {
      const error: AppError = new Error('Members can only assign leads to themselves.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }
  }

  let assignedUser: IUser | null = null;
  if (targetUserId !== null) {
    if (!Types.ObjectId.isValid(targetUserId)) {
      const error: AppError = new Error('Invalid target user ID format.');
      error.statusCode = 400;
      error.code = 'INVALID_ID';
      throw error;
    }

    assignedUser = await User.findById(targetUserId);
    if (!assignedUser) {
      const error: AppError = new Error('Assigned user not found.');
      error.statusCode = 404;
      error.code = 'USER_NOT_FOUND';
      throw error;
    }
  }

  const oldAssignedTo = lead.assignedTo;
  lead.assignedTo = assignedUser ? assignedUser._id : null;
  await lead.save();

  await logActivity({
    leadId: lead._id,
    actorId: currentUser._id,
    action: 'ASSIGNMENT_CHANGED',
    details: {
      oldValue: oldAssignedTo,
      newValue: lead.assignedTo,
      note: assignedUser 
        ? `Lead assigned to ${assignedUser.name}` 
        : 'Lead unassigned'
    }
  });

  return lead.populate('assignedTo', 'name email role');
};
