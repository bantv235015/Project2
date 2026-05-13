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

    getParticipants(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return [];

        return Array.from(room.peers.values()).map((peer) => ({
            socketId: peer.socketId,
            role: peer.role,
            user: peer.user,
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
        };
    }

    getActiveStreams() {
        return Array.from(this.rooms.keys()).map((roomId) => this.getRoomStatus(roomId));
    }
}

module.exports = new MediasoupService();
module.exports.DEFAULT_ROOM_ID = DEFAULT_ROOM_ID;
