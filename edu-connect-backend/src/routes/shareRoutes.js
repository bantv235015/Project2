const express = require('express');
const { protect } = require('../middlewares/auth');
const { shareItem, getSharedWithMe, removeShare } = require('../controllers/shareController');

const router = express.Router();

router.post('/', protect, shareItem);
router.get('/shared-with-me', protect, getSharedWithMe);
router.delete('/:itemId', protect, removeShare);

module.exports = router;
