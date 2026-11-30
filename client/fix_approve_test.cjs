const axios = require('axios');

(async () => {
  try {
    // Login as master admin
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'master@brewhaven.com',
      password: 'BrewHaven@Master2026'
    });
    const token = loginRes.data.token;
    console.log('✅ Logged in as master admin, token obtained');

    // Get pending admin requests
    const pendingRes = await axios.get('http://localhost:5000/api/auth/admin-requests', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Pending admins:', pendingRes.data.map(u => ({ id: u._id, email: u.email })));

    if (pendingRes.data.length === 0) {
      console.log('No pending admins to approve');
      return;
    }

    const adminId = pendingRes.data[0]._id;
    // Approve the first pending admin
    const approveRes = await axios.put(`http://localhost:5000/api/auth/admin-requests/${adminId}/approve`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Approve response:', approveRes.data);
  } catch (err) {
    console.error('❌ Error during test', err.response?.data || err.message);
  }
})();
