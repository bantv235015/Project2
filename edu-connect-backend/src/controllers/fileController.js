const path = require('path');
const fs = require('fs');
const multer = require('multer');
const FileItem = require('../models/FileItem');
const { requireGroupMember } = require('../utils/groupAccess');

// ─── Multer config: save to /uploads with unique filename ────────────────────
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        const ext = path.extname(file.originalname);
        cb(null, `${unique}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 } // 100 MB cap
});

const uploadMiddleware = upload.single('file');

// ─── Helper: format bytes ─────────────────────────────────────────────────────
const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
};

// @desc    Upload a file
// @route   POST /api/files/upload
// @access  Private
const uploadFile = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file provided' });
        const folderId = req.body.folderId || null;
        const groupId = req.body.groupId || null;

        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
        }

        const fileItem = await FileItem.create({
            name: req.file.originalname,
            originalName: req.file.originalname,
            owner: req.user._id,
            folderId,
            groupId,
            mimeType: req.file.mimetype,
            size: req.file.size,
            storagePath: req.file.filename
        });

        // Emit realtime event (io is attached to req by index.js)
        if (req.io) {
            req.io.to(req.user._id.toString()).emit('file:uploaded', fileItem);
        }

        res.status(201).json(fileItem);
    } catch (err) {
        res.status(err.statusCode || 500).json({ message: err.message });
    }
};

// @desc    List files in a folder
// @route   GET /api/files?folderId=
// @access  Private
const listFiles = async (req, res) => {
    try {
        const folderId = req.query.folderId || null;
        const groupId = req.query.groupId || null;
        let filter;

        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
            filter = { groupId, folderId, deletedAt: null };
        } else {
            filter = {
                owner: req.user._id,
                folderId,
                deletedAt: null,
                $or: [
                    { groupId: null },
                    { groupId: { $exists: false } }
                ]
            };
        }

        const files = await FileItem.find(filter).sort({ name: 1 });
        res.json(files);
    } catch (err) {
        res.status(err.statusCode || 500).json({ message: err.message });
    }
};

// @desc    Download a file
// @route   GET /api/files/:id/download
// @access  Private
const downloadFile = async (req, res) => {
    try {
        const file = await FileItem.findOne({ _id: req.params.id, deletedAt: null });
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Check access: owner OR sharedWith
        const isOwner = file.owner.toString() === req.user._id.toString();
        const isShared = file.sharedWith.some(s => s.userId.toString() === req.user._id.toString());
        let isGroupMember = false;
        if (file.groupId) {
            try {
                await requireGroupMember(file.groupId, req.user._id);
                isGroupMember = true;
            } catch {
                isGroupMember = false;
            }
        }

        if (!isOwner && !isShared && !isGroupMember) return res.status(403).json({ message: 'Access denied' });

        // Update lastAccessedAt
        file.lastAccessedAt = new Date();
        await file.save();

        const filePath = path.join(UPLOAD_DIR, file.storagePath);
        if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found on disk' });

        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.name)}"`);
        res.setHeader('Content-Type', file.mimeType);
        fs.createReadStream(filePath).pipe(res);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Update file (rename, move, star)
// @route   PATCH /api/files/:id
// @access  Private
const updateFile = async (req, res) => {
    try {
        const file = await FileItem.findOne({ _id: req.params.id, owner: req.user._id, deletedAt: null });
        if (!file) return res.status(404).json({ message: 'File not found' });

        const { name, folderId, starred } = req.body;
        if (name !== undefined) file.name = name.trim();
        if (folderId !== undefined) file.folderId = folderId;
        if (starred !== undefined) file.starred = starred;

        await file.save();

        if (req.io && name !== undefined) {
            req.io.to(req.user._id.toString()).emit('file:renamed', { _id: file._id, name: file.name });
        }

        res.json(file);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Soft delete file (move to trash)
// @route   DELETE /api/files/:id
// @access  Private
const deleteFile = async (req, res) => {
    try {
        const file = await FileItem.findOne({ _id: req.params.id, owner: req.user._id, deletedAt: null });
        if (!file) return res.status(404).json({ message: 'File not found' });

        file.deletedAt = new Date();
        await file.save();

        if (req.io) {
            req.io.to(req.user._id.toString()).emit('file:deleted', { _id: file._id });
        }

        res.json({ message: 'File moved to trash' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Get starred files
// @route   GET /api/files/starred
// @access  Private
const getStarred = async (req, res) => {
    try {
        const files = await FileItem.find({ owner: req.user._id, starred: true, deletedAt: null }).sort({ updatedAt: -1 });
        res.json(files);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Get recent files (last 20 accessed)
// @route   GET /api/files/recent
// @access  Private
const getRecent = async (req, res) => {
    try {
        const files = await FileItem.find({
            owner: req.user._id,
            deletedAt: null,
            lastAccessedAt: { $ne: null }
        }).sort({ lastAccessedAt: -1 }).limit(20);
        res.json(files);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Get trashed files
// @route   GET /api/files/trash
// @access  Private
const getTrash = async (req, res) => {
    try {
        const files = await FileItem.find({ owner: req.user._id, deletedAt: { $ne: null } }).sort({ deletedAt: -1 });
        res.json(files);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Restore file from trash
// @route   POST /api/files/:id/restore
// @access  Private
const restoreFile = async (req, res) => {
    try {
        const file = await FileItem.findOne({ _id: req.params.id, owner: req.user._id, deletedAt: { $ne: null } });
        if (!file) return res.status(404).json({ message: 'File not found in trash' });

        file.deletedAt = null;
        await file.save();
        res.json(file);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @desc    Permanently delete file
// @route   DELETE /api/files/:id/permanent
// @access  Private
const permanentDelete = async (req, res) => {
    try {
        const file = await FileItem.findOne({ _id: req.params.id, owner: req.user._id });
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Delete from disk
        const filePath = path.join(UPLOAD_DIR, file.storagePath);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        await file.deleteOne();
        res.json({ message: 'File permanently deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
    uploadMiddleware,
    uploadFile, listFiles, downloadFile, updateFile, deleteFile,
    getStarred, getRecent, getTrash, restoreFile, permanentDelete
};
