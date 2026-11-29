import React, { useEffect, useState } from 'react';
import useAppStore from '../../store/useAppStore';
import { UserCheck, UserX, Loader2, ShieldAlert, Mail, Calendar, Clock, Inbox } from 'lucide-react';

const AdminRequests = () => {
  const { adminRequests, fetchAdminRequests, approveAdmin, declineAdmin } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // stores the id being processed

  useEffect(() => {
    fetchAdminRequests().finally(() => setLoading(false));
  }, []);

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await approveAdmin(id);
    } catch (err) {
      alert('Failed to approve: ' + (err.response?.data?.message || err.message));
    }
    setActionLoading(null);
  };

  const handleDecline = async (id) => {
    if (!window.confirm('Are you sure you want to decline this request? The account will be permanently deleted.')) return;
    setActionLoading(id);
    try {
      await declineAdmin(id);
    } catch (err) {
      alert('Failed to decline: ' + (err.response?.data?.message || err.message));
    }
    setActionLoading(null);
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Admin Requests</h2>
            <p className="text-sm text-slate-500">Approve or decline pending admin registrations</p>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {adminRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Inbox className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-1">No Pending Requests</h3>
          <p className="text-sm text-slate-400">All admin registration requests have been handled.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Count badge */}
          <div className="flex items-center space-x-2 mb-2">
            <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full uppercase tracking-wider">
              {adminRequests.length} pending
            </span>
          </div>

          {/* Request Cards */}
          {adminRequests.map((req) => (
            <div
              key={req._id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* User Info */}
                <div className="flex items-center space-x-4 min-w-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-lg shadow-amber-200">
                    {req.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 truncate text-lg">{req.name}</h3>
                    <div className="flex items-center text-slate-500 text-sm mt-0.5 space-x-3">
                      <span className="flex items-center space-x-1 truncate">
                        <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{req.email}</span>
                      </span>
                    </div>
                    <div className="flex items-center text-slate-400 text-xs mt-1 space-x-3">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(req.createdAt)}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatTime(req.createdAt)}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center space-x-3 flex-shrink-0">
                  <button
                    onClick={() => handleDecline(req._id)}
                    disabled={actionLoading === req._id}
                    className="px-5 py-2.5 rounded-xl border-2 border-red-200 text-red-600 font-bold text-sm hover:bg-red-50 hover:border-red-300 transition-all disabled:opacity-50 flex items-center space-x-2 active:scale-95"
                  >
                    {actionLoading === req._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserX className="w-4 h-4" />
                    )}
                    <span>Decline</span>
                  </button>
                  <button
                    onClick={() => handleApprove(req._id)}
                    disabled={actionLoading === req._id}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-sm hover:bg-emerald-600 transition-all disabled:opacity-50 flex items-center space-x-2 shadow-lg shadow-emerald-200 active:scale-95"
                  >
                    {actionLoading === req._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserCheck className="w-4 h-4" />
                    )}
                    <span>Approve</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminRequests;
