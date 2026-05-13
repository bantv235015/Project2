const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// @desc    Get all conversations for a user
// @route   GET /api/chat/conversations
// @access  Private
const getConversations = async (req, res) => {
    try {
        const conversations = await Conversation.find({
            participants: req.user._id,
            deletedBy: { $ne: req.user._id } // Lọc bỏ các cuộc trò chuyện mà user đã xoá
        })
        .populate('participants', 'name avatar email')
        .populate('lastMessage')
        .sort({ updatedAt: -1 });

        res.json(conversations);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get messages by conversationId
// @route   GET /api/chat/messages/:conversationId
// @access  Private
const getMessages = async (req, res) => {
    try {
        const messages = await Message.find({ conversationId: req.params.conversationId })
            .populate('senderId', 'name avatar')
            .sort({ createdAt: 1 });

        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create or get conversation between two users
// @route   POST /api/chat/conversations
// @access  Private
const createOrGetConversation = async (req, res) => {
    const { userId } = req.body;
    try {
        let conversation = await Conversation.findOne({
            participants: { $all: [req.user._id, userId] }
        }).populate('participants', 'name avatar email');

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [req.user._id, userId]
            });
            conversation = await conversation.populate('participants', 'name avatar email');
        } else {
            // Nếu đã xoá trước đó thì gỡ khỏi danh sách deletedBy khi khởi tạo lại
            if (conversation.deletedBy && conversation.deletedBy.includes(req.user._id)) {
                conversation.deletedBy.pull(req.user._id);
                await conversation.save();
            }
        }

        res.json(conversation);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Handle actions on conversation (delete, mute, unread, etc)
// @route   PATCH /api/chat/conversations/:id/action
// @access  Private
const handleConversationAction = async (req, res) => {
    const { action } = req.body;
    const { id } = req.params;
    
    try {
        let updateQuery = {};
        
        switch(action) {
            case 'delete':
                updateQuery = { $addToSet: { deletedBy: req.user._id } };
                break;
            case 'mute':
                updateQuery = { $addToSet: { mutedBy: req.user._id } };
                break;
            case 'unmute':
                updateQuery = { $pull: { mutedBy: req.user._id } };
                break;
            case 'unread':
                updateQuery = { $addToSet: { unreadBy: req.user._id } };
                break;
            case 'read':
                updateQuery = { $pull: { unreadBy: req.user._id } };
                break;
            default:
                return res.status(400).json({ message: 'Invalid action' });
        }

        const conversation = await Conversation.findByIdAndUpdate(
            id,
            updateQuery,
            { new: true }
        ).populate('participants', 'name avatar email').populate('lastMessage');

        if (!conversation) {
            return res.status(404).json({ message: 'Conversation not found' });
        }

        res.json(conversation);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getConversations, getMessages, createOrGetConversation, handleConversationAction };
