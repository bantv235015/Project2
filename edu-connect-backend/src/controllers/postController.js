const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { getAccessibleGroupIds, requireGroupMember } = require('../utils/groupAccess');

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
    limits: { fileSize: 100 * 1024 * 1024 }
});

const uploadPostAttachments = upload.array('attachments', 10);

const buildPostAttachments = (files = []) => files.map((file) => ({
    name: file.originalname,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    storagePath: file.filename,
    url: `/uploads/${file.filename}`,
    type: file.mimetype.startsWith('image/') ? 'image' : 'file'
}));

// @desc    Get all posts (Feed)
// @route   GET /api/posts
// @access  Private
const getPosts = async (req, res) => {
    try {
        const { groupId } = req.query;
        let filter;

        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
            filter = { groupId };
        } else {
            const accessibleGroupIds = await getAccessibleGroupIds(req.user._id);
            filter = {
                $or: [
                    { groupId: null },
                    { groupId: { $exists: false } },
                    { groupId: { $in: accessibleGroupIds } }
                ]
            };
        }

        const posts = await Post.find(filter)
            .populate('authorId', 'name avatar role')
            .populate('groupId', 'name avatar coverImage')
            .populate({
                path: 'comments',
                populate: { path: 'userId', select: 'name avatar' }
            })
            .sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res) => {
    const { title, content, fileUrl, groupId } = req.body;
    const attachments = buildPostAttachments(req.files);
    const trimmedTitle = title?.trim();
    const trimmedContent = content?.trim();

    if (!trimmedTitle && !trimmedContent && attachments.length === 0 && !fileUrl) {
        return res.status(400).json({ message: 'Post content or attachment is required' });
    }

    try {
        if (groupId) {
            await requireGroupMember(groupId, req.user._id);
        }

        const post = new Post({
            title: trimmedTitle || trimmedContent?.slice(0, 80) || 'Shared attachments',
            content: trimmedContent || '',
            fileUrl,
            attachments,
            authorId: req.user._id,
            groupId: groupId || null
        });

        const createdPost = await post.save();
        await createdPost.populate('authorId', 'name avatar role');
        await createdPost.populate('groupId', 'name avatar coverImage');
        res.status(201).json(createdPost);
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

// @desc    Like a post
// @route   POST /api/posts/:id/like
// @access  Private
const likePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        await requireGroupMember(post.groupId, req.user._id);

        const isLiked = post.likes.includes(req.user._id);

        if (isLiked) {
            post.likes = post.likes.filter(userId => userId.toString() !== req.user._id.toString());
        } else {
            post.likes.push(req.user._id);
        }

        await post.save();
        res.json({ likes: post.likes });
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

// @desc    Comment on a post
// @route   POST /api/posts/:id/comment
// @access  Private
const commentOnPost = async (req, res) => {
    const { content } = req.body;

    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        await requireGroupMember(post.groupId, req.user._id);

        const comment = new Comment({
            userId: req.user._id,
            postId: post._id,
            content
        });

        await comment.save();
        res.status(201).json(comment);
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

module.exports = { getPosts, createPost, likePost, commentOnPost, uploadPostAttachments };
