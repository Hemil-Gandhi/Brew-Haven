const express = require('express');
const router = express.Router();
const { signup, login, getPendingAdmins, approveAdmin, declineAdmin, getAllAdmins, getAllUsers } = require('../controllers/authController');
const { protect, requireMasterAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');

router.post('/signup', signup);
router.post('/login', login);

// Master Admin only — admin approval management
router.get(
  '/admin-requests',
  protect,
  requireMasterAdmin,
  asyncHandler(getPendingAdmins)
);
router.put(
  '/admin-requests/:id/approve',
  protect,
  requireMasterAdmin,
  asyncHandler(approveAdmin)
);
router.delete(
  '/admin-requests/:id/decline',
  protect,
  requireMasterAdmin,
  asyncHandler(declineAdmin)
);


// Master Admin can view all users (customers, staff, admins)
router.get(
  '/users',
  protect,
  requireMasterAdmin,
  asyncHandler(getAllUsers)
);

module.exports = router;
