const router = require('express').Router();
const {
  getAllUsers,
  getUserById,
  createUserAdmin,
  unblockUser,
  toggleBlock,
  deleteUser,
  changeRole,
  setAccessExpiry,
  updateUserProfileAdmin,
  clearBrowserDevice,
  setUserLoginCredentials,
} = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/', protect, adminOnly, createUserAdmin);
router.get('/', protect, adminOnly, getAllUsers);
router.put('/:id/access-expiry', protect, adminOnly, setAccessExpiry);
// POST + PUT: some hosts/proxies mishandle PUT bodies; POST is the reliable default for the admin UI.
router.post('/:id/login-credentials', protect, adminOnly, setUserLoginCredentials);
router.put('/:id/login-credentials', protect, adminOnly, setUserLoginCredentials);
router.put('/:id/profile-admin', protect, adminOnly, updateUserProfileAdmin);
router.put('/:id/clear-browser', protect, adminOnly, clearBrowserDevice);
router.put('/:id/unblock', protect, adminOnly, unblockUser);
router.put('/:id/block', protect, adminOnly, toggleBlock);
router.put('/:id/role', protect, adminOnly, changeRole);
router.get('/:id', protect, adminOnly, getUserById);
router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;
