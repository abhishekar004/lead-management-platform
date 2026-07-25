import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lead, User, PaginationMeta } from '../types';
import { apiRequest } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { Pagination } from '../components/Pagination';
import { Modal } from '../components/Modal';
import { 
  Search, 
  Filter, 
  UserCheck, 
  Eye, 
  Building2, 
  User as UserIcon,
  PlusCircle
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [assignedFilter, setAssignedFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  // Member Tab State ('my' | 'unassigned')
  const [memberTab, setMemberTab] = useState<'my' | 'unassigned'>('my');

  // Assignment Modal
  const [assignModalLead, setAssignModalLead] = useState<Lead | null>(null);
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [assignLoading, setAssignLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    if (user?.role === 'admin') {
      try {
        const res = await apiRequest<{ success: boolean; data: { users: User[] } }>('/users');
        setUsersList(res.data.users);
      } catch (err) {
        console.error('Failed to load users:', err);
      }
    }
  }, [user]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '10');

      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      if (user?.role === 'admin') {
        if (assignedFilter) params.append('assignedTo', assignedFilter);
      } else if (user?.role === 'member') {
        if (memberTab === 'my') {
          params.append('assignedTo', user._id);
        } else {
          params.append('assignedTo', 'unassigned');
        }
      }

      const res = await apiRequest<{ success: boolean; data: Lead[]; meta: PaginationMeta }>(
        `/leads?${params.toString()}`
      );

      setLeads(res.data);
      setMeta(res.meta);
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, assignedFilter, memberTab, user]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleClaimLead = async (leadId: string) => {
    if (!user) return;
    try {
      await apiRequest(`/leads/${leadId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo: user._id })
      });
      fetchLeads();
    } catch (err: any) {
      alert(err.message || 'Failed to claim lead.');
    }
  };

  const handleAdminAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalLead) return;
    setAssignLoading(true);

    try {
      await apiRequest(`/leads/${assignModalLead._id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo: targetUserId === '' ? null : targetUserId })
      });
      setAssignModalLead(null);
      fetchLeads();
    } catch (err: any) {
      alert(err.message || 'Failed to re-assign lead.');
    } finally {
      setAssignLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff' }}>
            {user?.role === 'admin' ? 'Admin Sales Overview' : 'Member Lead Pipeline'}
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            {user?.role === 'admin' 
              ? 'Manage and assign incoming leads across your entire team.' 
              : 'Track your assigned leads and claim unassigned prospects.'}
          </p>
        </div>

        {user?.role === 'admin' && (
          <Link to="/users" className="btn btn-secondary btn-sm">
            <PlusCircle size={16} /> Manage Team Members
          </Link>
        )}
      </div>

      {/* Member Tabs */}
      {user?.role === 'member' && (
        <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '0.75rem' }}>
          <button
            className={`btn ${memberTab === 'my' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => { setMemberTab('my'); setPage(1); }}
          >
            My Assigned Leads
          </button>
          <button
            className={`btn ${memberTab === 'unassigned' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => { setMemberTab('unassigned'); setPage(1); }}
          >
            Unassigned Leads (Claimable)
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              placeholder="Search name, email, company..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} style={{ color: '#94a3b8' }} />
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ width: '160px' }}
            >
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Qualified">Qualified</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
            </select>
          </div>

          {user?.role === 'admin' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserIcon size={16} style={{ color: '#94a3b8' }} />
              <select
                className="form-control"
                value={assignedFilter}
                onChange={(e) => { setAssignedFilter(e.target.value); setPage(1); }}
                style={{ width: '180px' }}
              >
                <option value="">All Team Assignments</option>
                <option value="unassigned">Unassigned Only</option>
                {usersList.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Leads Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            Loading leads data...
          </div>
        ) : leads.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            No leads found matching your criteria.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Lead / Contact</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Created Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead._id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{lead.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{lead.email}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Building2 size={14} style={{ color: '#64748b' }} />
                        <span>{lead.company}</span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                    <td>
                      {lead.assignedTo ? (
                        <span style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>
                          {lead.assignedTo.name}
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        {user?.role === 'member' && !lead.assignedTo && (
                          <button
                            onClick={() => handleClaimLead(lead._id)}
                            className="btn btn-primary btn-sm"
                          >
                            <UserCheck size={14} /> Claim
                          </button>
                        )}

                        {user?.role === 'admin' && (
                          <button
                            onClick={() => {
                              setAssignModalLead(lead);
                              setTargetUserId(lead.assignedTo ? lead.assignedTo._id : '');
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Assign
                          </button>
                        )}

                        <Link to={`/leads/${lead._id}`} className="btn btn-secondary btn-sm">
                          <Eye size={14} /> Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <Pagination meta={meta} onPageChange={(p) => setPage(p)} />

      {/* Admin Re-assignment Modal */}
      <Modal
        isOpen={!!assignModalLead}
        onClose={() => setAssignModalLead(null)}
        title="Assign Lead to Team Member"
      >
        {assignModalLead && (
          <form onSubmit={handleAdminAssignSubmit}>
            <div style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#94a3b8' }}>
              Assigning lead: <strong style={{ color: '#fff' }}>{assignModalLead.name}</strong> ({assignModalLead.company})
            </div>

            <div className="form-group">
              <label className="form-label">Select Assignee</label>
              <select
                className="form-control"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {usersList.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role} - {u.email})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setAssignModalLead(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={assignLoading}
              >
                {assignLoading ? 'Saving...' : 'Save Assignment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
