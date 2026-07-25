import { LeadStatus } from '../models/Lead';

// Standard allowed forward transitions
const ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  New: ['Contacted', 'Lost'],
  Contacted: ['Qualified', 'Lost'],
  Qualified: ['Won', 'Lost'],
  Won: [], // Terminal status
  Lost: ['New', 'Contacted'] // Re-opening a lead
};

export interface TransitionCheckResult {
  isValid: boolean;
  isUnjustified: boolean;
  reason?: string;
}

/**
 * Validates lead status transitions.
 * Any transition is allowed technically if requested, but non-standard transitions (e.g. New -> Won)
 * are flagged as unjustified so they can be explicitly audited in the activity log.
 */
export const validateStatusTransition = (
  currentStatus: LeadStatus,
  newStatus: LeadStatus
): TransitionCheckResult => {
  if (currentStatus === newStatus) {
    return {
      isValid: false,
      isUnjustified: false,
      reason: `Lead is already in '${currentStatus}' status.`
    };
  }

  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
  const isStandard = allowedNext.includes(newStatus);

  if (!isStandard) {
    return {
      isValid: true,
      isUnjustified: true,
      reason: `Non-standard transition from '${currentStatus}' directly to '${newStatus}'.`
    };
  }

  return {
    isValid: true,
    isUnjustified: false
  };
};
