const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        avatar: { type: String, default: '' },
        coverImage: { type: String, default: '' },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        description: { type: String, default: '' }
    },
    { timestamps: true }
);

groupSchema.virtual('posts', {
    ref: 'Post',
    localField: '_id',
    foreignField: 'groupId'
});

groupSchema.set('toObject', { virtuals: true });
groupSchema.set('toJSON', { virtuals: true });

groupSchema.index({ owner: 1, name: 1 });
groupSchema.index({ members: 1 });

module.exports = mongoose.model('Group', groupSchema);
