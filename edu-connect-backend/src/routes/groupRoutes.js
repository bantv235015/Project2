const express = require('express');
const { protect } = require('../middlewares/auth');
const { getMyGroups, getGroupById, createGroup, addGroupMember, updateGroup } = require('../controllers/groupController');

const router = express.Router();

router.route('/')
    .get(protect, getMyGroups)
    .post(protect, createGroup);

router.route('/:id')
    .get(protect, getGroupById)
    .patch(protect, updateGroup);

router.post('/:id/members', protect, addGroupMember);

module.exports = router;
