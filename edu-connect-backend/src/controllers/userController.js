const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate('friends', 'name email avatar role bio');

        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Search users by name or email
// @route   GET /api/users/search?q=
// @access  Private
const searchUsers = async (req, res) => {
    try {
        const keyword = req.query.q ? {
            $or: [
                { name: { $regex: req.query.q, $options: 'i' } },
                { email: { $regex: req.query.q, $options: 'i' } }
            ]
        } : {};

        const users = await User.find({ ...keyword, _id: { $ne: req.user._id } }).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Send Friend Request
// @route   POST /api/users/friends/request
// @access  Private
const sendFriendRequest = async (req, res) => {
    const { receiverId } = req.body;
    try {
        if (req.user._id.toString() === receiverId) {
            return res.status(400).json({ message: "Cannot send request to yourself" });
        }

        const existingRequest = await FriendRequest.findOne({
            senderId: req.user._id,
            receiverId
        });

        if (existingRequest) {
            return res.status(400).json({ message: "Request already sent" });
        }

        const request = await FriendRequest.create({
            senderId: req.user._id,
            receiverId
        });

        res.status(201).json(request);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Accept Friend Request
// @route   POST /api/users/friends/accept
// @access  Private
const acceptFriendRequest = async (req, res) => {
    const { requestId } = req.body;
    try {
        const request = await FriendRequest.findById(requestId);

        if (!request || request.receiverId.toString() !== req.user._id.toString()) {
            return res.status(404).json({ message: "Request not found" });
        }

        request.status = 'accepted';
        await request.save();

        // Add to friends list for both users
        await User.findByIdAndUpdate(request.senderId, { $addToSet: { friends: request.receiverId } });
        await User.findByIdAndUpdate(request.receiverId, { $addToSet: { friends: request.senderId } });

        res.json({ message: "Friend request accepted" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get external user profile by ID
// @route   GET /api/users/profile/:id
// @access  Private
const getExternalProfile = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('friends', 'name avatar role');
        
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Check friend status
        let friendStatus = 'none'; // none, pending_sent, pending_received, friends
        
        if (req.user._id.toString() === user._id.toString()) {
            friendStatus = 'self';
        } else if (req.user.friends.includes(user._id)) {
            friendStatus = 'friends';
        } else {
            const request = await FriendRequest.findOne({
                $or: [
                    { senderId: req.user._id, receiverId: user._id, status: 'pending' },
                    { senderId: user._id, receiverId: req.user._id, status: 'pending' }
                ]
            });
            
            if (request) {
                friendStatus = request.senderId.toString() === req.user._id.toString() ? 'pending_sent' : 'pending_received';
            }
        }

        res.json({ user, friendStatus });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = { getUserProfile, searchUsers, sendFriendRequest, acceptFriendRequest, getExternalProfile };
