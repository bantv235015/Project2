const mongoose = require('mongoose');

// hội thoại

const conversationSchema = new mongoose.Schema(
    {
        participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
        mutedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        unreadBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        deletedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
    },
    { timestamps: true }
);

module.exports = mongoose.model('Conversation', conversationSchema);
