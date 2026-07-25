import { Request, Response, NextFunction } from 'express';
import { 
  createPublicLead, 
  getLeads, 
  getLeadById, 
  updateLeadStatus, 
  assignLead 
} from '../services/lead.service';
import { getLeadActivities } from '../services/activity.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const handlePublicLeadSubmission = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const lead = await createPublicLead(req.body);
    // Returns 201 Created even for honeypot (silent drop) so bots don't know
    res.status(201).json({
      success: true,
      data: {
        message: 'Lead submitted successfully.',
        lead: lead ? { id: lead._id, name: lead.name, email: lead.email, status: lead.status } : null
      }
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetLeads = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const result = await getLeads(user, req.query);
    res.status(200).json({
      success: true,
      data: result.leads,
      meta: result.meta
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetLeadById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const lead = await getLeadById(user, req.params.id);
    res.status(200).json({
      success: true,
      data: { lead }
    });
  } catch (error) {
    next(error);
  }
};

export const handleUpdateLeadStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const { status, reason } = req.body;
    const lead = await updateLeadStatus(user, req.params.id, status, reason);
    res.status(200).json({
      success: true,
      data: { lead }
    });
  } catch (error) {
    next(error);
  }
};

export const handleAssignLead = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const { assignedTo } = req.body; // userId or null
    const lead = await assignLead(user, req.params.id, assignedTo);
    res.status(200).json({
      success: true,
      data: { lead }
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetLeadActivities = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const leadId = req.params.id;
    // Verify lead access first
    await getLeadById(user, leadId);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const result = await getLeadActivities(leadId, page, limit);
    res.status(200).json({
      success: true,
      data: result.activities,
      meta: result.meta
    });
  } catch (error) {
    next(error);
  }
};
