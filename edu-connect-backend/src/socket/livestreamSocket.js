const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mediasoupService = require('../services/mediasoupService');

const getTokenFromSocket = (socket) => {
    const authToken = socket.handshake.auth?.token;
    if (authToken) return authToken;

    const header = socket.handshake.headers?.authorization;
    if (header && header.startsWith('Bearer ')) {
        return header.split(' ')[1];
    }

    return null;
};

const reply = (callback, payload) => {
    if (typeof callback === 'function') callback(payload);
};

const replyError = (callback, error) => {
    reply(callback, {
        ok: false,
        message: error.message || 'Livestream error',
    });
};

const emitRoomState = (namespace, roomId) => {
    namespace.to(roomId).emit('livestream:state', mediasoupService.getRoomStatus(roomId));
    namespace.emit('livestream:list', mediasoupService.getActiveStreams());
};

const emitQuizStatsToHost = (namespace, roomId) => {
    const hostSocketId = mediasoupService.getHostSocketId(roomId);
    if (!hostSocketId) return;

    namespace.to(hostSocketId).emit('livestream:quizStats', mediasoupService.getQuizStats(roomId));
};

const emitQuizState = (namespace, roomId) => {
    namespace.to(roomId).emit('livestream:quiz', mediasoupService.getPublicQuiz(roomId));
    emitQuizStatsToHost(namespace, roomId);
    emitRoomState(namespace, roomId);
};

const getSocketRoomId = (socket, roomId) => (
    roomId || socket.data.livestreamRoomId || mediasoupService.DEFAULT_ROOM_ID
);

const authenticateLivestreamSocket = async (socket, next) => {
    try {
        const token = getTokenFromSocket(socket);
        if (!token) return next(new Error('Authentication token is required'));

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (!user) return next(new Error('User not found'));

        socket.user = user;
        next();
    } catch (error) {
        next(new Error('Authentication failed'));
    }
};

const cleanupSocketPeer = (namespace, socket) => {
    const roomId = socket.data.livestreamRoomId;
    if (!roomId) return;

    const result = mediasoupService.removePeer(roomId, socket.id);
    socket.data.livestreamRoomId = null;

    if (result.roomClosed) {
        namespace.to(roomId).emit('livestream:ended', { roomId });
        namespace.emit('livestream:list', mediasoupService.getActiveStreams());
        namespace.in(roomId).socketsLeave(roomId);
        return;
    }

    result.closedProducerIds.forEach((producerId) => {
        namespace.to(roomId).emit('livestream:producerClosed', { producerId });
    });
    emitRoomState(namespace, roomId);
};

const registerLivestreamSocket = (io) => {
    const namespace = io.of('/livestream');

    namespace.use(authenticateLivestreamSocket);

    namespace.on('connection', (socket) => {
        console.log(`Livestream socket connected: ${socket.id}`);

        socket.on('livestream:getStatus', (_payload, callback) => {
            reply(callback, {
                ok: true,
                streams: mediasoupService.getActiveStreams(),
            });
        });

        socket.on('livestream:start', async (payload = {}, callback) => {
            try {
                if (socket.user.role !== 'teacher') {
                    throw new Error('Only teachers can start livestreams');
                }

                const room = await mediasoupService.startRoom(
                    payload.roomId,
                    socket.user,
                    payload.title || 'Live class'
                );

                mediasoupService.addPeer(room.id, socket.id, socket.user, 'host');
                socket.data.livestreamRoomId = room.id;
                socket.join(room.id);

                reply(callback, {
                    ok: true,
                    roomId: room.id,
                    routerRtpCapabilities: room.router.rtpCapabilities,
                    state: mediasoupService.getRoomStatus(room.id),
                    quiz: mediasoupService.getQuizForSocket(room.id, socket.id),
                    quizStats: mediasoupService.getQuizStats(room.id),
                });

                emitRoomState(namespace, room.id);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:join', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const room = mediasoupService.getRoomOrThrow(roomId);

                mediasoupService.addPeer(room.id, socket.id, socket.user, 'viewer');
                socket.data.livestreamRoomId = room.id;
                socket.join(room.id);

                reply(callback, {
                    ok: true,
                    roomId: room.id,
                    routerRtpCapabilities: room.router.rtpCapabilities,
                    producers: mediasoupService.getProducerList(room.id),
                    state: mediasoupService.getRoomStatus(room.id),
                    quiz: mediasoupService.getQuizForSocket(room.id, socket.id),
                });

                emitRoomState(namespace, room.id);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:createTransport', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const transportOptions = await mediasoupService.createWebRtcTransport(
                    roomId,
                    socket.id,
                    payload.direction || 'recv'
                );

                reply(callback, {
                    ok: true,
                    transportOptions,
                });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:connectTransport', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                await mediasoupService.connectTransport(
                    roomId,
                    socket.id,
                    payload.transportId,
                    payload.dtlsParameters
                );

                reply(callback, { ok: true });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:produce', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const producer = await mediasoupService.produce(
                    roomId,
                    socket.id,
                    payload.transportId,
                    payload.kind,
                    payload.rtpParameters,
                    payload.appData
                );

                reply(callback, {
                    ok: true,
                    id: producer.id,
                    producer,
                });

                socket.to(roomId).emit('livestream:newProducer', producer);
                emitRoomState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:consume', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const consumer = await mediasoupService.consume(
                    roomId,
                    socket.id,
                    payload.transportId,
                    payload.producerId,
                    payload.rtpCapabilities
                );

                reply(callback, {
                    ok: true,
                    consumer,
                });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:resumeConsumer', async (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                await mediasoupService.resumeConsumer(roomId, socket.id, payload.consumerId);
                reply(callback, { ok: true });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:closeProducer', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const producer = mediasoupService.closeProducer(roomId, socket.id, payload.producerId);

                reply(callback, {
                    ok: true,
                    producer,
                });

                namespace.to(roomId).emit('livestream:producerClosed', { producerId: payload.producerId });
                emitRoomState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:chat', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                mediasoupService.getRoomOrThrow(roomId);

                const content = (payload.content || '').trim();
                if (!content) throw new Error('Message cannot be empty');

                const message = {
                    id: `${Date.now()}-${socket.id}`,
                    roomId,
                    content,
                    sender: {
                        id: socket.user._id.toString(),
                        name: socket.user.name,
                        role: socket.user.role,
                    },
                    createdAt: new Date().toISOString(),
                };

                namespace.to(roomId).emit('livestream:chat', message);
                reply(callback, { ok: true, message });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:raiseHand', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const raised = mediasoupService.setHandRaised(roomId, socket.id, payload.raised);

                reply(callback, { ok: true, raised });
                emitRoomState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:quizPublish', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const quiz = mediasoupService.publishQuiz(
                    roomId,
                    socket.id,
                    payload.rawText,
                    payload.title || 'Live quiz'
                );
                const quizStats = mediasoupService.getQuizStats(roomId);

                reply(callback, {
                    ok: true,
                    quiz,
                    quizStats,
                });

                emitQuizState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:quizAnswer', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const quiz = mediasoupService.submitQuizAnswer(
                    roomId,
                    socket.id,
                    payload.questionId,
                    payload.optionId
                );

                reply(callback, {
                    ok: true,
                    quiz,
                });

                socket.emit('livestream:quiz', quiz);
                emitQuizStatsToHost(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:quizClose', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                const quiz = mediasoupService.closeQuiz(roomId, socket.id);
                const quizStats = mediasoupService.getQuizStats(roomId);

                reply(callback, {
                    ok: true,
                    quiz,
                    quizStats,
                });

                emitQuizState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:quizClear', (payload = {}, callback) => {
            try {
                const roomId = getSocketRoomId(socket, payload.roomId);
                mediasoupService.clearQuiz(roomId, socket.id);

                reply(callback, {
                    ok: true,
                    quiz: null,
                    quizStats: null,
                });

                emitQuizState(namespace, roomId);
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('livestream:leave', (_payload = {}, callback) => {
            cleanupSocketPeer(namespace, socket);
            reply(callback, { ok: true });
        });

        socket.on('livestream:end', (_payload = {}, callback) => {
            try {
                const roomId = socket.data.livestreamRoomId;
                const status = mediasoupService.getRoomStatus(roomId);

                if (!roomId || !status.active || status.host?.id !== socket.user._id.toString()) {
                    throw new Error('Only the host can end this livestream');
                }

                mediasoupService.closeRoom(roomId);
                namespace.to(roomId).emit('livestream:ended', { roomId });
                namespace.emit('livestream:list', mediasoupService.getActiveStreams());
                namespace.in(roomId).socketsLeave(roomId);
                socket.data.livestreamRoomId = null;

                reply(callback, { ok: true });
            } catch (error) {
                replyError(callback, error);
            }
        });

        socket.on('disconnect', () => {
            cleanupSocketPeer(namespace, socket);
            console.log(`Livestream socket disconnected: ${socket.id}`);
        });
    });
};

module.exports = { registerLivestreamSocket };
