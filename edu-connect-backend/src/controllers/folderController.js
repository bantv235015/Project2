const Folder = require('../models/Folder');
const { requireGroupMember } = require('../utils/groupAccess');

// ─── Helper: build breadcrumb array ──────────────────────────────────────────
const buildBreadcrumb = async (folderId) => {
    const crumbs = [];
    let current = folderId;
    while (current) {
        const folder = await Folder.findById(current).select('name parentId');
        if (!folder) break;
        crumbs.unshift({ _id: folder._id, name: folder.name });
        current = folder.parentId;
    }
    return crumbs;
};

// @desc    List folders inside a parent (null = root)
// @route   GET /api/folders?parentId=
// @access  Private
const listFolders = async (req, res) => {
    try {
        const parentId = req.query.parentId || null;
        const groupId = req.query.groupId || null;
        let filter;

        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
            filter = { groupId, parentId, deletedAt: null };
        } else {
            filter = {
                owner: req.user._id,
                parentId,
                deletedAt: null,
                $or: [
                    { groupId: null },
                    { groupId: { $exists: false } }
                ]
            };
        }

        const folders = await Folder.find(filter).sort({ name: 1 });
        res.json(folders);
    } catch (err) {
        res.status(err.statusCode || 500).json({ message: err.message });
    }
};

// @desc    Get breadcrumb for a folder
// @route   GET /api/folders/:id/breadcrumb
// @access  Private
const getBreadcrumb = async (req, res) => {
    try {
        const folder = await Folder.findById(req.params.id);
        if (!folder) return res.status(404).json({ message: 'Folder not found' });

        const isOwner = folder.owner.toString() === req.user._id.toString();
        if (folder.groupId) {
            await requireGroupMember(folder.groupId, req.user._id);
        } else if (!isOwner) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const crumbs = await buildBreadcrumb(req.params.id);
        res.json(crumbs);
    } catch (err) {
        res.status(err.statusCode || 500).json({ message: err.message });
    }
};

// @desc    Create folder
// @route   POST /api/folders
// @access  Private
const createFolder = async (req, res) => {
    try {
        const { name, parentId = null, groupId = null } = req.body;
        if (!name?.trim()) return res.status(400).json({ message: 'Folder name is required' });

        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
        }

        // Check duplicate name in same parent
        const exists = await Folder.findOne({ owner: req.user._id, groupId, parentId, name: name.trim(), deletedAt: null });
        if (exists) return res.status(409).json({ message: 'A folder with that name already exists here' });

        const folder = await Folder.create({ name: name.trim(), owner: req.user._id, parentId, groupId });
        res.status(201).json(folder);
    } catch (err) {
        res.status(err.statusCode || 500).json({ message: err.message });
    }
};

// @desc    Rename or Move folder
// @route   PATCH /api/folders/:id
// @access  Private
const updateFolder = async (req, res) => {
    try {
        const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id, deletedAt: null });
        if (!folder) return res.status(404).json({ message: 'Folder not found' });

        const { name, parentId, starred } = req.body;
        if (name !== undefined) folder.name = name.trim();
        if (parentId !== undefined) folder.parentId = parentId;
        if (starred !== undefined) folder.starred = starred;

        await folder.save();
        res.json(folder);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Soft delete folder
// @route   DELETE /api/folders/:id
// @access  Private
const deleteFolder = async (req, res) => {
    try {
        const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id, deletedAt: null });
        if (!folder) return res.status(404).json({ message: 'Folder not found' });

        // Recursively soft-delete all children (simple BFS)
        const queue = [folder._id];
        while (queue.length) {
            const id = queue.shift();
            await Folder.updateMany({ parentId: id, deletedAt: null }, { deletedAt: new Date() });
            const children = await Folder.find({ parentId: id }).select('_id');
            children.forEach(c => queue.push(c._id));
        }

        folder.deletedAt = new Date();
        await folder.save();

        res.json({ message: 'Folder moved to trash' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = { listFolders, getBreadcrumb, createFolder, updateFolder, deleteFolder };
