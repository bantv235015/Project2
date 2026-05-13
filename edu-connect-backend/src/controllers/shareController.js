const FileItem = require('../models/FileItem');
const Folder = require('../models/Folder');

// @desc    Share a file or folder with a user
// @route   POST /api/share
// @access  Private
const shareItem = async (req, res) => {
    try {
        const { itemId, itemType, userId, role = 'viewer' } = req.body;
        if (!['viewer', 'editor'].includes(role)) return res.status(400).json({ message: 'Invalid role' });

        const Model = itemType === 'folder' ? Folder : FileItem;
        const item = await Model.findOne({ _id: itemId, owner: req.user._id, deletedAt: null });
        if (!item) return res.status(404).json({ message: 'Item not found' });

        // Prevent sharing with yourself
        if (userId === req.user._id.toString()) {
            return res.status(400).json({ message: 'Cannot share with yourself' });
        }

        // Update or add share entry
        const existingIdx = item.sharedWith.findIndex(s => s.userId.toString() === userId);
        if (existingIdx >= 0) {
            item.sharedWith[existingIdx].role = role;
        } else {
            item.sharedWith.push({ userId, role });
        }

        await item.save();
        res.json({ message: 'Shared successfully', item });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Get all items shared with me
// @route   GET /api/share/shared-with-me
// @access  Private
const getSharedWithMe = async (req, res) => {
    try {
        const [files, folders] = await Promise.all([
            FileItem.find({ 'sharedWith.userId': req.user._id, deletedAt: null })
                .populate('owner', 'name avatar'),
            Folder.find({ 'sharedWith.userId': req.user._id, deletedAt: null })
                .populate('owner', 'name avatar')
        ]);

        res.json({ files, folders });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Remove a share from an item
// @route   DELETE /api/share/:itemId?itemType=file|folder&userId=
// @access  Private
const removeShare = async (req, res) => {
    try {
        const { itemType, userId } = req.query;
        const Model = itemType === 'folder' ? Folder : FileItem;
        const item = await Model.findOne({ _id: req.params.itemId, owner: req.user._id });
        if (!item) return res.status(404).json({ message: 'Item not found' });

        item.sharedWith = item.sharedWith.filter(s => s.userId.toString() !== userId);
        await item.save();
        res.json({ message: 'Share removed' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = { shareItem, getSharedWithMe, removeShare };
