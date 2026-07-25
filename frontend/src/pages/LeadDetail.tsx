import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lead, LeadStatus, Note, ActivityLog } from '../types';
import { apiRequest } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';
import { 
  ArrowLeft, 
  MessageSquare, 
  History, 
  Building, 
  Mail, 
  Phone, 
  CheckCircle,
  AlertTriangle,
  Send,
  Edit2
} from 'lucide-react';

const STATUS_ORDER: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Won', 'Lost'];

export const LeadDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Note creation & editing state
  const [newNoteContent, setNewNoteContent] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteContent, setEditNoteContent] = useState('');

  // Status transition confirmation modal for non-standard transitions
  const [pendingStatus, setPendingStatus] = useState<LeadStatus | null>(null);
  const [transitionReason, setTransitionReason] = useState('');
  const [isUnjustifiedModal, setIsUnjustifiedModal] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const fetchLeadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [leadRes, notesRes, activityRes] = await Promise.all([
        apiRequest<{ success: boolean; data: { lead: Lead } }>(`/leads/${id}`),
        apiRequest<{ success: boolean; data: { notes: Note[] } }>(`/leads/${id}/notes`),
        apiRequest<{ success: boolean; data: ActivityLog[] }>(`/leads/${id}/activity`)
      ]);

      setLead(leadRes.data.lead);
      setNotes(notesRes.data.notes);
      setActivities(activityRes.data);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch lead details.');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchLeadDetails();
  }, [fetchLeadDetails]);

  const handleStatusStepClick = (targetStatus: LeadStatus) => {
    if (!lead || lead.status === targetStatus) return;

    // Check standard transitions
    const standardTransitions: Record<LeadStatus, LeadStatus[]> = {
      New: ['Contacted', 'Lost'],
      Contacted: ['Qualified', 'Lost'],
      Qualified: ['Won', 'Lost'],
      Won: [],
      Lost: ['New', 'Contacted']
    };

    const isStandard = (standardTransitions[lead.status] || []).includes(targetStatus);

    if (isStandard) {
      executeStatusUpdate(targetStatus);
    } else {
      // Non-standard transition (e.g. New -> Won) -> prompt for justification
      setPendingStatus(targetStatus);
      setIsUnjustifiedModal(true);
    }
  };

  const executeStatusUpdate = async (statusToSet: LeadStatus, reasonText?: string) => {
    if (!id) return;
    setStatusUpdating(true);
    try {
      await apiRequest(`/leads/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: statusToSet, reason: reasonText })
      });
      setIsUnjustifiedModal(false);
      setPendingStatus(null);
      setTransitionReason('');
      fetchLeadDetails();
    } catch (err: any) {
      alert(err.message || 'Failed to update status.');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAddNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newNoteContent.trim()) return;
    setNoteSubmitting(true);

    try {
      await apiRequest(`/leads/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ content: newNoteContent })
      });
      setNewNoteContent('');
      fetchLeadDetails();
    } catch (err: any) {
      alert(err.message || 'Failed to add note.');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleUpdateNoteSubmit = async (noteId: string) => {
    if (!editNoteContent.trim()) return;
    try {
      await apiRequest(`/notes/${noteId}`, {
        method: 'PUT',
        body: JSON.stringify({ content: editNoteContent })
      });
      setEditingNoteId(null);
      fetchLeadDetails();
    } catch (err: any) {
      alert(err.message || 'Failed to update note.');
    }
  };

  if (loading || !lead) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
        Loading lead workspace...
      </div>
    );
  }

  const currentStepIndex = STATUS_ORDER.indexOf(lead.status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1080px', margin: '0 auto' }}>
      {/* Top Navigation */}
      <div>
        <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      {/* Main Lead Header Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff' }}>{lead.name}</h1>
              <StatusBadge status={lead.status} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', color: '#94a3b8', fontSize: '0.9rem', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Building size={16} /> {lead.company}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Mail size={16} /> {lead.email}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Phone size={16} /> {lead.phone}
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Assigned Representative</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#e2e8f0', marginTop: '0.2rem' }}>
              {lead.assignedTo ? lead.assignedTo.name : 'Unassigned'}
            </div>
          </div>
        </div>

        {/* Message Banner */}
        <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)', color: '#cbd5e1', fontSize: '0.95rem' }}>
          <strong style={{ color: '#94a3b8', display: 'block', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Initial Inquiry Message:</strong>
          "{lead.message}"
        </div>
      </div>

      {/* Interactive Status Transition Pipeline Stepper */}
      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: '1rem' }}>
          Lead Qualification Lifecycle Stepper
        </h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
          Click on any stage below to advance or update lead status. Non-standard transitions will prompt for an audit justification log.
        </p>

        <div className="stepper-container">
          {STATUS_ORDER.map((st, idx) => {
            const isCompleted = idx < currentStepIndex && lead.status !== 'Lost';
            const isActive = st === lead.status;

            return (
              <div
                key={st}
                className={`stepper-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                onClick={() => handleStatusStepClick(st)}
              >
                <div className="stepper-circle">
                  {isCompleted ? <CheckCircle size={18} /> : idx + 1}
                </div>
                <div className="stepper-label">{st}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Notes (Left) & Activity Feed (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Notes Column */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <MessageSquare size={20} style={{ color: '#818cf8' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>Team Notes ({notes.length})</h3>
          </div>

          <form onSubmit={handleAddNoteSubmit} style={{ marginBottom: '1.5rem' }}>
            <div className="form-group">
              <textarea
                rows={3}
                className="form-control"
                placeholder="Add a timestamped note or update..."
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={noteSubmitting || !newNoteContent.trim()}
              className="btn btn-primary btn-sm"
              style={{ width: '100%' }}
            >
              <Send size={14} /> Add Note
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {notes.map((n) => {
              const canEdit = user && (n.authorId._id === user._id || user.role === 'admin');

              return (
                <div key={n._id} style={{
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid var(--border-card)',
                  borderRadius: '8px',
                  padding: '0.9rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#e2e8f0' }}>
                      {n.authorId.name} <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({n.authorId.role})</span>
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {editingNoteId === n._id ? (
                    <div>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={editNoteContent}
                        onChange={(e) => setEditNoteContent(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingNoteId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleUpdateNoteSubmit(n._id)}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p style={{ fontSize: '0.9rem', color: '#cbd5e1', whiteSpace: 'pre-wrap' }}>{n.content}</p>
                      {canEdit && (
                        <button
                          onClick={() => { setEditingNoteId(n._id); setEditNoteContent(n.content); }}
                          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.4rem' }}
                        >
                          <Edit2 size={12} /> Edit
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Immutable Activity Trail Column */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <History size={20} style={{ color: '#2dd4bf' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>Immutable Audit Feed</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
            {activities.map((act) => (
              <div key={act._id} style={{
                background: 'rgba(15, 23, 42, 0.4)',
                borderLeft: '3px solid #6366f1',
                padding: '0.75rem 0.9rem',
                borderRadius: '0 8px 8px 0'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                  <strong style={{ color: '#818cf8' }}>{act.action}</strong>
                  <span>{new Date(act.createdAt).toLocaleString()}</span>
                </div>

                <div style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>
                  {act.actorId ? act.actorId.name : 'Public Form'}
                  {act.details?.oldValue && act.details?.newValue && (
                    <span>: changed status from <strong style={{ color: '#fbbf24' }}>{act.details.oldValue}</strong> to <strong style={{ color: '#2dd4bf' }}>{act.details.newValue}</strong></span>
                  )}
                  {act.details?.note && <span>: {act.details.note}</span>}
                </div>

                {act.details?.isUnjustifiedTransition && (
                  <div style={{
                    marginTop: '0.4rem',
                    background: 'rgba(245, 158, 11, 0.15)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    color: '#fbbf24',
                    padding: '0.35rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}>
                    <AlertTriangle size={12} />
                    <span>Non-standard transition log: "{act.details.reason}"</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Non-Standard Transition Justification Modal */}
      <Modal
        isOpen={isUnjustifiedModal}
        onClose={() => setIsUnjustifiedModal(false)}
        title="Non-Standard Status Transition Warning"
      >
        <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: '1rem' }}>
          You are changing lead status from <strong style={{ color: '#818cf8' }}>{lead.status}</strong> directly to <strong style={{ color: '#2dd4bf' }}>{pendingStatus}</strong>.
          This bypasses standard pipeline steps. Please provide an audit justification.
        </div>

        <div className="form-group">
          <label className="form-label">Justification / Audit Reason</label>
          <textarea
            rows={3}
            className="form-control"
            placeholder="e.g. Existing customer expanding deal directly without discovery call..."
            value={transitionReason}
            onChange={(e) => setTransitionReason(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsUnjustifiedModal(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={statusUpdating}
            onClick={() => pendingStatus && executeStatusUpdate(pendingStatus, transitionReason)}
          >
            {statusUpdating ? 'Updating...' : 'Confirm & Log Transition'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
