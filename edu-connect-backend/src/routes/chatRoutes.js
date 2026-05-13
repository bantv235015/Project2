const express = require('express');
const { getConversations, getMessages, createOrGetConversation, handleConversationAction } = require('../controllers/chatController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/conversations', protect, getConversations);
router.post('/conversations', protect, createOrGetConversation);
router.patch('/conversations/:id/action', protect, handleConversationAction);
router.get('/messages/:conversationId', protect, getMessages);

module.exports = router;
