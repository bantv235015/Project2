const Document = require('../models/Document');

// @desc    Get all documents (Feed)
// @route   GET /api/documents
// @access  Private
const getDocuments = async (req, res) => {
    try {
        const documents = await Document.find()
            .populate('author', 'name avatar role')
            .sort({ createdAt: -1 });
        res.json(documents);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upload a new document
// @route   POST /api/documents
// @access  Private (Teacher and Student)
const createDocument = async (req, res) => {
    const { title, url, fileType, size } = req.body;

    try {
        const document = new Document({
            title,
            url,
            fileType,
            size,
            author: req.user._id
        });

        const createdDocument = await document.save();
        res.status(201).json(createdDocument);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Like a document
// @route   POST /api/documents/:id/like
// @access  Private
const likeDocument = async (req, res) => {
    try {
        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({ message: 'Document not found' });
        }

        const isLiked = document.likes.includes(req.user._id);

        if (isLiked) {
            // Unlike
            document.likes = document.likes.filter(userId => userId.toString() !== req.user._id.toString());
        } else {
            // Like
            document.likes.push(req.user._id);
        }

        await document.save();
        res.json({ likes: document.likes.length });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Comment on a document
// @route   POST /api/documents/:id/comment
// @access  Private
const commentOnDocument = async (req, res) => {
    const { content } = req.body;

    try {
        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({ message: 'Document not found' });
        }

        const comment = {
            user: req.user._id,
            content
        };

        document.comments.push(comment);
        await document.save();

        res.status(201).json(document.comments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getDocuments, createDocument, likeDocument, commentOnDocument };
