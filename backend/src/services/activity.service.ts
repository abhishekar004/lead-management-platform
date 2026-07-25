import { Types } from 'mongoose';
import { ActivityLog, IActivityLog, ActivityAction } from '../models/ActivityLog';

export interface LogActivityInput {
  leadId: string | Types.ObjectId;
  actorId?: string | Types.ObjectId | null;
  action: ActivityAction;
  details?: {
    oldValue?: any;
    newValue?: any;
    note?: string;
    isUnjustifiedTransition?: boolean;
    reason?: string;
  };
}

export const logActivity = async (input: LogActivityInput): Promise<IActivityLog> => {
  return ActivityLog.create({
    leadId: input.leadId,
    actorId: input.actorId || null,
    action: input.action,
    details: input.details || {}
  });
};

export const getLeadActivities = async (
  leadId: string,
  page: number = 1,
  limit: number = 20
) => {
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    ActivityLog.find({ leadId })
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments({ leadId })
  ]);

  return {
    activities,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};
