import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Device } from 'mediasoup-client';
import { AuthContext } from '../context/AuthContext';
import { createLivestreamSocket } from '../services/livestreamSocket';

const DEFAULT_ROOM_ID = 'main';

const emptyRoomState = {
  active: false,
  roomId: DEFAULT_ROOM_ID,
  viewerCount: 0,
  participants: [],
  producers: [],
};

const getErrorMessage = (error) => error?.message || 'Livestream request failed';

const debugLivestream = (...args) => {
  console.log('[livestream]', ...args);
};

const LiveStream = () => {
  const { user } = useContext(AuthContext);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [roomId, setRoomId] = useState(DEFAULT_ROOM_ID);
  const [title, setTitle] = useState('Live class');
  const [streams, setStreams] = useState([]);
  const [roomState, setRoomState] = useState(emptyRoomState);
  const [inRoom, setInRoom] = useState(false);
  const [isLiveHost, setIsLiveHost] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [localPreviewStream, setLocalPreviewStream] = useState(null);
  const [remoteTracks, setRemoteTracks] = useState([]);
  const [debugEvents, setDebugEvents] = useState([]);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [quizTitle, setQuizTitle] = useState('De truc tiep');
  const [quizDraft, setQuizDraft] = useState('');
  const [liveQuiz, setLiveQuiz] = useState(null);
  const [quizStats, setQuizStats] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizBusy, setQuizBusy] = useState(false);
  const [quizNotice, setQuizNotice] = useState('');

  const socketRef = useRef(null);
  const deviceRef = useRef(null);
  const sendTransportRef = useRef(null);
  const recvTransportRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const audioProducerRef = useRef(null);
  const cameraProducerRef = useRef(null);
  const screenProducerRef = useRef(null);
  const consumersRef = useRef(new Map());
  const consumedProducerIdsRef = useRef(new Set());
  const roomIdRef = useRef(DEFAULT_ROOM_ID);
  const inRoomRef = useRef(false);
  const isLiveHostRef = useRef(false);
  const liveQuizRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const chatEndRef = useRef(null);

  const isTeacher = user?.role === 'teacher';

  const addDebugEvent = useCallback((label, details = {}) => {
    const event = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      time: new Date().toLocaleTimeString(),
      label,
      details,
    };

    debugLivestream(label, details);
    setDebugEvents((current) => [event, ...current].slice(0, 40));
  }, []);

  const request = useCallback((event, payload = {}) => (
    new Promise((resolve, reject) => {
      const socket = socketRef.current;

      if (!socket || !socket.connected) {
        reject(new Error('Livestream socket is not connected'));
        return;
      }

      socket.timeout(15000).emit(event, payload, (timeoutError, response) => {
        if (timeoutError) {
          debugLivestream('request timeout', { event, payload });
          reject(new Error('Livestream request timed out'));
          return;
        }

        if (!response?.ok) {
          debugLivestream('request failed', { event, payload, response });
          reject(new Error(response?.message || 'Livestream request failed'));
          return;
        }

        debugLivestream('request ok', { event, response });
        resolve(response);
      });
    })
  ), []);

  const applyQuizPayload = useCallback((quizPayload) => {
    const previousQuizId = liveQuizRef.current?.id;

    liveQuizRef.current = quizPayload || null;
    setLiveQuiz(quizPayload || null);
    setQuizAnswers((currentAnswers) => {
      if (!quizPayload) return {};
      if (quizPayload.myAnswers) return quizPayload.myAnswers;
      return previousQuizId === quizPayload.id ? currentAnswers : {};
    });

    if (!quizPayload) {
      setQuizStats(null);
    }
  }, []);

  const cleanupMedia = useCallback(() => {
    [audioProducerRef, cameraProducerRef, screenProducerRef].forEach((producerRef) => {
      const producer = producerRef.current;
      if (producer && !producer.closed) producer.close();
      producerRef.current = null;
    });

    consumersRef.current.forEach(({ consumer }) => {
      if (consumer && !consumer.closed) consumer.close();
    });
    consumersRef.current.clear();
    consumedProducerIdsRef.current.clear();

    [sendTransportRef, recvTransportRef].forEach((transportRef) => {
      const transport = transportRef.current;
      if (transport && !transport.closed) transport.close();
      transportRef.current = null;
    });

    [localStreamRef, screenStreamRef].forEach((streamRef) => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    });

    deviceRef.current = null;
    setLocalPreviewStream(null);
    setRemoteTracks([]);
    setPlaybackBlocked(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsScreenSharing(false);

    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }, []);

  const resetRoomUi = useCallback(() => {
    setInRoom(false);
    inRoomRef.current = false;
    setIsLiveHost(false);
    isLiveHostRef.current = false;
    roomIdRef.current = DEFAULT_ROOM_ID;
    setRoomId(DEFAULT_ROOM_ID);
    setRoomState(emptyRoomState);
    setChatMessages([]);
    setIsHandRaised(false);
    liveQuizRef.current = null;
    setLiveQuiz(null);
    setQuizStats(null);
    setQuizAnswers({});
    setQuizBusy(false);
    setQuizNotice('');
  }, []);

  const loadDevice = useCallback(async (routerRtpCapabilities) => {
    if (deviceRef.current) return deviceRef.current;

    const device = new Device();
    await device.load({ routerRtpCapabilities });
    deviceRef.current = device;
    addDebugEvent('device loaded', {
      handlerName: device.handlerName,
      canProduceAudio: device.canProduce('audio'),
      canProduceVideo: device.canProduce('video'),
    });
    return device;
  }, [addDebugEvent]);

  const ensureSendTransport = useCallback(async () => {
    if (sendTransportRef.current && !sendTransportRef.current.closed) {
      return sendTransportRef.current;
    }

    const { transportOptions } = await request('livestream:createTransport', {
      roomId: roomIdRef.current,
      direction: 'send',
    });

    const transport = deviceRef.current.createSendTransport(transportOptions);
    addDebugEvent('send transport created', {
      transportId: transport.id,
      iceCandidates: transportOptions.iceCandidates?.map((candidate) => ({
        protocol: candidate.protocol,
        ip: candidate.ip || candidate.address,
        port: candidate.port,
        type: candidate.type,
      })),
    });

    transport.on('connect', ({ dtlsParameters }, callback, errback) => {
      addDebugEvent('send transport connect requested', { transportId: transport.id });
      request('livestream:connectTransport', {
        roomId: roomIdRef.current,
        transportId: transport.id,
        dtlsParameters,
      }).then(callback).catch(errback);
    });

    transport.on('produce', ({ kind, rtpParameters, appData }, callback, errback) => {
      addDebugEvent('produce requested', { transportId: transport.id, kind, appData });
      request('livestream:produce', {
        roomId: roomIdRef.current,
        transportId: transport.id,
        kind,
        rtpParameters,
        appData,
      })
        .then((response) => {
          addDebugEvent('produce accepted', {
            kind,
            producerId: response.id,
            source: response.producer?.source,
          });
          callback({ id: response.id });
        })
        .catch(errback);
    });

    transport.on('connectionstatechange', (connectionState) => {
      addDebugEvent('send transport state', { transportId: transport.id, connectionState });
    });

    sendTransportRef.current = transport;
    return transport;
  }, [addDebugEvent, request]);

  const ensureRecvTransport = useCallback(async () => {
    if (recvTransportRef.current && !recvTransportRef.current.closed) {
      return recvTransportRef.current;
    }

    const { transportOptions } = await request('livestream:createTransport', {
      roomId: roomIdRef.current,
      direction: 'recv',
    });

    const transport = deviceRef.current.createRecvTransport(transportOptions);
    addDebugEvent('recv transport created', {
      transportId: transport.id,
      iceCandidates: transportOptions.iceCandidates?.map((candidate) => ({
        protocol: candidate.protocol,
        ip: candidate.ip || candidate.address,
        port: candidate.port,
        type: candidate.type,
      })),
    });

    transport.on('connect', ({ dtlsParameters }, callback, errback) => {
      addDebugEvent('recv transport connect requested', { transportId: transport.id });
      request('livestream:connectTransport', {
        roomId: roomIdRef.current,
        transportId: transport.id,
        dtlsParameters,
      }).then(callback).catch(errback);
    });

    transport.on('connectionstatechange', (connectionState) => {
      addDebugEvent('recv transport state', { transportId: transport.id, connectionState });
    });

    recvTransportRef.current = transport;
    return transport;
  }, [addDebugEvent, request]);

  const removeRemoteProducer = useCallback((producerId) => {
    consumedProducerIdsRef.current.delete(producerId);

    consumersRef.current.forEach(({ consumer, producerId: entryProducerId }, consumerId) => {
      if (entryProducerId === producerId) {
        if (consumer && !consumer.closed) consumer.close();
        consumersRef.current.delete(consumerId);
      }
    });

    setRemoteTracks((current) => current.filter((entry) => entry.producerId !== producerId));
  }, []);

  const consumeProducer = useCallback(async (producer) => {
    if (!producer?.id || consumedProducerIdsRef.current.has(producer.id)) return;
    if (!deviceRef.current) return;
    addDebugEvent('consume start', producer);

    const recvTransport = await ensureRecvTransport();
    const response = await request('livestream:consume', {
      roomId: roomIdRef.current,
      transportId: recvTransport.id,
      producerId: producer.id,
      rtpCapabilities: deviceRef.current.rtpCapabilities,
    });

    const { consumer: consumerData } = response;
    const consumer = await recvTransport.consume({
      id: consumerData.id,
      producerId: consumerData.producerId,
      kind: consumerData.kind,
      rtpParameters: consumerData.rtpParameters,
    });

    consumersRef.current.set(consumer.id, {
      consumer,
      producerId: producer.id,
    });
    consumedProducerIdsRef.current.add(producer.id);
    addDebugEvent('consumer created on client', {
      consumerId: consumer.id,
      producerId: producer.id,
      kind: consumer.kind,
      source: consumerData.source || producer.source,
      trackReadyState: consumer.track.readyState,
      trackMuted: consumer.track.muted,
      paused: consumer.paused,
    });

    consumer.track.onmute = () => addDebugEvent('consumer track muted', {
      consumerId: consumer.id,
      producerId: producer.id,
      kind: consumer.kind,
    });

    consumer.track.onunmute = () => addDebugEvent('consumer track unmuted', {
      consumerId: consumer.id,
      producerId: producer.id,
      kind: consumer.kind,
    });

    const trackEntry = {
      producerId: producer.id,
      consumerId: consumer.id,
      kind: consumer.kind,
      source: consumerData.source || producer.source,
      track: consumer.track,
      user: consumerData.producerUser || producer.user,
    };

    setRemoteTracks((current) => [
      ...current.filter((entry) => entry.producerId !== producer.id),
      trackEntry,
    ]);

    consumer.on('trackended', () => removeRemoteProducer(producer.id));
    consumer.on('transportclose', () => removeRemoteProducer(producer.id));
    consumer.on('producerclose', () => removeRemoteProducer(producer.id));

    await request('livestream:resumeConsumer', {
      roomId: roomIdRef.current,
      consumerId: consumer.id,
    });
    consumer.resume();
    addDebugEvent('consumer resumed on client', {
      consumerId: consumer.id,
      producerId: producer.id,
      kind: consumer.kind,
      paused: consumer.paused,
    });
  }, [addDebugEvent, ensureRecvTransport, removeRemoteProducer, request]);

  useEffect(() => {
    if (!localVideoRef.current) return;
    localVideoRef.current.srcObject = localPreviewStream;
  }, [localPreviewStream]);

  useEffect(() => {
    if (!remoteVideoRef.current) return;

    const stream = new MediaStream();
    const videoTrack = remoteTracks.find((entry) => entry.kind === 'video' && entry.source === 'screen')
      || remoteTracks.find((entry) => entry.kind === 'video');
    const audioTrack = remoteTracks.find((entry) => entry.kind === 'audio');

    if (videoTrack) stream.addTrack(videoTrack.track);
    if (audioTrack) stream.addTrack(audioTrack.track);

    remoteVideoRef.current.srcObject = stream.getTracks().length ? stream : null;
    setPlaybackBlocked(false);

    if (stream.getTracks().length) {
      addDebugEvent('remote stream attached', {
        tracks: stream.getTracks().map((track) => ({
          kind: track.kind,
          id: track.id,
          readyState: track.readyState,
          muted: track.muted,
        })),
      });

      remoteVideoRef.current.play()
        .then(() => {
          setPlaybackBlocked(false);
          addDebugEvent('remote video playing');
        })
        .catch((playError) => {
          setPlaybackBlocked(true);
          addDebugEvent('remote video play blocked', { message: playError.message });
        });
    }
  }, [addDebugEvent, remoteTracks]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (!user) return undefined;

    const socket = createLivestreamSocket();
    socketRef.current = socket;

    const fetchStatus = async () => {
      try {
        const response = await request('livestream:getStatus');
        setStreams(response.streams || []);

        const activeRoom = (response.streams || []).find((stream) => stream.roomId === roomIdRef.current)
          || response.streams?.[0];

        if (activeRoom && !inRoomRef.current) {
          setRoomState(activeRoom);
        }
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
    };

    const handleConnect = () => {
      setConnected(true);
      setStatusMessage('Socket connected');
      addDebugEvent('socket connected', { socketId: socket.id });
      fetchStatus();
    };

    const handleDisconnect = () => {
      setConnected(false);
      setStatusMessage('Socket disconnected');
      addDebugEvent('socket disconnected');
    };

    const handleList = (activeStreams) => {
      setStreams(activeStreams || []);
    };

    const handleState = (state) => {
      addDebugEvent('room state', {
        roomId: state?.roomId,
        active: state?.active,
        producers: state?.producers?.map((producer) => ({
          id: producer.id,
          kind: producer.kind,
          source: producer.source,
        })),
        participants: state?.participants?.length,
      });
      if (!state?.roomId || state.roomId === roomIdRef.current) {
        setRoomState(state || emptyRoomState);
      }
    };

    const handleNewProducer = async (producer) => {
      if (isLiveHostRef.current) return;
      addDebugEvent('new producer received', producer);
      try {
        await consumeProducer(producer);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
    };

    const handleProducerClosed = ({ producerId }) => {
      addDebugEvent('producer closed received', { producerId });
      removeRemoteProducer(producerId);
    };

    const handleChat = (message) => {
      setChatMessages((current) => [...current, message]);
    };

    const handleQuiz = (quizPayload) => {
      applyQuizPayload(quizPayload);
    };

    const handleQuizStats = (statsPayload) => {
      setQuizStats(statsPayload || null);
    };

    const handleEnded = () => {
      cleanupMedia();
      resetRoomUi();
      setStatusMessage('Livestream ended');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', (connectError) => setError(connectError.message));
    socket.on('livestream:list', handleList);
    socket.on('livestream:state', handleState);
    socket.on('livestream:newProducer', handleNewProducer);
    socket.on('livestream:producerClosed', handleProducerClosed);
    socket.on('livestream:chat', handleChat);
    socket.on('livestream:quiz', handleQuiz);
    socket.on('livestream:quizStats', handleQuizStats);
    socket.on('livestream:ended', handleEnded);

    return () => {
      socket.emit('livestream:leave', {});
      socket.disconnect();
      cleanupMedia();
      socketRef.current = null;
    };
  }, [addDebugEvent, applyQuizPayload, cleanupMedia, consumeProducer, removeRemoteProducer, request, resetRoomUi, user]);

  const startLivestream = useCallback(async () => {
    let started = false;
    setBusy(true);
    setError('');

    try {
      const startResponse = await request('livestream:start', {
        roomId,
        title,
      });
      started = true;

      roomIdRef.current = startResponse.roomId;
      setRoomId(startResponse.roomId);
      setRoomState(startResponse.state);
      setInRoom(true);
      inRoomRef.current = true;
      setIsLiveHost(true);
      isLiveHostRef.current = true;
      setChatMessages([]);
      applyQuizPayload(startResponse.quiz || null);
      setQuizStats(startResponse.quizStats || null);

      await loadDevice(startResponse.routerRtpCapabilities);
      const sendTransport = await ensureSendTransport();
      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      localStreamRef.current = localStream;
      setLocalPreviewStream(localStream);
      addDebugEvent('local media acquired', {
        tracks: localStream.getTracks().map((track) => ({
          kind: track.kind,
          id: track.id,
          label: track.label,
          enabled: track.enabled,
          readyState: track.readyState,
        })),
      });

      const audioTrack = localStream.getAudioTracks()[0];
      const videoTrack = localStream.getVideoTracks()[0];

      if (audioTrack) {
        audioProducerRef.current = await sendTransport.produce({
          track: audioTrack,
          appData: { source: 'microphone' },
        });
        addDebugEvent('audio producer ready', { producerId: audioProducerRef.current.id });
      }

      if (videoTrack) {
        cameraProducerRef.current = await sendTransport.produce({
          track: videoTrack,
          appData: { source: 'camera' },
          encodings: [{ maxBitrate: 900000 }],
        });
        addDebugEvent('camera producer ready', { producerId: cameraProducerRef.current.id });
      }

      setStatusMessage('Livestream started');
    } catch (requestError) {
      if (started) {
        request('livestream:end').catch(() => {});
      }
      cleanupMedia();
      resetRoomUi();
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }, [applyQuizPayload, cleanupMedia, ensureSendTransport, loadDevice, request, resetRoomUi, roomId, title]);

  const joinLivestream = useCallback(async (targetRoomId = roomId) => {
    setBusy(true);
    setError('');

    try {
      const joinResponse = await request('livestream:join', {
        roomId: targetRoomId,
      });

      roomIdRef.current = joinResponse.roomId;
      setRoomId(joinResponse.roomId);
      setRoomState(joinResponse.state);
      setInRoom(true);
      inRoomRef.current = true;
      setIsLiveHost(false);
      isLiveHostRef.current = false;
      setChatMessages([]);
      applyQuizPayload(joinResponse.quiz || null);
      setQuizStats(null);

      await loadDevice(joinResponse.routerRtpCapabilities);
      await ensureRecvTransport();
      addDebugEvent('join response producers', {
        producers: (joinResponse.producers || []).map((producer) => ({
          id: producer.id,
          kind: producer.kind,
          source: producer.source,
        })),
      });
      await Promise.all((joinResponse.producers || []).map((producer) => consumeProducer(producer)));

      setStatusMessage('Joined livestream');
    } catch (requestError) {
      cleanupMedia();
      resetRoomUi();
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }, [applyQuizPayload, cleanupMedia, consumeProducer, ensureRecvTransport, loadDevice, request, resetRoomUi, roomId]);

  const stopScreenShare = useCallback(async () => {
    const producer = screenProducerRef.current;

    if (producer) {
      try {
        await request('livestream:closeProducer', {
          roomId: roomIdRef.current,
          producerId: producer.id,
        });
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }

      if (!producer.closed) producer.close();
      screenProducerRef.current = null;
    }

    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    setIsScreenSharing(false);
    setLocalPreviewStream(localStreamRef.current);
  }, [request]);

  const startScreenShare = useCallback(async () => {
    if (!isLiveHostRef.current) return;
    setError('');

    try {
      const sendTransport = await ensureSendTransport();
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const screenTrack = screenStream.getVideoTracks()[0];

      if (!screenTrack) throw new Error('No screen track selected');

      screenStreamRef.current = screenStream;
      setLocalPreviewStream(screenStream);

      screenProducerRef.current = await sendTransport.produce({
        track: screenTrack,
        appData: { source: 'screen' },
        encodings: [{ maxBitrate: 1600000 }],
      });
      addDebugEvent('screen producer ready', { producerId: screenProducerRef.current.id });

      setIsScreenSharing(true);
      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setLocalPreviewStream(localStreamRef.current);
    }
  }, [ensureSendTransport, stopScreenShare]);

  const toggleScreenShare = useCallback(() => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  }, [isScreenSharing, startScreenShare, stopScreenShare]);

  const toggleMute = useCallback(() => {
    const audioTrack = localStreamRef.current?.getAudioTracks()[0];
    if (!audioTrack) return;

    audioTrack.enabled = !audioTrack.enabled;
    setIsMuted(!audioTrack.enabled);
  }, []);

  const toggleCamera = useCallback(() => {
    const videoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (!videoTrack) return;

    videoTrack.enabled = !videoTrack.enabled;
    setIsCameraOff(!videoTrack.enabled);
  }, []);

  const leaveLivestream = useCallback(async () => {
    setBusy(true);
    setError('');

    try {
      await request(isLiveHostRef.current ? 'livestream:end' : 'livestream:leave');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      cleanupMedia();
      resetRoomUi();
      setBusy(false);
    }
  }, [cleanupMedia, request, resetRoomUi]);

  const sendChatMessage = useCallback(async (event) => {
    event.preventDefault();
    const content = chatInput.trim();
    if (!content || !inRoom) return;

    setChatInput('');

    try {
      await request('livestream:chat', {
        roomId: roomIdRef.current,
        content,
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [chatInput, inRoom, request]);

  const toggleHandRaise = useCallback(async () => {
    try {
      const newState = !isHandRaised;
      await request('livestream:raiseHand', {
        roomId: roomIdRef.current,
        raised: newState,
      });
      setIsHandRaised(newState);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [isHandRaised, request]);

  const publishLiveQuiz = useCallback(async (event) => {
    event.preventDefault();
    const rawText = quizDraft.trim();
    if (!rawText || !isLiveHostRef.current) return;

    setQuizBusy(true);
    setQuizNotice('');
    setError('');

    try {
      const response = await request('livestream:quizPublish', {
        roomId: roomIdRef.current,
        title: quizTitle,
        rawText,
      });

      applyQuizPayload(response.quiz || null);
      setQuizStats(response.quizStats || null);
      setQuizNotice(`Da chia se ${response.quiz?.questionCount || 0} cau hoi.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setQuizBusy(false);
    }
  }, [applyQuizPayload, quizDraft, quizTitle, request]);

  const answerQuizQuestion = useCallback(async (questionId, optionId) => {
    if (!liveQuiz || liveQuiz.status !== 'open' || quizBusy) return;

    const previousAnswers = quizAnswers;
    setQuizAnswers((current) => ({
      ...current,
      [questionId]: optionId,
    }));
    setQuizBusy(true);
    setQuizNotice('');
    setError('');

    try {
      const response = await request('livestream:quizAnswer', {
        roomId: roomIdRef.current,
        questionId,
        optionId,
      });

      applyQuizPayload(response.quiz || null);
      setQuizNotice('Da luu dap an.');
    } catch (requestError) {
      setQuizAnswers(previousAnswers);
      setError(getErrorMessage(requestError));
    } finally {
      setQuizBusy(false);
    }
  }, [applyQuizPayload, liveQuiz, quizAnswers, quizBusy, request]);

  const closeLiveQuiz = useCallback(async () => {
    if (!liveQuiz || !isLiveHostRef.current) return;

    setQuizBusy(true);
    setQuizNotice('');
    setError('');

    try {
      const response = await request('livestream:quizClose', {
        roomId: roomIdRef.current,
      });

      applyQuizPayload(response.quiz || null);
      setQuizStats(response.quizStats || null);
      setQuizNotice('Da dong de truc tiep.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setQuizBusy(false);
    }
  }, [applyQuizPayload, liveQuiz, request]);

  const clearLiveQuiz = useCallback(async () => {
    if (!isLiveHostRef.current) return;

    setQuizBusy(true);
    setQuizNotice('');
    setError('');

    try {
      const response = await request('livestream:quizClear', {
        roomId: roomIdRef.current,
      });

      applyQuizPayload(response.quiz || null);
      setQuizStats(response.quizStats || null);
      setQuizNotice('Da xoa de truc tiep khoi phong.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setQuizBusy(false);
    }
  }, [applyQuizPayload, request]);

  const enterFullscreen = useCallback(() => {
    const video = isLiveHost ? localVideoRef.current : remoteVideoRef.current;
    video?.requestFullscreen?.();
  }, [isLiveHost]);

  const retryPlayback = useCallback(() => {
    if (!remoteVideoRef.current) return;

    remoteVideoRef.current.play()
      .then(() => {
        setPlaybackBlocked(false);
        addDebugEvent('remote playback resumed by user');
      })
      .catch((playError) => {
        setPlaybackBlocked(true);
        addDebugEvent('remote playback retry failed', { message: playError.message });
      });
  }, [addDebugEvent]);

  const activeStream = useMemo(() => streams.find((stream) => stream.roomId === roomId) || streams[0], [roomId, streams]);
  const participants = roomState?.participants || [];
  const hasRemoteVideo = remoteTracks.some((entry) => entry.kind === 'video');
  const activeVideoSource = remoteTracks.find((entry) => entry.kind === 'video' && entry.source === 'screen')
    ? 'Screen'
    : 'Camera';
  const quizQuestions = liveQuiz?.questions || [];
  const quizAnsweredCount = quizQuestions.filter((question) => quizAnswers[question.id]).length;
  const quizIsOpen = liveQuiz?.status === 'open';

  return (
    <main className="flex-1 bg-surface-container-low min-h-[calc(100vh-4rem)] p-4 lg:p-6">
      <div className="max-w-container-max mx-auto flex flex-col gap-4">
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-h2 text-h2 text-on-surface">Livestream</h1>
            <p className="font-body-md text-sm text-on-surface-variant">
              {connected ? statusMessage || 'Ready' : 'Connecting livestream socket...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`px-3 py-1 rounded-full ${roomState.active ? 'bg-red-600 text-white' : 'bg-surface-container text-on-surface-variant'}`}>
              {roomState.active ? 'LIVE' : 'OFFLINE'}
            </span>
            <span className="px-3 py-1 rounded-full bg-white border border-outline-variant">
              Viewers: {roomState.viewerCount || 0}
            </span>
          </div>
        </header>

        {error && (
          <div className="bg-error-container text-on-error-container border border-error/20 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {!inRoom && (
          <section className="bg-white border border-outline-variant rounded-lg p-4 grid gap-4 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-medium text-on-surface">
                  Room ID
                  <input
                    value={roomId}
                    onChange={(event) => setRoomId(event.target.value || DEFAULT_ROOM_ID)}
                    className="rounded-lg border border-outline-variant px-3 py-2 font-body-md outline-none focus:border-primary"
                    disabled={busy}
                  />
                </label>

                <label className="flex flex-col gap-1 text-sm font-medium text-on-surface">
                  Title
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="rounded-lg border border-outline-variant px-3 py-2 font-body-md outline-none focus:border-primary"
                    disabled={busy || !isTeacher}
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-3">
                {isTeacher && (
                  <button
                    onClick={startLivestream}
                    disabled={!connected || busy}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md disabled:opacity-50"
                  >
                    Start livestream
                  </button>
                )}

                <button
                  onClick={() => joinLivestream(activeStream?.roomId || roomId)}
                  disabled={!connected || busy || !activeStream?.active}
                  className="px-4 py-2 rounded-lg bg-secondary text-on-secondary font-label-md disabled:opacity-50"
                >
                  Join livestream
                </button>
              </div>
            </div>

            <aside className="border border-outline-variant rounded-lg p-3 bg-surface-container-lowest">
              <h2 className="font-label-md text-label-md text-on-surface mb-3">Active streams</h2>
              <div className="space-y-2">
                {streams.length === 0 && (
                  <p className="text-sm text-on-surface-variant">No active livestream.</p>
                )}

                {streams.map((stream) => (
                  <button
                    key={stream.roomId}
                    onClick={() => setRoomId(stream.roomId)}
                    className="w-full text-left rounded-lg border border-outline-variant p-3 hover:border-primary"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label-md text-label-md">{stream.title || stream.roomId}</span>
                      <span className="text-xs text-red-600 font-semibold">LIVE</span>
                    </div>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Host: {stream.host?.name || 'Unknown'} - {stream.viewerCount || 0} viewers
                    </p>
                  </button>
                ))}
              </div>
            </aside>
          </section>
        )}

        {inRoom && (
          <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-4 min-w-0">
              <div className="relative bg-black rounded-lg overflow-hidden aspect-video border border-outline-variant">
                {isLiveHost ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                )}

                {!isLiveHost && !hasRemoteVideo && (
                  <div className="absolute inset-0 flex items-center justify-center text-white/80">
                    Waiting for host video...
                  </div>
                )}

                {!isLiveHost && playbackBlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <button
                      onClick={retryPlayback}
                      className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md"
                    >
                      Start playback
                    </button>
                  </div>
                )}

                {isLiveHost && !localPreviewStream && (
                  <div className="absolute inset-0 flex items-center justify-center text-white/80">
                    Preparing local preview...
                  </div>
                )}

                <div className="absolute left-3 top-3 flex gap-2 text-xs">
                  <span className="bg-red-600 text-white px-2 py-1 rounded">LIVE</span>
                  <span className="bg-black/60 text-white px-2 py-1 rounded">
                    {isLiveHost ? 'Host preview' : activeVideoSource}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-outline-variant rounded-lg p-3 flex flex-wrap items-center gap-2">
                {isLiveHost && (
                  <>
                    <button
                      onClick={toggleMute}
                      className={`px-3 py-2 rounded-lg font-label-md ${isMuted ? 'bg-error text-on-error' : 'bg-surface-container text-on-surface'}`}
                    >
                      {isMuted ? 'Mic off' : 'Mic on'}
                    </button>
                    <button
                      onClick={toggleCamera}
                      className={`px-3 py-2 rounded-lg font-label-md ${isCameraOff ? 'bg-error text-on-error' : 'bg-surface-container text-on-surface'}`}
                    >
                      {isCameraOff ? 'Camera off' : 'Camera on'}
                    </button>
                    <button
                      onClick={toggleScreenShare}
                      className={`px-3 py-2 rounded-lg font-label-md ${isScreenSharing ? 'bg-secondary text-on-secondary' : 'bg-surface-container text-on-surface'}`}
                    >
                      {isScreenSharing ? 'Stop share' : 'Share screen'}
                    </button>
                  </>
                )}

                {!isLiveHost && (
                  <button
                    onClick={toggleHandRaise}
                    className={`px-3 py-2 rounded-lg font-label-md transition-all ${isHandRaised ? 'bg-amber-400 text-amber-900 shadow-md shadow-amber-200' : 'bg-surface-container text-on-surface'}`}
                  >
                    {isHandRaised ? '✋ Hạ tay' : '✋ Giơ tay'}
                  </button>
                )}

                <button
                  onClick={enterFullscreen}
                  className="px-3 py-2 rounded-lg bg-surface-container text-on-surface font-label-md"
                >
                  Fullscreen
                </button>

                <button
                  onClick={leaveLivestream}
                  disabled={busy}
                  className="ml-auto px-4 py-2 rounded-lg bg-error text-on-error font-label-md disabled:opacity-50"
                >
                  {isLiveHost ? 'End livestream' : 'Leave'}
                </button>
              </div>

              <section className="bg-white border border-outline-variant rounded-lg overflow-hidden">
                <div className="p-3 border-b border-outline-variant flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-label-md text-label-md text-on-surface">Live quiz</h2>
                    <p className="text-sm text-on-surface-variant">
                      {isLiveHost
                        ? 'Paste the quiz and share it with students in this room.'
                        : liveQuiz
                          ? `${quizAnsweredCount}/${quizQuestions.length} answered`
                          : 'Waiting for the host to share a quiz.'}
                    </p>
                  </div>

                  {liveQuiz && (
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${quizIsOpen ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface-variant'}`}>
                      {quizIsOpen ? 'Open' : 'Closed'}
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-4">
                  {quizNotice && (
                    <div className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface">
                      {quizNotice}
                    </div>
                  )}

                  {isLiveHost ? (
                    <>
                      {!liveQuiz && (
                        <form onSubmit={publishLiveQuiz} className="space-y-3">
                          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface">
                            Quiz title
                            <input
                              value={quizTitle}
                              onChange={(event) => setQuizTitle(event.target.value)}
                              className="rounded-lg border border-outline-variant px-3 py-2 font-body-md outline-none focus:border-primary"
                              disabled={quizBusy}
                            />
                          </label>

                          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface">
                            Quiz content
                            <textarea
                              value={quizDraft}
                              onChange={(event) => setQuizDraft(event.target.value)}
                              className="min-h-[220px] rounded-lg border border-outline-variant px-3 py-2 font-body-md outline-none focus:border-primary"
                              placeholder={`1. Cau hoi dau tien?\nA\nB\nC\nD\n\n2. Cau hoi thu hai?\nA\nB\nC\nD`}
                              disabled={quizBusy}
                            />
                          </label>

                          <button
                            type="submit"
                            disabled={quizBusy || !quizDraft.trim()}
                            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md disabled:opacity-50"
                          >
                            Share quiz
                          </button>
                        </form>
                      )}

                      {liveQuiz && (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="mr-auto text-sm text-on-surface-variant">
                              {quizStats?.respondentCount || 0}/{quizStats?.participantCount || 0} students answered
                            </p>

                            {quizIsOpen && (
                              <button
                                onClick={closeLiveQuiz}
                                disabled={quizBusy}
                                className="px-3 py-2 rounded-lg bg-surface-container text-on-surface font-label-md disabled:opacity-50"
                              >
                                Close quiz
                              </button>
                            )}

                            <button
                              onClick={clearLiveQuiz}
                              disabled={quizBusy}
                              className="px-3 py-2 rounded-lg bg-error text-on-error font-label-md disabled:opacity-50"
                            >
                              Clear quiz
                            </button>
                          </div>

                          <div className="space-y-3">
                            {(quizStats?.questions || []).map((question) => (
                              <div key={question.questionId} className="rounded-lg border border-outline-variant p-3">
                                <div className="flex items-start justify-between gap-3">
                                  <h3 className="font-label-md text-label-md text-on-surface">
                                    {question.order}. {question.text}
                                  </h3>
                                  <span className="shrink-0 text-xs text-on-surface-variant">
                                    {question.totalAnswers} answers
                                  </span>
                                </div>

                                <div className="mt-3 space-y-2">
                                  {question.options.map((option) => (
                                    <div key={option.id} className="grid grid-cols-[2rem_1fr_4.5rem] items-center gap-2 text-sm">
                                      <span className="font-semibold text-on-surface">{option.id}</span>
                                      <div className="h-2 overflow-hidden rounded-full bg-surface-container">
                                        <div
                                          className="h-full rounded-full bg-primary"
                                          style={{ width: `${option.percent}%` }}
                                        />
                                      </div>
                                      <span className="text-right text-on-surface-variant">
                                        {option.count} ({option.percent}%)
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}

                            {(!quizStats?.questions || quizStats.questions.length === 0) && (
                              <p className="text-sm text-on-surface-variant">No statistics yet.</p>
                            )}
                          </div>

                          {quizStats?.respondents?.length > 0 && (
                            <div className="rounded-lg bg-surface-container-low p-3">
                              <h3 className="font-label-md text-label-md text-on-surface">Answer log</h3>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {quizStats.respondents.map((entry) => (
                                  <span key={entry.user.id} className="rounded-full bg-white border border-outline-variant px-3 py-1 text-xs text-on-surface">
                                    {entry.user.name}: {entry.answerCount}/{quizStats.questionCount}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {!liveQuiz && (
                        <p className="text-sm text-on-surface-variant">No live quiz has been shared yet.</p>
                      )}

                      {liveQuiz && (
                        <div className="space-y-4">
                          {quizQuestions.map((question) => (
                            <div key={question.id} className="rounded-lg border border-outline-variant p-3">
                              <h3 className="font-label-md text-label-md text-on-surface">
                                {question.order}. {question.text}
                              </h3>

                              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                {question.options.map((option) => {
                                  const selected = quizAnswers[question.id] === option.id;

                                  return (
                                    <button
                                      key={option.id}
                                      type="button"
                                      onClick={() => answerQuizQuestion(question.id, option.id)}
                                      disabled={!quizIsOpen || quizBusy}
                                      className={`w-full text-left rounded-lg border px-3 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${selected ? 'border-primary bg-primary-fixed text-on-primary-fixed' : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'}`}
                                    >
                                      <span className="mr-2 font-semibold">{option.id}</span>
                                      <span>{option.text}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}

                          {!quizIsOpen && (
                            <p className="text-sm text-on-surface-variant">This quiz is closed.</p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            </div>

            <aside className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
              {/* <section className="bg-white border border-outline-variant rounded-lg">
                <div className="p-3 border-b border-outline-variant flex items-center justify-between">
                  <h2 className="font-label-md text-label-md text-on-surface">Debug</h2>
                  <span className="text-xs text-on-surface-variant">{remoteTracks.length} tracks</span>
                </div>
                <div className="p-3 max-h-[220px] overflow-y-auto space-y-2 text-xs font-mono">
                  {debugEvents.length === 0 && (
                    <p className="text-on-surface-variant font-body-md">No debug events yet.</p>
                  )}
                  {debugEvents.map((event) => (
                    <div key={event.id} className="rounded bg-surface-container-low p-2">
                      <div className="font-semibold text-on-surface">{event.time} {event.label}</div>
                      <pre className="mt-1 whitespace-pre-wrap break-words text-on-surface-variant">
                        {JSON.stringify(event.details, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </section> */}

              <section className="bg-white border border-outline-variant rounded-lg flex flex-col min-h-[320px]">
                <div className="p-3 border-b border-outline-variant">
                  <h2 className="font-label-md text-label-md text-on-surface">Live chat</h2>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[360px]">
                  {chatMessages.length === 0 && (
                    <p className="text-sm text-on-surface-variant">No messages yet.</p>
                  )}

                  {chatMessages.map((message) => (
                    <div key={message.id} className="text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-on-surface">{message.sender?.name || 'User'}</span>
                        <span className="text-xs text-outline">
                          {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="mt-1 rounded-lg bg-surface-container-low px-3 py-2 text-on-surface">
                        {message.content}
                      </p>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={sendChatMessage} className="p-3 border-t border-outline-variant flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-outline-variant px-3 py-2 outline-none focus:border-primary"
                    placeholder="Type a message..."
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-primary text-on-primary font-label-md"
                  >
                    Send
                  </button>
                </form>
              </section>

              <section className="bg-white border border-outline-variant rounded-lg">
                <div className="p-3 border-b border-outline-variant flex items-center justify-between">
                  <h2 className="font-label-md text-label-md text-on-surface">Participants</h2>
                  <span className="text-sm text-on-surface-variant">{participants.length}</span>
                </div>

                <div className="p-3 space-y-2 max-h-[280px] overflow-y-auto">
                  {participants.map((participant) => (
                    <div key={participant.socketId} className="flex items-center gap-3 rounded-lg bg-surface-container-low px-3 py-2">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-sm font-semibold">
                          {(participant.user?.name || '?').charAt(0).toUpperCase()}
                        </div>
                        {participant.role === 'host' && (
                          <span className="absolute -top-1.5 -right-1.5 text-sm" title="Host">👑</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-label-md text-label-md text-on-surface">
                          {participant.user?.name || 'Unknown'}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {participant.role === 'host' ? 'Tutor' : 'Student'}
                        </p>
                      </div>
                      {participant.handRaised && (
                        <span className="text-lg animate-bounce" title="Đang giơ tay">✋</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </section>
        )}
      </div>
    </main>
  );
};

export default LiveStream;
