const path = require('path');
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./config/db');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const docRoutes = require('./routes/docRoutes');
const chatRoutes = require('./routes/chatRoutes');
const folderRoutes = require('./routes/folderRoutes');
const fileRoutes = require('./routes/fileRoutes');
const shareRoutes = require('./routes/shareRoutes');
const livestreamRoutes = require('./routes/livestreamRoutes');
const groupRoutes = require('./routes/groupRoutes');
const { registerLivestreamSocket } = require('./socket/livestreamSocket');
const Message = require('./models/Message');
const Conversation = require('./models/Conversation');

// Initialize App
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PATCH', 'DELETE']
    }
});

// Connect Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Inject socket.io instance into every request (used by controllers for realtime emit)
app.use((req, _res, next) => { req.io = io; next(); });

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/documents', docRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/folders', folderRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/share', shareRoutes);
app.use('/api/livestream', livestreamRoutes);
app.use('/api/groups', groupRoutes);

// Base route
app.get('/', (req, res) => {
    res.send('EduConnect API v2 is running...');
});

registerLivestreamSocket(io);

// Socket.IO Setup (Chat & WebRTC Signaling)
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join a personal room (using userId) for direct events (like incoming call)
    socket.on('join_user', (userId) => {
        socket.join(userId);
        console.log(`Socket ${socket.id} joined personal room ${userId}`);
    });

    // Chat: Join a conversation room
    socket.on('join_conversation', (conversationId) => {
        socket.join(conversationId);
        console.log(`Socket ${socket.id} joined conversation: ${conversationId}`);
    });

    // Chat: Handle sending message
    socket.on('send_message', async (data) => {
        const { conversationId, senderId, senderName, receiverId, content, type } = data;
        
        try {
            let messageObj = {
                conversationId,
                senderId,
                senderName,
                receiverId,
                content,
                type: type || 'text',
                createdAt: new Date().toISOString()
            };

            // Save message to DB
            const newMessage = new Message(messageObj);
            await newMessage.save();
            messageObj = newMessage;

            // Update Conversation lastMessage
            if (conversationId && conversationId !== 'global_room') {
                // When receiving a message, mark as unread for the receiver and clear deletedBy so it reappears
                // We add BOTH receiver and sender to unread, wait, no, just the receiver.
                // But for a group chat we would add all other participants.
                // Since our conversations are 1-to-1 mostly, let's just use $addToSet for receiver.
                // If it's a global_room we don't track unread.
                await Conversation.findByIdAndUpdate(conversationId, {
                    lastMessage: newMessage._id,
                    $addToSet: { unreadBy: receiverId },
                    $set: { deletedBy: [] } // Clear deleted state for everyone if a new message comes
                });
            }

            // Emit to conversation room
            io.to(conversationId).emit('receive_message', messageObj);
            
            // Also emit to receiver's personal room if they haven't joined the conversation room yet
            if (receiverId) {
                io.to(receiverId.toString()).emit('receive_message', messageObj);
            }
        } catch (error) {
            console.error('Error saving message:', error);
        }
    });

    // =======================================================
    // WebRTC Signaling (NO media passes through this server)
    // All events are routed to the target user's personal room
    // =======================================================

    // Step 1 – Caller creates offer and sends it
    socket.on('initiate_call', ({ targetUserId, offer, callerId, callerName, callType }) => {
        io.to(targetUserId).emit('incoming_call', {
            offer,
            callerId,
            callerName,
            callType   // 'audio' | 'video'
        });
    });

    // Step 2 – Receiver accepts and sends back its answer
    socket.on('answer_call', ({ callerId, answer }) => {
        io.to(callerId).emit('call_answered', { answer });
    });

    // Step 3 – Both sides exchange ICE candidates as they are discovered
    socket.on('ice_candidate', ({ targetUserId, candidate }) => {
        io.to(targetUserId).emit('ice_candidate', { candidate });
    });

    // Extras – Reject / End / Timeout
    socket.on('reject_call', ({ callerId }) => {
        io.to(callerId).emit('call_rejected');
    });

    socket.on('end_call', ({ targetUserId }) => {
        io.to(targetUserId).emit('call_ended');
    });

    socket.on('disconnect', () => {
        console.log('User Disconnected', socket.id);
    });
});

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
