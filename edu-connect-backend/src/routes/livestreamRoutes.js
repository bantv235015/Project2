const express = require('express');
const {
    getLivestreamStatus,
    getLivestreamRoomStatus,
} = require('../controllers/livestreamController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/status', protect, getLivestreamStatus);
router.get('/status/:roomId', protect, getLivestreamRoomStatus);

module.exports = router;
