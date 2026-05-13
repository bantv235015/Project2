const express = require('express');
const { getDocuments, createDocument, likeDocument, commentOnDocument } = require('../controllers/docController');
const { protect } = require('../middlewares/auth');
const { roleCheck } = require('../middlewares/roleCheck');

const router = express.Router();

router.route('/')
    .get(protect, getDocuments)
    .post(protect, roleCheck('teacher', 'student'), createDocument);

router.post('/:id/like', protect, likeDocument);
router.post('/:id/comment', protect, commentOnDocument);

module.exports = router;
