const express = require('express');
const { protect } = require('../middlewares/auth');
const {
    uploadFile, uploadMiddleware, listFiles, downloadFile, updateFile, deleteFile,
    getStarred, getRecent, getTrash, restoreFile, permanentDelete
} = require('../controllers/fileController');

const router = express.Router();

// IMPORTANT: Specific routes before parameterized ones
router.get('/starred', protect, getStarred);
router.get('/recent', protect, getRecent);
router.get('/trash', protect, getTrash);

router.post('/upload', protect, uploadMiddleware, uploadFile);
router.get('/', protect, listFiles);
router.get('/:id/download', protect, downloadFile);
router.patch('/:id', protect, updateFile);
router.delete('/:id/permanent', protect, permanentDelete);
router.post('/:id/restore', protect, restoreFile);
router.delete('/:id', protect, deleteFile);

module.exports = router;
