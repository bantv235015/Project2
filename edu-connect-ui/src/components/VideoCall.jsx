import React, { useState, useEffect, useRef, useCallback } from 'react';

const STUN_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// Call states
const CALL_STATE = {
  IDLE: 'idle',
  CALLING: 'calling',       // Caller: waiting for answer
  INCOMING: 'incoming',     // Receiver: ringing
  IN_CALL: 'in_call',       // Both: connected
};

const CALL_TIMEOUT_MS = 30_000;

/**
 * VideoCall Component
 * Props:
 *   socket        – the shared socket.io instance
 *   currentUser   – { _id, name }
 *   targetUser    – { _id, name } | null (used when initiating a call)
 *   onClose       – callback when overlay is dismissed
 */
const VideoCall = ({ socket, currentUser, targetUser, onClose }) => {
  const [callState, setCallState]   = useState(CALL_STATE.IDLE);
  const [callType, setCallType]     = useState('video');   // 'audio' | 'video'
  const [callerInfo, setCallerInfo] = useState(null);      // set when INCOMING
  const [isMuted, setIsMuted]       = useState(false);
  const [isCamOff, setIsCamOff]     = useState(false);

  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef          = useRef(null);   // RTCPeerConnection
  const localStreamRef = useRef(null);   // local MediaStream
  const pendingCandidatesRef = useRef([]); // ICE candidates buffered before remote desc
  const timeoutRef     = useRef(null);

  // ─── Cleanup ─────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    clearTimeout(timeoutRef.current);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localVideoRef.current)  localVideoRef.current.srcObject  = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;

    pendingCandidatesRef.current = [];
    setCallState(CALL_STATE.IDLE);
    setCallerInfo(null);
    setIsMuted(false);
    setIsCamOff(false);
  }, []);

  // ─── Create RTCPeerConnection ─────────────────────────────────────────────
  const createPeerConnection = useCallback((remoteUserId) => {
    const pc = new RTCPeerConnection(STUN_CONFIG);

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        socket.emit('ice_candidate', { targetUserId: remoteUserId, candidate });
      }
    };

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onconnectionstatechange = () => {
      if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
        cleanup();
      }
    };

    pcRef.current = pc;
    return pc;
  }, [socket, cleanup]);

  // ─── Get local media ──────────────────────────────────────────────────────
  const getLocalMedia = useCallback(async (type) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: type === 'video',
    });
    localStreamRef.current = stream;
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    return stream;
  }, []);

  // ─── Initiate Call (Caller side) ─────────────────────────────────────────
  const initiateCall = useCallback(async (type) => {
    if (!targetUser) return;
    setCallType(type);
    setCallState(CALL_STATE.CALLING);

    try {
      const stream = await getLocalMedia(type);
      const pc = createPeerConnection(targetUser._id);

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('initiate_call', {
        targetUserId: targetUser._id,
        offer: pc.localDescription,
        callerId: currentUser._id,
        callerName: currentUser.name,
        callType: type,
      });

      // Auto-cancel after timeout
      timeoutRef.current = setTimeout(() => {
        socket.emit('end_call', { targetUserId: targetUser._id });
        cleanup();
      }, CALL_TIMEOUT_MS);
    } catch (err) {
      console.error('initiateCall error:', err);
      cleanup();
    }
  }, [targetUser, currentUser, socket, getLocalMedia, createPeerConnection, cleanup]);

  // ─── Accept incoming call (Receiver side) ────────────────────────────────
  const acceptCall = useCallback(async () => {
    if (!callerInfo) return;
    clearTimeout(timeoutRef.current);
    setCallState(CALL_STATE.IN_CALL);

    try {
      const stream = await getLocalMedia(callerInfo.callType);
      const pc = createPeerConnection(callerInfo.callerId);

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(callerInfo.offer));

      // Flush buffered ICE candidates
      for (const c of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      }
      pendingCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('answer_call', {
        callerId: callerInfo.callerId,
        answer: pc.localDescription,
      });
    } catch (err) {
      console.error('acceptCall error:', err);
      cleanup();
    }
  }, [callerInfo, socket, getLocalMedia, createPeerConnection, cleanup]);

  // ─── Reject / End call ───────────────────────────────────────────────────
  const rejectCall = useCallback(() => {
    if (callerInfo) {
      socket.emit('reject_call', { callerId: callerInfo.callerId });
    }
    cleanup();
  }, [callerInfo, socket, cleanup]);

  const endCall = useCallback(() => {
    const remoteId = callerInfo?.callerId ?? targetUser?._id;
    if (remoteId) socket.emit('end_call', { targetUserId: remoteId });
    cleanup();
  }, [callerInfo, targetUser, socket, cleanup]);

  // ─── Toggle mic / cam ────────────────────────────────────────────────────
  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsMuted(prev => !prev);
  };

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsCamOff(prev => !prev);
  };

  // ─── Socket event listeners ───────────────────────────────────────────────
  useEffect(() => {
    // Receive incoming call
    const onIncomingCall = (data) => {
      setCallerInfo(data);
      setCallType(data.callType);
      setCallState(CALL_STATE.INCOMING);

      // Auto-reject after timeout if not answered
      timeoutRef.current = setTimeout(() => {
        socket.emit('reject_call', { callerId: data.callerId });
        cleanup();
      }, CALL_TIMEOUT_MS);
    };

    // Caller receives the answer
    const onCallAnswered = async ({ answer }) => {
      clearTimeout(timeoutRef.current);
      setCallState(CALL_STATE.IN_CALL);
      try {
        await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
        // Flush buffered candidates
        for (const c of pendingCandidatesRef.current) {
          await pcRef.current?.addIceCandidate(new RTCIceCandidate(c));
        }
        pendingCandidatesRef.current = [];
      } catch (err) {
        console.error('onCallAnswered error:', err);
      }
    };

    // Both sides receive ICE candidates
    const onIceCandidate = async ({ candidate }) => {
      if (!pcRef.current || !pcRef.current.remoteDescription) {
        // Buffer until remote description is set
        pendingCandidatesRef.current.push(candidate);
        return;
      }
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('addIceCandidate error:', err);
      }
    };

    const onCallRejected = () => { cleanup(); };
    const onCallEnded    = () => { cleanup(); };

    socket.on('incoming_call', onIncomingCall);
    socket.on('call_answered', onCallAnswered);
    socket.on('ice_candidate',  onIceCandidate);
    socket.on('call_rejected',  onCallRejected);
    socket.on('call_ended',     onCallEnded);

    return () => {
      socket.off('incoming_call', onIncomingCall);
      socket.off('call_answered', onCallAnswered);
      socket.off('ice_candidate',  onIceCandidate);
      socket.off('call_rejected',  onCallRejected);
      socket.off('call_ended',     onCallEnded);
    };
  }, [socket, cleanup]);

  // ─── Render ───────────────────────────────────────────────────────────────

  // Idle state: just show call buttons in the chat header
  if (callState === CALL_STATE.IDLE) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => initiateCall('audio')}
          title="Gọi thoại"
          className="p-2 rounded-full hover:bg-surface-container text-outline hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined">call</span>
        </button>
        <button
          onClick={() => initiateCall('video')}
          title="Gọi video"
          className="p-2 rounded-full hover:bg-surface-container text-outline hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined">videocam</span>
        </button>
      </div>
    );
  }

  // Full-screen overlay for CALLING / INCOMING / IN_CALL
  return (
    <div className="fixed inset-0 z-[999] bg-slate-900/95 flex flex-col items-center justify-center gap-6 backdrop-blur-sm">

      {/* Videos */}
      <div className="relative w-full max-w-4xl aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl">
        {/* Remote video (main) */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Local video (PiP) */}
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-4 right-4 w-36 h-24 rounded-xl object-cover border-2 border-white/20 shadow-lg bg-slate-800"
        />

        {/* Status overlay when no remote yet */}
        {callState !== CALL_STATE.IN_CALL && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80">
            {callState === CALL_STATE.CALLING && (
              <>
                <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mb-4 animate-pulse">
                  <span className="material-symbols-outlined text-5xl text-primary">
                    {callType === 'video' ? 'videocam' : 'call'}
                  </span>
                </div>
                <p className="text-white text-xl font-semibold">{targetUser?.name}</p>
                <p className="text-slate-400 mt-1">Đang gọi...</p>
              </>
            )}
            {callState === CALL_STATE.INCOMING && (
              <>
                <div className="w-24 h-24 rounded-full bg-secondary/20 flex items-center justify-center mb-4 animate-bounce">
                  <span className="material-symbols-outlined text-5xl text-secondary">
                    {callType === 'video' ? 'videocam' : 'call'}
                  </span>
                </div>
                <p className="text-white text-xl font-semibold">{callerInfo?.callerName}</p>
                <p className="text-slate-400 mt-1">
                  {callType === 'video' ? 'Gọi video đến' : 'Gọi thoại đến'}...
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-4">
        {/* Answer – only if INCOMING */}
        {callState === CALL_STATE.INCOMING && (
          <button
            onClick={acceptCall}
            className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-400 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
          >
            <span className="material-symbols-outlined text-3xl">call</span>
          </button>
        )}

        {/* Mute (in call only) */}
        {callState === CALL_STATE.IN_CALL && (
          <button
            onClick={toggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition-all ${isMuted ? 'bg-red-500 hover:bg-red-400' : 'bg-slate-700 hover:bg-slate-600'}`}
          >
            <span className="material-symbols-outlined">{isMuted ? 'mic_off' : 'mic'}</span>
          </button>
        )}

        {/* Camera toggle (video call only) */}
        {callState === CALL_STATE.IN_CALL && callType === 'video' && (
          <button
            onClick={toggleCamera}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition-all ${isCamOff ? 'bg-red-500 hover:bg-red-400' : 'bg-slate-700 hover:bg-slate-600'}`}
          >
            <span className="material-symbols-outlined">{isCamOff ? 'videocam_off' : 'videocam'}</span>
          </button>
        )}

        {/* End / Reject */}
        <button
          onClick={callState === CALL_STATE.INCOMING ? rejectCall : endCall}
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          <span className="material-symbols-outlined text-3xl">call_end</span>
        </button>
      </div>
    </div>
  );
};

export default VideoCall;
