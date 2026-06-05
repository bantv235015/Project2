const mediasoup = require('mediasoup');

const DEFAULT_ROOM_ID = 'main';

const mediaCodecs = [
    {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2,
    },
    {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
        parameters: {
            'x-google-start-bitrate': 1000,
        },
    },
];

const serializeUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    role: user.role,
    avatar: user.avatar || '',
});

const debugLivestream = (...args) => {
    if (process.env.LIVESTREAM_DEBUG === 'false') return;
    console.log('[livestream]', ...args);
};

const LIVE_QUIZ_OPTION_IDS = ['A', 'B', 'C', 'D'];
const MAX_LIVE_QUIZ_QUESTIONS = 100;

const cleanQuizOptionText = (line, optionId) => {
    const withoutLabel = line.replace(new RegExp(`^${optionId}\\s*[\\.)\\-:]?\\s*`, 'i'), '').trim();
    return (withoutLabel || optionId).slice(0, 500);
};

const parseLiveQuizText = (rawText = '') => {
    const lines = rawText
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    if (!lines.length) throw new Error('Quiz content is required');

    const questions = [];
    let currentQuestion = null;

    const pushCurrentQuestion = () => {
        if (!currentQuestion) return;

        if (!currentQuestion.text) {
            throw new Error(`Question ${currentQuestion.sourceNumber} is missing content`);
        }

        if (currentQuestion.options.length !== LIVE_QUIZ_OPTION_IDS.length) {
            throw new Error(`Question ${currentQuestion.sourceNumber} must have 4 options`);
        }

        questions.push({
            id: `q${questions.length + 1}`,
            order: questions.length + 1,
            text: currentQuestion.text.slice(0, 1000),
            options: currentQuestion.options,
        });
    };

    lines.forEach((line) => {
        const questionMatch = line.match(/^(\d+)\s*[\.)]\s*(.+)$/);

        if (questionMatch) {
            pushCurrentQuestion();
            currentQuestion = {
                sourceNumber: questionMatch[1],
                text: questionMatch[2].trim(),
                options: [],
            };
            return;
        }

        if (!currentQuestion) {
            throw new Error('Quiz must start with a numbered question');
        }

        if (currentQuestion.options.length < LIVE_QUIZ_OPTION_IDS.length) {
            const optionId = LIVE_QUIZ_OPTION_IDS[currentQuestion.options.length];
            currentQuestion.options.push({
                id: optionId,
                text: cleanQuizOptionText(line, optionId),
            });
            return;
        }

        currentQuestion.text = `${currentQuestion.text} ${line}`.trim();
    });

    pushCurrentQuestion();

    if (!questions.length) throw new Error('Quiz must contain at least one question');
    if (questions.length > MAX_LIVE_QUIZ_QUESTIONS) {
        throw new Error(`Quiz cannot exceed ${MAX_LIVE_QUIZ_QUESTIONS} questions`);
    }

    return questions;
};

class MediasoupService {
    constructor() {
        this.worker = null;
        this.workerPromise = null;
        this.rooms = new Map();
    }

    normalizeRoomId(roomId) {
        return (roomId || DEFAULT_ROOM_ID).toString();
    }

    async ensureWorker() {
        if (this.worker) return this.worker;
        if (this.workerPromise) return this.workerPromise;

        this.workerPromise = mediasoup.createWorker({
            rtcMinPort: Number(process.env.MEDIASOUP_MIN_PORT) || 40000,
            rtcMaxPort: Number(process.env.MEDIASOUP_MAX_PORT) || 49999,
        });

        try {
        this.worker = await this.workerPromise;
        } catch (error) {
            this.workerPromise = null;
            throw error;
        }
        this.workerPromise = null;

        this.worker.on('died', () => {
            console.error('mediasoup worker died, shutting down in 2 seconds');
            setTimeout(() => process.exit(1), 2000);
        });

        debugLivestream('mediasoup worker ready', {
            pid: this.worker.pid,
            rtcMinPort: Number(process.env.MEDIASOUP_MIN_PORT) || 40000,
            rtcMaxPort: Number(process.env.MEDIASOUP_MAX_PORT) || 49999,
        });

        return this.worker;
    }

    async startRoom(roomId, hostUser, title = 'Live class') {
        const id = this.normalizeRoomId(roomId);
        const existingRoom = this.rooms.get(id);

        if (existingRoom && !existingRoom.closed) {
            if (existingRoom.host.id !== hostUser._id.toString()) {
                throw new Error('This livestream room is already hosted by another user');
            }
            return existingRoom;
        }

        const worker = await this.ensureWorker();
        const router = await worker.createRouter({ mediaCodecs });
        const room = {
            id,
            title,
            router,
            host: serializeUser(hostUser),
            peers: new Map(),
            producers: new Map(),
            quiz: null,
            startedAt: new Date().toISOString(),
            closed: false,
        };

        this.rooms.set(id, room);
        debugLivestream('room started', {
            roomId: room.id,
            host: room.host,
            title: room.title,
        });
        return room;
    }

    getRoom(roomId) {
        const id = this.normalizeRoomId(roomId);
        const room = this.rooms.get(id);
        if (!room || room.closed) return null;
        return room;
    }

    getRoomOrThrow(roomId) {
        const room = this.getRoom(roomId);
        if (!room) throw new Error('Livestream room is not active');
        return room;
    }

    addPeer(roomId, socketId, user, role) {
        const room = this.getRoomOrThrow(roomId);
        const existingPeer = room.peers.get(socketId);
        if (existingPeer) return existingPeer;

        const peer = {
            socketId,
            role,
            user: serializeUser(user),
            handRaised: false,
            transports: new Map(),
            producers: new Map(),
            consumers: new Map(),
        };

        room.peers.set(socketId, peer);
        debugLivestream('peer joined', {
            roomId: room.id,
            socketId,
            role,
            user: peer.user,
            peers: room.peers.size,
        });
        return peer;
    }

    getPeer(room, socketId) {
        const peer = room.peers.get(socketId);
        if (!peer) throw new Error('Peer has not joined this livestream room');
        return peer;
    }

    getHostPeer(room) {
        return Array.from(room.peers.values()).find((peer) => peer.role === 'host') || null;
    }

    assertHostPeer(room, socketId) {
        const peer = this.getPeer(room, socketId);
        if (peer.role !== 'host') throw new Error('Only the host can manage live quiz');
        return peer;
    }

    getRouterRtpCapabilities(roomId) {
        return this.getRoomOrThrow(roomId).router.rtpCapabilities;
    }

    async createWebRtcTransport(roomId, socketId, direction) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const listenIp = {
            ip: process.env.MEDIASOUP_LISTEN_IP || '0.0.0.0',
            announcedIp: process.env.MEDIASOUP_ANNOUNCED_IP || '127.0.0.1',
        };

        const transport = await room.router.createWebRtcTransport({
            listenIps: [listenIp],
            enableUdp: true,
            enableTcp: true,
            preferUdp: true,
            initialAvailableOutgoingBitrate: 1000000,
            appData: { socketId, direction },
        });

        transport.on('dtlsstatechange', (dtlsState) => {
            debugLivestream('transport dtls state', {
                roomId,
                socketId,
                transportId: transport.id,
                direction,
                dtlsState,
            });
            if (dtlsState === 'closed') {
                if (!transport.closed) transport.close();
            }
        });

        transport.on('icestatechange', (iceState) => {
            debugLivestream('transport ice state', {
                roomId,
                socketId,
                transportId: transport.id,
                direction,
                iceState,
            });
        });

        transport.observer.on('close', () => {
            peer.transports.delete(transport.id);
            debugLivestream('transport closed', {
                roomId,
                socketId,
                transportId: transport.id,
                direction,
            });
        });

        peer.transports.set(transport.id, transport);

        debugLivestream('transport created', {
            roomId,
            socketId,
            role: peer.role,
            direction,
            transportId: transport.id,
            listenIp,
            iceCandidates: transport.iceCandidates.map((candidate) => ({
                protocol: candidate.protocol,
                ip: candidate.ip || candidate.address,
                port: candidate.port,
                type: candidate.type,
            })),
        });

        return {
            id: transport.id,
            iceParameters: transport.iceParameters,
            iceCandidates: transport.iceCandidates,
            dtlsParameters: transport.dtlsParameters,
        };
    }

    async connectTransport(roomId, socketId, transportId, dtlsParameters) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const transport = peer.transports.get(transportId);

        if (!transport) throw new Error('Transport not found');
        await transport.connect({ dtlsParameters });
        debugLivestream('transport connected', {
            roomId,
            socketId,
            transportId,
            role: peer.role,
        });
    }

    async produce(roomId, socketId, transportId, kind, rtpParameters, appData = {}) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const transport = peer.transports.get(transportId);

        if (!transport) throw new Error('Transport not found');
        if (peer.role !== 'host') throw new Error('Only the host can produce livestream media');

        const producer = await transport.produce({
            kind,
            rtpParameters,
            appData: {
                source: appData.source || (kind === 'audio' ? 'microphone' : 'camera'),
            },
        });

        producer.on('transportclose', () => {
            room.producers.delete(producer.id);
            peer.producers.delete(producer.id);
            debugLivestream('producer transport closed', {
                roomId,
                socketId,
                producerId: producer.id,
                kind,
                source: producer.appData.source,
            });
        });

        producer.on('score', (score) => {
            debugLivestream('producer score', {
                roomId,
                socketId,
                producerId: producer.id,
                kind,
                source: producer.appData.source,
                score,
            });
        });

        producer.observer.on('close', () => {
            room.producers.delete(producer.id);
            peer.producers.delete(producer.id);
            debugLivestream('producer closed', {
                roomId,
                socketId,
                producerId: producer.id,
                kind,
                source: producer.appData.source,
            });
        });

        peer.producers.set(producer.id, producer);
        room.producers.set(producer.id, {
            producer,
            socketId,
            user: peer.user,
            kind,
            source: producer.appData.source,
        });

        debugLivestream('producer created', {
            roomId,
            socketId,
            producerId: producer.id,
            kind,
            source: producer.appData.source,
            producerCount: room.producers.size,
        });

        return this.getProducerInfo(room, producer.id);
    }

    async consume(roomId, socketId, transportId, producerId, rtpCapabilities) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const transport = peer.transports.get(transportId);
        const producerEntry = room.producers.get(producerId);

        if (!transport) throw new Error('Transport not found');
        if (!producerEntry) throw new Error('Producer not found');
        if (!room.router.canConsume({ producerId, rtpCapabilities })) {
            throw new Error('Client cannot consume this producer');
        }

        const consumer = await transport.consume({
            producerId,
            rtpCapabilities,
            paused: true,
            appData: {
                source: producerEntry.source,
                producerSocketId: producerEntry.socketId,
            },
        });

        consumer.on('transportclose', () => {
            peer.consumers.delete(consumer.id);
            debugLivestream('consumer transport closed', {
                roomId,
                socketId,
                consumerId: consumer.id,
                producerId,
            });
        });

        consumer.on('producerclose', () => {
            peer.consumers.delete(consumer.id);
            debugLivestream('consumer producer closed', {
                roomId,
                socketId,
                consumerId: consumer.id,
                producerId,
            });
        });

        consumer.on('score', (score) => {
            debugLivestream('consumer score', {
                roomId,
                socketId,
                consumerId: consumer.id,
                producerId,
                kind: consumer.kind,
                source: producerEntry.source,
                score,
            });
        });

        consumer.observer.on('close', () => {
            peer.consumers.delete(consumer.id);
            debugLivestream('consumer closed', {
                roomId,
                socketId,
                consumerId: consumer.id,
                producerId,
            });
        });

        peer.consumers.set(consumer.id, consumer);

        debugLivestream('consumer created', {
            roomId,
            socketId,
            consumerId: consumer.id,
            producerId,
            kind: consumer.kind,
            source: producerEntry.source,
            paused: consumer.paused,
            producerPaused: consumer.producerPaused,
        });

        return {
            id: consumer.id,
            producerId,
            kind: consumer.kind,
            rtpParameters: consumer.rtpParameters,
            type: consumer.type,
            producerPaused: consumer.producerPaused,
            source: producerEntry.source,
            producerUser: producerEntry.user,
        };
    }

    async resumeConsumer(roomId, socketId, consumerId) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const consumer = peer.consumers.get(consumerId);

        if (!consumer) throw new Error('Consumer not found');
        await consumer.resume();
        debugLivestream('consumer resumed', {
            roomId,
            socketId,
            consumerId,
            producerId: consumer.producerId,
            kind: consumer.kind,
            paused: consumer.paused,
        });
    }

    closeProducer(roomId, socketId, producerId) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        const producer = peer.producers.get(producerId);

        if (!producer) throw new Error('Producer not found');
        const info = this.getProducerInfo(room, producerId);
        if (!producer.closed) producer.close();
        room.producers.delete(producerId);
        peer.producers.delete(producerId);
        debugLivestream('producer close requested', {
            roomId,
            socketId,
            producerId,
        });
        return info;
    }

    removePeer(roomId, socketId) {
        const room = this.getRoom(roomId);
        if (!room) return { roomClosed: false, closedProducerIds: [] };

        const peer = room.peers.get(socketId);
        if (!peer) return { roomClosed: false, closedProducerIds: [] };

        const isHost = peer.role === 'host';
        const closedProducerIds = Array.from(peer.producers.keys());

        peer.consumers.forEach((consumer) => {
            if (!consumer.closed) consumer.close();
        });
        peer.transports.forEach((transport) => {
            if (!transport.closed) transport.close();
        });
        closedProducerIds.forEach((producerId) => room.producers.delete(producerId));
        room.peers.delete(socketId);
        debugLivestream('peer removed', {
            roomId,
            socketId,
            role: peer.role,
            roomClosed: isHost,
            closedProducerIds,
            remainingPeers: room.peers.size,
        });

        if (isHost) {
            this.closeRoom(room.id);
            return { roomClosed: true, closedProducerIds };
        }

        return { roomClosed: false, closedProducerIds };
    }

    closeRoom(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return null;

        room.closed = true;

        room.peers.forEach((peer) => {
            peer.consumers.forEach((consumer) => {
                if (!consumer.closed) consumer.close();
            });
            peer.transports.forEach((transport) => {
                if (!transport.closed) transport.close();
            });
        });

        if (!room.router.closed) room.router.close();
        this.rooms.delete(room.id);
        debugLivestream('room closed', { roomId: room.id });
        return room;
    }

    getProducerInfo(room, producerId) {
        const entry = room.producers.get(producerId);
        if (!entry) return null;

        return {
            id: producerId,
            kind: entry.kind,
            source: entry.source,
            user: entry.user,
        };
    }

    getProducerList(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return [];

        return Array.from(room.producers.keys())
            .map((producerId) => this.getProducerInfo(room, producerId))
            .filter(Boolean);
    }

    setHandRaised(roomId, socketId, raised) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);
        peer.handRaised = !!raised;
        debugLivestream('hand raised toggled', { roomId, socketId, handRaised: peer.handRaised });
        return peer.handRaised;
    }

    publishQuiz(roomId, socketId, rawText, title = 'Live quiz') {
        const room = this.getRoomOrThrow(roomId);
        this.assertHostPeer(room, socketId);

        const questions = parseLiveQuizText(rawText);
        room.quiz = {
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            title: (title || 'Live quiz').trim().slice(0, 120),
            status: 'open',
            createdAt: new Date().toISOString(),
            closedAt: null,
            questions,
            answers: new Map(),
        };

        debugLivestream('quiz published', {
            roomId: room.id,
            quizId: room.quiz.id,
            questionCount: questions.length,
        });

        return this.getQuizForSocket(room.id, socketId);
    }

    submitQuizAnswer(roomId, socketId, questionId, optionId) {
        const room = this.getRoomOrThrow(roomId);
        const peer = this.getPeer(room, socketId);

        if (!room.quiz) throw new Error('No live quiz is active');
        if (room.quiz.status !== 'open') throw new Error('Live quiz is closed');
        if (peer.role === 'host') throw new Error('Host cannot submit quiz answers');

        const question = room.quiz.questions.find((entry) => entry.id === questionId);
        if (!question) throw new Error('Question not found');

        const option = question.options.find((entry) => entry.id === optionId);
        if (!option) throw new Error('Option not found');

        const userId = peer.user.id;
        const now = new Date().toISOString();
        const existingEntry = room.quiz.answers.get(userId) || {
            user: peer.user,
            answers: new Map(),
            submittedAt: null,
        };

        existingEntry.answers.set(question.id, {
            questionId: question.id,
            optionId: option.id,
            answeredAt: now,
        });
        existingEntry.submittedAt = now;
        room.quiz.answers.set(userId, existingEntry);

        debugLivestream('quiz answer submitted', {
            roomId: room.id,
            quizId: room.quiz.id,
            userId,
            questionId,
            optionId,
        });

        return this.getQuizForSocket(room.id, socketId);
    }

    closeQuiz(roomId, socketId) {
        const room = this.getRoomOrThrow(roomId);
        this.assertHostPeer(room, socketId);

        if (!room.quiz) throw new Error('No live quiz is active');
        room.quiz.status = 'closed';
        room.quiz.closedAt = new Date().toISOString();

        debugLivestream('quiz closed', {
            roomId: room.id,
            quizId: room.quiz.id,
        });

        return this.getQuizForSocket(room.id, socketId);
    }

    clearQuiz(roomId, socketId) {
        const room = this.getRoomOrThrow(roomId);
        this.assertHostPeer(room, socketId);

        if (room.quiz) {
            debugLivestream('quiz cleared', {
                roomId: room.id,
                quizId: room.quiz.id,
            });
        }

        room.quiz = null;
        return null;
    }

    serializePublicQuiz(quiz) {
        if (!quiz) return null;

        return {
            id: quiz.id,
            title: quiz.title,
            status: quiz.status,
            createdAt: quiz.createdAt,
            closedAt: quiz.closedAt,
            questionCount: quiz.questions.length,
            questions: quiz.questions.map((question) => ({
                id: question.id,
                order: question.order,
                text: question.text,
                options: question.options.map((option) => ({
                    id: option.id,
                    text: option.text,
                })),
            })),
        };
    }

    getQuizAnswersForUser(quiz, userId) {
        const answerEntry = quiz?.answers.get(userId);
        if (!answerEntry) return {};

        return Array.from(answerEntry.answers.values()).reduce((answers, answer) => ({
            ...answers,
            [answer.questionId]: answer.optionId,
        }), {});
    }

    getQuizForSocket(roomId, socketId) {
        const room = this.getRoom(roomId);
        if (!room?.quiz) return null;

        const peer = socketId ? room.peers.get(socketId) : null;
        const quiz = this.serializePublicQuiz(room.quiz);

        if (!peer || peer.role === 'host') return quiz;

        return {
            ...quiz,
            myAnswers: this.getQuizAnswersForUser(room.quiz, peer.user.id),
        };
    }

    getPublicQuiz(roomId) {
        const room = this.getRoom(roomId);
        if (!room?.quiz) return null;
        return this.serializePublicQuiz(room.quiz);
    }

    getQuizStats(roomId) {
        const room = this.getRoom(roomId);
        if (!room?.quiz) return null;

        const answerEntries = Array.from(room.quiz.answers.values());
        const viewerParticipants = this.getParticipants(room.id)
            .filter((participant) => participant.role === 'viewer');

        return {
            quizId: room.quiz.id,
            title: room.quiz.title,
            status: room.quiz.status,
            questionCount: room.quiz.questions.length,
            participantCount: viewerParticipants.length,
            respondentCount: answerEntries.length,
            respondents: answerEntries.map((entry) => ({
                user: entry.user,
                answerCount: entry.answers.size,
                submittedAt: entry.submittedAt,
                answers: Array.from(entry.answers.values()).reduce((answers, answer) => ({
                    ...answers,
                    [answer.questionId]: answer.optionId,
                }), {}),
            })),
            questions: room.quiz.questions.map((question) => {
                const counts = LIVE_QUIZ_OPTION_IDS.reduce((result, optionId) => ({
                    ...result,
                    [optionId]: 0,
                }), {});

                answerEntries.forEach((entry) => {
                    const answer = entry.answers.get(question.id);
                    if (answer?.optionId && counts[answer.optionId] !== undefined) {
                        counts[answer.optionId] += 1;
                    }
                });

                const totalAnswers = Object.values(counts).reduce((sum, count) => sum + count, 0);

                return {
                    questionId: question.id,
                    order: question.order,
                    text: question.text,
                    totalAnswers,
                    options: question.options.map((option) => ({
                        id: option.id,
                        text: option.text,
                        count: counts[option.id] || 0,
                        percent: totalAnswers ? Math.round(((counts[option.id] || 0) / totalAnswers) * 100) : 0,
                    })),
                };
            }),
        };
    }

    getHostSocketId(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return null;
        return this.getHostPeer(room)?.socketId || null;
    }

    getParticipants(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return [];

        return Array.from(room.peers.values()).map((peer) => ({
            socketId: peer.socketId,
            role: peer.role,
            user: peer.user,
            handRaised: peer.handRaised,
        }));
    }

    getRoomStatus(roomId) {
        const room = this.getRoom(roomId);
        if (!room) {
            return {
                active: false,
                roomId: this.normalizeRoomId(roomId),
                viewerCount: 0,
                participants: [],
                producers: [],
                quiz: null,
            };
        }

        const participants = this.getParticipants(room.id);

        return {
            active: true,
            roomId: room.id,
            title: room.title,
            host: room.host,
            startedAt: room.startedAt,
            viewerCount: participants.filter((participant) => participant.role === 'viewer').length,
            participants,
            producers: this.getProducerList(room.id),
            quiz: this.serializePublicQuiz(room.quiz),
        };
    }

    getActiveStreams() {
        return Array.from(this.rooms.keys()).map((roomId) => this.getRoomStatus(roomId));
    }
}

module.exports = new MediasoupService();
module.exports.DEFAULT_ROOM_ID = DEFAULT_ROOM_ID;
