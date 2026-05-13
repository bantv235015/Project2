const express = require('express');
const { getPosts, createPost, likePost, commentOnPost } = require('../controllers/postController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.route('/')
    .get(protect, getPosts)
    .post(protect, createPost);

router.post('/:id/like', protect, likePost);
router.post('/:id/comment', protect, commentOnPost);

module.exports = router;
