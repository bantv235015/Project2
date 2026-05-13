const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        conversationId: { type: String, required: true },
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        senderName: { type: String, required: true },
        receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        content: { type: String, required: true },
        type: { type: String, enum: ['text', 'file'], default: 'text' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
