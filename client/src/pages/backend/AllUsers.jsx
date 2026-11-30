import React, { useEffect, useState } from 'react';
import useAppStore from '../../store/useAppStore';

const AllUsers = () => {
  const { allUsers, fetchAllUsers } = useAppStore(state => ({
    allUsers: state.allUsers,
    fetchAllUsers: state.fetchAllUsers,
  }));

  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch users if not already loaded
    if (allUsers.length === 0) {
      fetchAllUsers().catch(err => {
        console.error('Failed to fetch users', err);
        setError(err?.response?.data?.message || 'Failed to load users');
      });
    }
  }, [allUsers, fetchAllUsers]);

  if (error) {
    return <div className="p-6 bg-red-50 text-red-700 rounded">{error}</div>;
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">All Users</h2>
      {allUsers.length === 0 ? (
        <p className="text-gray-600">Loading users…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {allUsers.map(user => (
                <tr key={user._id} className="hover:bg-gray-100 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name || '—'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AllUsers;
