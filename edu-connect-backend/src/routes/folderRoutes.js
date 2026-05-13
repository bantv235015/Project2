const express = require('express');
const { listFolders, getBreadcrumb, createFolder, updateFolder, deleteFolder } = require('../controllers/folderController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/', protect, listFolders);
router.get('/:id/breadcrumb', protect, getBreadcrumb);
router.post('/', protect, createFolder);
router.patch('/:id', protect, updateFolder);
router.delete('/:id', protect, deleteFolder);

module.exports = router;
