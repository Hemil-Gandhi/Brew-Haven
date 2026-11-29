const express = require('express');
const router = express.Router();
const { signup, login, getPendingAdmins, approveAdmin, declineAdmin } = require('../controllers/authController');
const { protect, requireMasterAdmin } = require('../middleware/auth');

router.post('/signup', signup);
router.post('/login', login);

// Master Admin only — admin approval management
router.get('/admin-requests', protect, requireMasterAdmin, getPendingAdmins);
router.put('/admin-requests/:id/approve', protect, requireMasterAdmin, approveAdmin);
router.delete('/admin-requests/:id/decline', protect, requireMasterAdmin, declineAdmin);

module.exports = router;
