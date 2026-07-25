export type UserRole = 'admin' | 'member';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Won' | 'Lost';

export interface Lead {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  status: LeadStatus;
  assignedTo: User | null;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  _id: string;
  leadId: string;
  authorId: User;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction = 
  | 'LEAD_CREATED' 
  | 'STATUS_CHANGED' 
  | 'ASSIGNMENT_CHANGED' 
  | 'NOTE_ADDED'
  | 'NOTE_UPDATED';

export interface ActivityLog {
  _id: string;
  leadId: string;
  actorId: User | null;
  action: ActivityAction;
  details: {
    oldValue?: any;
    newValue?: any;
    note?: string;
    isUnjustifiedTransition?: boolean;
    reason?: string;
  };
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code: string;
}
