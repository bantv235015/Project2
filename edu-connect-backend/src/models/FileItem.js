const mongoose = require('mongoose');

const fileItemSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        folderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null }, // null = root
        groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
        // File metadata
        mimeType: { type: String, required: true },
        size: { type: Number, required: true }, // bytes
        storagePath: { type: String, required: true }, // path relative to /uploads
        originalName: { type: String },
        // Feature flags
        starred: { type: Boolean, default: false },
        deletedAt: { type: Date, default: null }, // null = not deleted
        lastAccessedAt: { type: Date, default: null },
        // Sharing
        sharedWith: [
            {
                userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                role: { type: String, enum: ['viewer', 'editor'], default: 'viewer' }
            }
        ]
    },
    { timestamps: true }
);

// Index for fast queries
fileItemSchema.index({ owner: 1, folderId: 1, deletedAt: 1 });
fileItemSchema.index({ owner: 1, starred: 1, deletedAt: 1 });
fileItemSchema.index({ owner: 1, lastAccessedAt: -1 });
fileItemSchema.index({ groupId: 1, folderId: 1, deletedAt: 1 });

module.exports = mongoose.model('FileItem', fileItemSchema);
