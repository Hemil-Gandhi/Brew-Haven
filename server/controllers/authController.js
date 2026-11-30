const User = require('../models/User');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

exports.signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });

    // Admin signups are created with 'pending' status and require Master Admin approval
    const isAdminSignup = role === 'admin';
    user = new User({
      name,
      email,
      password,
      role: role || 'customer',
      status: isAdminSignup ? 'pending' : 'active'
    });
    await user.save();

    if (isAdminSignup) {
      // Don't issue a token — the account is pending approval
      return res.status(201).json({
        pending: true,
        message: 'Your admin request has been submitted. Please wait for the Master Admin to approve your account.'
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // Block pending admin accounts
    if (user.status === 'pending') {
      return res.status(403).json({
        pending: true,
        message: 'Your admin account is awaiting approval from the Master Admin.'
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all pending admin requests (Master Admin only)
exports.getPendingAdmins = async (req, res) => {
  try {
    const pendingAdmins = await User.find({ role: 'admin', status: 'pending' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(pendingAdmins);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Approve a pending admin (Master Admin only)
exports.approveAdmin = async (req, res) => {
  try {
    // Validate ObjectId format first
    const { id } = req.params;
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid admin ID format' });
    }
    console.log('Approve admin request for ID:', id);
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.role !== 'admin' || user.status !== 'pending') {
      return res.status(400).json({ message: 'This user is not a pending admin' });
    }
    user.status = 'active';
    await user.save();
    console.log('Admin approved:', user._id);
    res.json({
      message: 'Admin approved successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Approve admin error:', error);
    // Return generic server error but include error message for debugging
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all admin users (Master Admin only)
exports.getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(admins);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// Decline (delete) a pending admin request (Master Admin only)
exports.declineAdmin = async (req, res) => {
  try {
    console.log('Decline admin request for ID:', req.params.id);
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin' || user.status !== 'pending') {
      return res.status(400).json({ message: 'This user is not a pending admin' });
    }
    await User.findByIdAndDelete(req.params.id);
    console.log('Admin request declined and deleted:', req.params.id);
    res.json({ message: 'Admin request declined and account deleted' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid admin ID format' });
    }
    console.error('Decline admin error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// Get all users (Master Admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
