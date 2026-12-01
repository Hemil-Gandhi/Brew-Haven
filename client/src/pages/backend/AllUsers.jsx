import React, { useEffect, useState } from 'react';
import useAppStore from '../../store/useAppStore';
import { Users, Loader2, RefreshCw, Search, Mail, ShieldCheck, UserCheck, Clock } from 'lucide-react';

const ROLE_STYLES = {
  master_admin: 'bg-purple-100 text-purple-800 border-purple-200',
  admin: 'bg-amber-100 text-amber-800 border-amber-200',
  staff: 'bg-sky-100 text-sky-800 border-sky-200',
  customer: 'bg-slate-100 text-slate-700 border-slate-200',
};

const ROLE_LABELS = {
  master_admin: 'Master Admin',
  admin: 'Admin',
  staff: 'Staff',
  customer: 'Customer',
};

const AllUsers = () => {
  // Select slices individually so Zustand v5's Object.is check never triggers React error #185
  const allUsers = useAppStore((state) => state.allUsers);
  const fetchAllUsers = useAppStore((state) => state.fetchAllUsers);

  const [loading, setLoading] = useState(() => !Array.isArray(allUsers) || allUsers.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => {
    let active = true;
    fetchAllUsers()
      .then(() => {
        if (active) setError(null);
      })
      .catch((err) => {
        console.error('Failed to fetch users', err);
        if (active) {
          setError(err?.response?.data?.message || err?.message || 'Failed to load users');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchAllUsers]);

  const handleRefresh = async (isRetry = false) => {
    if (isRetry) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      await fetchAllUsers();
    } catch (err) {
      console.error('Failed to fetch users', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const usersList = Array.isArray(allUsers) ? allUsers : [];

  const filteredUsers = usersList.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  if (loading && usersList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-slate-500 font-medium">Loading users…</p>
      </div>
    );
  }

  if (error && usersList.length === 0) {
    return (
      <div className="max-w-3xl mx-auto p-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base">Unable to load users</h3>
          <p className="text-sm text-red-600 mt-0.5">{error}</p>
        </div>
        <button
          onClick={() => handleRefresh(true)}
          className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors self-start sm:self-auto"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary/15 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-primary-dark" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">All Users</h2>
            <p className="text-sm text-slate-500">
              {usersList.length} registered {usersList.length === 1 ? 'account' : 'accounts'}
            </p>
          </div>
        </div>

        <button
          onClick={() => handleRefresh(false)}
          disabled={refreshing}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-50 self-start sm:self-auto shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or role…"
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          <option value="all">All Roles ({usersList.length})</option>
          <option value="master_admin">Master Admin</option>
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Users Table (Desktop) & Cards (Mobile) */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-600 font-medium">No users match your filter.</p>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const status = u.status || 'active';
                    return (
                      <tr key={u._id || u.email} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary-dark font-bold text-sm flex items-center justify-center flex-shrink-0">
                              {(u.name || u.email || '?')[0].toUpperCase()}
                            </div>
                            <span className="text-sm font-semibold text-slate-800">{u.name || '—'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{u.email}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${ROLE_STYLES[u.role] || ROLE_STYLES.customer}`}>
                            {u.role === 'master_admin' && <ShieldCheck className="w-3 h-3 mr-1" />}
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                              status === 'pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {status === 'pending' ? (
                              <Clock className="w-3 h-3 mr-1" />
                            ) : (
                              <UserCheck className="w-3 h-3 mr-1" />
                            )}
                            {status === 'pending' ? 'Pending' : 'Active'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map((u) => {
              const status = u.status || 'active';
              return (
                <div key={u._id || u.email} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary-dark font-bold flex items-center justify-center flex-shrink-0">
                        {(u.name || u.email || '?')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{u.name || '—'}</p>
                        <p className="text-xs text-slate-500 flex items-center space-x-1 truncate">
                          <Mail className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{u.email}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${ROLE_STYLES[u.role] || ROLE_STYLES.customer}`}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                        status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {status === 'pending' ? 'Pending' : 'Active'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default AllUsers;
