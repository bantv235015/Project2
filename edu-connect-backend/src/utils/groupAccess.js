const Group = require('../models/Group');

const getId = (value) => (value?._id || value)?.toString();

const isGroupMember = (group, userId) => {
    const currentUserId = getId(userId);
    if (!group || !currentUserId) return false;

    if (getId(group.owner) === currentUserId) return true;
    return (group.members || []).some((member) => getId(member) === currentUserId);
};

const getAccessibleGroupIds = async (userId) => {
    const groups = await Group.find({
        $or: [
            { owner: userId },
            { members: userId }
        ]
    }).select('_id');

    return groups.map((group) => group._id);
};

const requireGroupMember = async (groupId, userId) => {
    if (!groupId) return null;

    const group = await Group.findById(groupId);
    const error = new Error('You are not a member of this group');
    error.statusCode = 403;

    if (!group || !isGroupMember(group, userId)) {
        throw error;
    }

    return group;
};

module.exports = { getAccessibleGroupIds, isGroupMember, requireGroupMember };
