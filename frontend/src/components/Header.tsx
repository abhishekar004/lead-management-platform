import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Target, Users, LogOut, LogIn, FileText } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="header-container">
        <Link to="/" className="brand-logo">
          <Target className="w-6 h-6 text-indigo-400" style={{ color: '#818cf8' }} />
          <span>LeadSphere</span>
        </Link>

        <nav className="nav-links">
          <Link
            to="/public-capture"
            className={`nav-item ${location.pathname === '/public-capture' ? 'active' : ''}`}
          >
            <FileText size={16} style={{ display: 'inline', marginRight: '4px' }} />
            Public Form
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}
              >
                Dashboard
              </Link>

              {user.role === 'admin' && (
                <Link
                  to="/users"
                  className={`nav-item ${location.pathname === '/users' ? 'active' : ''}`}
                >
                  <Users size={16} style={{ display: 'inline', marginRight: '4px' }} />
                  Team Management
                </Link>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                  {user.name} ({user.role})
                </span>

                <button onClick={handleLogout} className="btn btn-secondary btn-sm">
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              <LogIn size={14} />
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};
