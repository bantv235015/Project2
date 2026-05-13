const express = require('express');
const { getUserProfile, searchUsers, sendFriendRequest, acceptFriendRequest, getExternalProfile } = require('../controllers/userController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/profile', protect, getUserProfile);
router.get('/profile/:id', protect, getExternalProfile);
router.get('/search', protect, searchUsers);
router.post('/friends/request', protect, sendFriendRequest);
router.post('/friends/accept', protect, acceptFriendRequest);

module.exports = router;
