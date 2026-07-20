const mongoose = require('mongoose');

const folderSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null }, // null = root
        groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
        starred: { type: Boolean, default: false },
        deletedAt: { type: Date, default: null }, // null = not deleted (soft delete)
        sharedWith: [
            {
                userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                role: { type: String, enum: ['viewer', 'editor'], default: 'viewer' }
            }
        ]
    },
    { timestamps: true }
);

// Compound index: tên không được trùng trong cùng một folder của cùng một user
folderSchema.index({ owner: 1, groupId: 1, parentId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Folder', folderSchema);
