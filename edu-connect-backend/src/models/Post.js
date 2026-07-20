const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
    {
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
        title: { type: String, required: true },
        content: { type: String },
        fileUrl: { type: String },
        attachments: [
            {
                name: { type: String, required: true },
                originalName: { type: String },
                mimeType: { type: String, required: true },
                size: { type: Number, required: true },
                storagePath: { type: String, required: true },
                url: { type: String, required: true },
                type: { type: String, enum: ['image', 'file'], default: 'file' }
            }
        ],
        likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
    },
    { timestamps: true }
);

// Virtual for comments
postSchema.virtual('comments', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'postId'
});

postSchema.set('toObject', { virtuals: true });
postSchema.set('toJSON', { virtuals: true });

postSchema.index({ groupId: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
