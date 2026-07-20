const Group = require('../models/Group');
const Post = require('../models/Post');
const { isGroupMember, requireGroupMember } = require('../utils/groupAccess');

const normalizeMemberIds = (memberIds, ownerId) => {
    const ids = Array.isArray(memberIds) ? memberIds : [];
    return [...new Set([ownerId.toString(), ...ids.map((id) => id.toString())])];
};

// @desc    Get groups joined by current user
// @route   GET /api/groups
// @access  Private
const getMyGroups = async (req, res) => {
    try {
        const groups = await Group.find({
            $or: [
                { owner: req.user._id },
                { members: req.user._id }
            ]
        })
            .populate('members', 'name avatar role')
            .populate('owner', 'name avatar role')
            .sort({ updatedAt: -1 });

        res.json(groups);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get one group
// @route   GET /api/groups/:id
// @access  Private, group members only
const getGroupById = async (req, res) => {
    try {
        const group = await Group.findById(req.params.id)
            .populate('members', 'name avatar role')
            .populate('owner', 'name avatar role');

        if (!group || !isGroupMember(group, req.user._id)) {
            return res.status(404).json({ message: 'Group not found' });
        }

        const postCount = await Post.countDocuments({ groupId: group._id });
        res.json({ ...group.toJSON(), postCount });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a group
// @route   POST /api/groups
// @access  Private
const createGroup = async (req, res) => {
    try {
        const { name, avatar = '', coverImage = '', members = [], description = '' } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({ message: 'Group name is required' });
        }

        const group = await Group.create({
            name: name.trim(),
            avatar,
            coverImage,
            description,
            owner: req.user._id,
            members: normalizeMemberIds(members, req.user._id)
        });

        await group.populate('members', 'name avatar role');
        await group.populate('owner', 'name avatar role');
        res.status(201).json(group);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add a member to a group
// @route   POST /api/groups/:id/members
// @access  Private, group members only
const addGroupMember = async (req, res) => {
    try {
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ message: 'User id is required' });

        const group = await requireGroupMember(req.params.id, req.user._id);
        group.members.addToSet(userId);
        await group.save();

        await group.populate('members', 'name avatar role');
        await group.populate('owner', 'name avatar role');
        res.json(group);
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

// @desc    Update group profile
// @route   PATCH /api/groups/:id
// @access  Private, owner only
const updateGroup = async (req, res) => {
    try {
        const group = await Group.findById(req.params.id);
        if (!group || group.owner.toString() !== req.user._id.toString()) {
            return res.status(404).json({ message: 'Group not found' });
        }

        const { name, avatar, coverImage, description } = req.body;
        if (name !== undefined) group.name = name.trim();
        if (avatar !== undefined) group.avatar = avatar;
        if (coverImage !== undefined) group.coverImage = coverImage;
        if (description !== undefined) group.description = description;

        await group.save();
        await group.populate('members', 'name avatar role');
        await group.populate('owner', 'name avatar role');
        res.json(group);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getMyGroups, getGroupById, createGroup, addGroupMember, updateGroup };
