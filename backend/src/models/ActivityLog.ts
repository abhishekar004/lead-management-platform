import { Schema, model, Document, Types } from 'mongoose';

export type ActivityAction = 
  | 'LEAD_CREATED' 
  | 'STATUS_CHANGED' 
  | 'ASSIGNMENT_CHANGED' 
  | 'NOTE_ADDED'
  | 'NOTE_UPDATED';

export interface IActivityLog extends Document {
  _id: Types.ObjectId;
  leadId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  action: ActivityAction;
  details: {
    oldValue?: any;
    newValue?: any;
    note?: string;
    isUnjustifiedTransition?: boolean;
    reason?: string;
  };
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    leadId: {
      type: Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Lead ID is required'],
      index: true
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    action: {
      type: String,
      enum: ['LEAD_CREATED', 'STATUS_CHANGED', 'ASSIGNMENT_CHANGED', 'NOTE_ADDED', 'NOTE_UPDATED'],
      required: [true, 'Action type is required']
    },
    details: {
      oldValue: { type: Schema.Types.Mixed, default: null },
      newValue: { type: Schema.Types.Mixed, default: null },
      note: { type: String, default: '' },
      isUnjustifiedTransition: { type: Boolean, default: false },
      reason: { type: String, default: '' }
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

activityLogSchema.index({ leadId: 1, createdAt: -1 });

export const ActivityLog = model<IActivityLog>('ActivityLog', activityLogSchema);
