import React, { useCallback, useEffect, useRef, useState } from 'react'
import io from "socket.io-client";
import { Badge, IconButton, Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import ChatIcon from '@mui/icons-material/Chat'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import server from '../environment';
import { useNavigate, useParams } from 'react-router-dom';


const server_url = server;

const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" }
    ]
}

const ChatComposer = React.memo(function ChatComposer({ onSendMessage }) {
    const [draft, setDraft] = useState("");

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!draft.trim()) return;

        if (onSendMessage(draft)) {
            setDraft("");
        }
    };

    return (
        <form className={styles.chatComposer} onSubmit={handleSubmit}>
            <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a message…"
                aria-label="Write a chat message"
            />
            <IconButton
                type="submit"
                aria-label="Send message"
                disabled={!draft.trim()}
                className={styles.sendButton}
            >
                <SendRoundedIcon />
            </IconButton>
        </form>
    );
});

const RemoteVideo = React.memo(function RemoteVideo({ video }) {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current && video.stream) {
            videoRef.current.srcObject = video.stream;
        }
    }, [video.stream]);

    return (
        <video
            data-socket={video.socketId}
            ref={videoRef}
            autoPlay
            playsInline
            muted={false}
        />
    );
});

const MeetingStage = React.memo(function MeetingStage({ videos, localVideoref, username, video, screen, meetingCode }) {
    return (
        <>
            <div className={styles.stageHeading}>
                <div>
                    <span className={styles.stageEyebrow}>LIVE SESSION</span>
                    <h1>Good conversations start here.</h1>
                </div>
                <span className={styles.participantCount}>
                    <span className={styles.participantDot} />
                    {videos.length + 1} {videos.length === 0 ? 'participant' : 'participants'}
                </span>
            </div>

            <div className={styles.videoStage}>
                <div className={styles.conferenceView}>
                    {videos.length > 0 ? videos.map((remoteVideo) => (
                        <div className={styles.remoteTile} key={remoteVideo.socketId}>
                            <RemoteVideo video={remoteVideo} />
                            <span className={styles.remoteName}>Participant</span>
                        </div>
                    )) : (
                        <div className={styles.waitingState}>
                            <div className={styles.waitingIcon}><VideoCallRoundedIcon /></div>
                            <h2>Waiting for others to join</h2>
                            <p>Share the meeting code <strong>{meetingCode}</strong> to invite someone in.</p>
                        </div>
                    )}
                </div>
                <div className={styles.localTile}>
                    <video ref={localVideoref} autoPlay muted playsInline />
                    <span className={styles.localName}>{username || 'You'} <span>You</span></span>
                    {!video && !screen && <span className={styles.videoOffOverlay}><VideocamOffIcon /></span>}
                </div>
            </div>
        </>
    );
});

function MeetingRoomContent({
    videos,
    localVideoref,
    username,
    video,
    audio,
    screen,
    screenAvailable,
    meetingCode,
    socketIdRef,
    messageHandlerRef,
    sendMessage,
    handleAudio,
    handleVideo,
    handleScreen,
    handleEndCall,
}) {
    const [showChat, setShowChat] = useState(true);
    const [messages, setMessages] = useState([]);
    const [unreadMessages, setUnreadMessages] = useState(0);

    useEffect(() => {
        messageHandlerRef.current = (data, sender, socketIdSender) => {
            setMessages((currentMessages) => [...currentMessages, { sender, data }]);
            if (socketIdSender !== socketIdRef.current && !showChat) {
                setUnreadMessages((count) => count + 1);
            }
        };

        return () => {
            messageHandlerRef.current = null;
        };
    }, [messageHandlerRef, showChat, socketIdRef]);

    const toggleChat = () => {
        if (!showChat) setUnreadMessages(0);
        setShowChat(!showChat);
    };

    const closeChat = () => setShowChat(false);

    return (
        <div className={`${styles.meetingContent} ${showChat ? styles.chatOpen : ''}`}>
            <section className={styles.stageColumn}>
                <MeetingStage
                    videos={videos}
                    localVideoref={localVideoref}
                    username={username}
                    video={video}
                    screen={screen}
                    meetingCode={meetingCode}
                />
                <footer className={styles.controlBar}>
                    <span className={styles.meetingTime}>
                        <span className={styles.liveIndicator} />
                        Live meeting
                    </span>
                    <div className={styles.callControls}>
                        <IconButton
                            aria-label={audio ? 'Mute microphone' : 'Unmute microphone'}
                            title={audio ? 'Mute microphone' : 'Unmute microphone'}
                            onClick={handleAudio}
                            className={audio ? styles.controlButton : styles.controlButtonMuted}
                        >
                            {audio ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>
                        <IconButton
                            aria-label={video ? 'Turn camera off' : 'Turn camera on'}
                            title={video ? 'Turn camera off' : 'Turn camera on'}
                            onClick={handleVideo}
                            className={video ? styles.controlButton : styles.controlButtonMuted}
                        >
                            {video ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>
                        {screenAvailable && (
                            <IconButton
                                aria-label={screen ? 'Stop sharing screen' : 'Share screen'}
                                title={screen ? 'Stop sharing screen' : 'Share screen'}
                                onClick={handleScreen}
                                className={screen ? styles.controlButtonActive : styles.controlButton}
                            >
                                {screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}
                            </IconButton>
                        )}
                        <IconButton
                            aria-label={showChat ? 'Close chat' : 'Open chat'}
                            title={showChat ? 'Close chat' : 'Open chat'}
                            onClick={toggleChat}
                            className={showChat ? styles.controlButtonActive : styles.controlButton}
                        >
                            <Badge badgeContent={unreadMessages} max={999} color="warning">
                                <ChatIcon />
                            </Badge>
                        </IconButton>
                        <IconButton
                            aria-label="Leave meeting"
                            title="Leave meeting"
                            onClick={handleEndCall}
                            className={styles.endCallButton}
                        >
                            <CallEndIcon />
                        </IconButton>
                    </div>
                    <span className={styles.secureLabel}>VibeConnect</span>
                </footer>
            </section>

            {showChat && (
                <aside className={styles.chatPanel}>
                    <div className={styles.chatHeader}>
                        <div>
                            <h2>Meeting chat</h2>
                            <p>Messages shared with everyone</p>
                        </div>
                        <IconButton aria-label="Close chat" onClick={closeChat} className={styles.closeChatButton}>
                            <CloseRoundedIcon />
                        </IconButton>
                    </div>
                    <div className={styles.chatMessages}>
                        {messages.length > 0 ? messages.map((item, index) => (
                            <div className={styles.chatMessage} key={`${index}-${item.sender}`}>
                                <span className={styles.messageSender}>{item.sender}</span>
                                <p>{item.data}</p>
                            </div>
                        )) : (
                            <div className={styles.emptyChat}>
                                <div className={styles.emptyChatIcon}><ChatIcon /></div>
                                <strong>Start the conversation</strong>
                                <span>Messages you send will appear here.</span>
                            </div>
                        )}
                    </div>
                    <ChatComposer onSendMessage={sendMessage} />
                </aside>
            )}
        </div>
    );
}

export default function VideoMeetComponent() {

    const socketRef = useRef(null);
    const socketIdRef = useRef(null);
    const localVideoref = useRef(null);
    const connectionsRef = useRef({});
    const cameraStreamRef = useRef(null);
    const displayStreamRef = useRef(null);
    const callEndedRef = useRef(false);
    const [videoAvailable, setVideoAvailable] = useState(false);
    const [audioAvailable, setAudioAvailable] = useState(false);
    const [video, setVideo] = useState(false);
    const [audio, setAudio] = useState(false);
    const [screen, setScreen] = useState(false);
    const [screenAvailable, setScreenAvailable] = useState(false);
    const [mediaReady, setMediaReady] = useState(false);
    const [askForUsername, setAskForUsername] = useState(true);
    const [username, setUsername] = useState("");
    const [meetingCodeCopyStatus, setMeetingCodeCopyStatus] = useState('idle');
    const [mediaError, setMediaError] = useState('');
    const [meetingError, setMeetingError] = useState('');
    const videoRef = useRef([]);
    const messageHandlerRef = useRef(null);
    const [videos, setVideos] = useState([]);

    const updateRemoteVideo = useCallback((socketId, stream) => {
        setVideos((currentVideos) => {
            const existingVideo = currentVideos.some((video) => video.socketId === socketId);
            const updatedVideos = existingVideo
                ? currentVideos.map((video) => video.socketId === socketId ? { ...video, stream } : video)
                : [...currentVideos, { socketId, stream, autoplay: true, playsinline: true }];
            videoRef.current = updatedVideos;
            return updatedVideos;
        });
    }, []);

    const getOutgoingStream = useCallback(() => {
        const cameraStream = cameraStreamRef.current;
        const videoTrack = displayStreamRef.current?.getVideoTracks()
            .find((track) => track.readyState === 'live')
            ?? cameraStream?.getVideoTracks().find((track) => track.readyState === 'live');
        const audioTracks = cameraStream?.getAudioTracks()
            .filter((track) => track.readyState === 'live') ?? [];
        return new MediaStream([...(videoTrack ? [videoTrack] : []), ...audioTracks]);
    }, []);

    const replaceVideoTrack = useCallback(async (track) => {
        const replacements = [];
        for (const connection of Object.values(connectionsRef.current)) {
            const videoSender = connection.getTransceivers()
                .find((transceiver) => transceiver.receiver.track.kind === 'video')?.sender;
            if (videoSender) replacements.push(videoSender.replaceTrack(track));
        }
        await Promise.all(replacements);
    }, []);

    const stopScreenShare = useCallback(async () => {
        const displayStream = displayStreamRef.current;
        if (!displayStream) {
            setScreen(false);
            return;
        }

        displayStreamRef.current = null;
        displayStream.getTracks().forEach((track) => {
            track.onended = null;
            track.stop();
        });
        setScreen(false);

        const cameraTrack = cameraStreamRef.current?.getVideoTracks()
            .find((track) => track.readyState === 'live') ?? null;
        if (localVideoref.current) {
            localVideoref.current.srcObject = cameraStreamRef.current;
        }
        try {
            await replaceVideoTrack(cameraTrack);
        } catch (error) {
            console.error('Unable to restore the camera after screen sharing:', error);
            setMeetingError('Could not restore your camera. Leave and rejoin the meeting to try again.');
        }
    }, [replaceVideoTrack]);

    const cleanupMeeting = useCallback(() => {
        callEndedRef.current = true;
        socketRef.current?.disconnect();
        socketRef.current = null;
        socketIdRef.current = null;

        Object.values(connectionsRef.current).forEach((connection) => connection.close());
        connectionsRef.current = {};

        [displayStreamRef.current, cameraStreamRef.current].forEach((stream) => {
            stream?.getTracks().forEach((track) => track.stop());
        });
        displayStreamRef.current = null;
        cameraStreamRef.current = null;
        if (localVideoref.current) localVideoref.current.srcObject = null;
    }, []);

    useEffect(() => {
        let cancelled = false;

        const initializeMedia = async () => {
            try {
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error('This browser does not support camera and microphone access.');
                }

                let previewStream;
                try {
                    previewStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                } catch (combinedError) {
                    const fallbackStreams = await Promise.all(
                        [{ video: true }, { audio: true }].map(async (constraints) => {
                            try {
                                return await navigator.mediaDevices.getUserMedia(constraints);
                            } catch (error) {
                                console.warn(`Unable to acquire ${constraints.video ? 'camera' : 'microphone'} access:`, error);
                                return null;
                            }
                        })
                    );
                    const tracks = fallbackStreams.flatMap((stream) => stream?.getTracks() ?? []);
                    if (!tracks.length) throw combinedError;
                    previewStream = new MediaStream(tracks);
                }

                if (cancelled) {
                    previewStream.getTracks().forEach((track) => track.stop());
                    return;
                }

                cameraStreamRef.current = previewStream;
                const hasVideo = previewStream.getVideoTracks().length > 0;
                const hasAudio = previewStream.getAudioTracks().length > 0;
                setVideoAvailable(hasVideo);
                setAudioAvailable(hasAudio);
                setVideo(hasVideo);
                setAudio(hasAudio);
                setScreenAvailable(Boolean(navigator.mediaDevices.getDisplayMedia));
                if (localVideoref.current) localVideoref.current.srcObject = previewStream;
                previewStream.getTracks().forEach((track) => {
                    track.addEventListener('ended', () => {
                        if (track.kind === 'video') {
                            setVideoAvailable(false);
                            setVideo(false);
                            setMediaError('Your camera stopped. Check the device connection and rejoin to use it.');
                        } else if (track.kind === 'audio') {
                            setAudioAvailable(false);
                            setAudio(false);
                            setMediaError('Your microphone stopped. Check the device connection and rejoin to use it.');
                        }
                    }, { once: true });
                });
                if (!hasVideo || !hasAudio) {
                    setMediaError('Some devices are unavailable. You can still join and enable available devices.');
                }
                setMediaReady(true);
            } catch (error) {
                if (!cancelled) {
                    console.error('Unable to initialize meeting devices:', error);
                    setMediaError('Camera or microphone access is unavailable. Check your browser permissions and try again.');
                    setMediaReady(true);
                }
            }
        };

        initializeMedia();
        return () => {
            cancelled = true;
            cleanupMeeting();
        };
    }, [cleanupMeeting]);

    const negotiateConnection = useCallback(async (connection, targetId) => {
        try {
            const offer = await connection.createOffer();
            await connection.setLocalDescription(offer);
            socketRef.current?.emit('signal', targetId, JSON.stringify({ sdp: connection.localDescription }));
        } catch (error) {
            console.error('Unable to establish a peer connection:', error);
        }
    }, []);

    const gotMessageFromServer = useCallback(async (fromId, message) => {
        const connection = connectionsRef.current[fromId];
        if (!connection || fromId === socketIdRef.current) return;

        try {
            const signal = JSON.parse(message);
            if (signal.sdp) {
                await connection.setRemoteDescription(new RTCSessionDescription(signal.sdp));
                if (signal.sdp.type === 'offer') {
                    const answer = await connection.createAnswer();
                    await connection.setLocalDescription(answer);
                    socketRef.current?.emit('signal', fromId, JSON.stringify({ sdp: connection.localDescription }));
                }
            } else if (signal.ice) {
                await connection.addIceCandidate(new RTCIceCandidate(signal.ice));
            }
        } catch (error) {
            console.error('Unable to process meeting signal:', error);
        }
    }, []);

    const addMessage = useCallback((data, sender, socketIdSender) => {
        messageHandlerRef.current?.(data, sender, socketIdSender);
    }, []);

    const connectToSocketServer = useCallback(() => {
        const socket = io(server_url, { reconnection: false });
        socketRef.current = socket;

        socket.on('signal', gotMessageFromServer);
        socket.on('chat-message', addMessage);
        socket.on('meeting-error', (errorMessage) => {
            setMeetingError(errorMessage);
            setAskForUsername(true);
            callEndedRef.current = true;
            videoRef.current = [];
            setVideos([]);
            socket.disconnect();
            if (socketRef.current === socket) socketRef.current = null;
        });
        socket.on('connect_error', (error) => {
            console.error('Unable to connect to the meeting server:', error);
            setMeetingError('Could not connect to the meeting server. Please try again.');
            setAskForUsername(true);
            callEndedRef.current = true;
            socket.disconnect();
            if (socketRef.current === socket) socketRef.current = null;
        });
        socket.on('disconnect', () => {
            socketIdRef.current = null;
            Object.values(connectionsRef.current).forEach((connection) => connection.close());
            connectionsRef.current = {};
            videoRef.current = [];
            if (!callEndedRef.current) {
                callEndedRef.current = true;
                setVideos([]);
                void stopScreenShare();
                setMeetingError('The meeting connection was interrupted. Please rejoin.');
                setAskForUsername(true);
            }
        });
        socket.on('user-left', (id) => {
            connectionsRef.current[id]?.close();
            delete connectionsRef.current[id];
            setVideos((currentVideos) => {
                const updatedVideos = currentVideos.filter((video) => video.socketId !== id);
                videoRef.current = updatedVideos;
                return updatedVideos;
            });
        });
        socket.on('user-joined', (id, clients) => {
            for (const peerId of clients) {
                if (peerId === socket.id || connectionsRef.current[peerId]) continue;

                const connection = new RTCPeerConnection(peerConfigConnections);
                connectionsRef.current[peerId] = connection;
                connection.onicecandidate = (event) => {
                    if (event.candidate) {
                        socket.emit('signal', peerId, JSON.stringify({ ice: event.candidate }));
                    }
                };
                connection.ontrack = (event) => {
                    const stream = event.streams[0] ?? new MediaStream([event.track]);
                    updateRemoteVideo(peerId, stream);
                };

                const outgoingStream = getOutgoingStream();
                for (const kind of ['audio', 'video']) {
                    const track = outgoingStream.getTracks().find((outgoingTrack) => outgoingTrack.kind === kind);
                    if (track) connection.addTrack(track, outgoingStream);
                    else connection.addTransceiver(kind, { direction: 'sendrecv' });
                }
            }

            if (id === socket.id) {
                for (const [peerId, connection] of Object.entries(connectionsRef.current)) {
                    if (peerId !== socket.id) negotiateConnection(connection, peerId);
                }
            }
        });

        socket.on('connect', () => {
            if (callEndedRef.current) {
                socket.disconnect();
                return;
            }
            socketIdRef.current = socket.id;
            socket.emit('join-call', window.location.href);
        });
    }, [addMessage, getOutgoingStream, gotMessageFromServer, negotiateConnection, stopScreenShare, updateRemoteVideo]);

    const navigate = useNavigate();
    const { url: meetingCode } = useParams();

    useEffect(() => {
        if (!localVideoref.current) return;
        if (displayStreamRef.current) {
            localVideoref.current.srcObject = new MediaStream([
                displayStreamRef.current.getVideoTracks()[0],
                ...(cameraStreamRef.current?.getAudioTracks() ?? []),
            ]);
        } else {
            localVideoref.current.srcObject = cameraStreamRef.current;
        }
    }, [askForUsername, screen]);

    const handleVideo = () => {
        const nextVideo = !video;
        const cameraTrack = cameraStreamRef.current?.getVideoTracks()[0];
        if (!cameraTrack || cameraTrack.readyState !== 'live') {
            setMediaError('Camera is unavailable. Check your browser permissions and rejoin.');
            return;
        }
        cameraTrack.enabled = nextVideo;
        setVideo(nextVideo);
    };

    const handleAudio = () => {
        const nextAudio = !audio;
        const microphoneTrack = cameraStreamRef.current?.getAudioTracks()[0];
        if (!microphoneTrack || microphoneTrack.readyState !== 'live') {
            setMediaError('Microphone is unavailable. Check your browser permissions and rejoin.');
            return;
        }
        microphoneTrack.enabled = nextAudio;
        setAudio(nextAudio);
    };

    const handleScreen = async () => {
        if (displayStreamRef.current) {
            await stopScreenShare();
            return;
        }
        if (!navigator.mediaDevices?.getDisplayMedia) {
            setMeetingError('Screen sharing is not supported by this browser.');
            return;
        }

        try {
            const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            if (callEndedRef.current) {
                displayStream.getTracks().forEach((track) => track.stop());
                return;
            }

            const displayTrack = displayStream.getVideoTracks()[0];
            if (!displayTrack) {
                displayStream.getTracks().forEach((track) => track.stop());
                setMeetingError('No screen or window was selected for sharing.');
                return;
            }

            displayStreamRef.current = displayStream;
            displayTrack.onended = () => { void stopScreenShare(); };
            const previewStream = new MediaStream([
                displayTrack,
                ...(cameraStreamRef.current?.getAudioTracks() ?? []),
            ]);
            if (localVideoref.current) localVideoref.current.srcObject = previewStream;
            try {
                await replaceVideoTrack(displayTrack);
            } catch (error) {
                await stopScreenShare();
                throw error;
            }
            if (displayStreamRef.current !== displayStream) return;
            setMeetingError('');
            setScreen(true);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Unable to start screen sharing:', error);
                setMeetingError('Could not start screen sharing. Check your browser permissions and try again.');
            }
        }
    };

    const handleEndCall = () => {
        cleanupMeeting();
        navigate('/home');
    };

    let sendMessage = (message) => {
        if (!message.trim() || !socketRef.current?.connected) return false;
        socketRef.current.emit('chat-message', message, username)
        return true;
    }

    const connect = () => {
        if (!mediaReady) return;
        callEndedRef.current = false;
        setMeetingError('');
        setAskForUsername(false);
        connectToSocketServer();
    }

    const copyMeetingCode = async () => {
        try {
            await navigator.clipboard.writeText(meetingCode);
            setMeetingCodeCopyStatus('copied');
        } catch (error) {
            console.error("Unable to copy meeting code:", error);
            setMeetingCodeCopyStatus('error');
        }
    };

    return (
        <main className={askForUsername ? styles.lobbyPage : styles.meetingPage}>
            {askForUsername ? (
                <div className={styles.lobbyShell}>
                    <button className={styles.backButton} onClick={() => navigate('/home')}>
                        <ArrowBackRoundedIcon />
                        Back to dashboard
                    </button>
                    <section className={styles.lobbyCard}>
                        <div className={styles.previewColumn}>
                            <div className={styles.previewHeading}>
                                <span className={styles.liveIndicator} />
                                <span>Camera preview</span>
                            </div>
                            <div className={styles.previewFrame}>
                                <video ref={localVideoref} autoPlay muted playsInline />
                                {!videoAvailable && (
                                    <div className={styles.previewFallback}>Camera preview unavailable</div>
                                )}
                                <span className={styles.previewName}>{username || 'You'}</span>
                            </div>
                            <div className={styles.deviceStatus}>
                                <span className={videoAvailable ? styles.statusAvailable : styles.statusUnavailable}>
                                    <VideocamIcon /> {videoAvailable ? 'Camera ready' : 'Camera unavailable'}
                                </span>
                                <span className={audioAvailable ? styles.statusAvailable : styles.statusUnavailable}>
                                    <MicIcon /> {audioAvailable ? 'Microphone ready' : 'Microphone unavailable'}
                                </span>
                            </div>
                        </div>

                        <div className={styles.lobbyForm}>
                            <div className={styles.lobbyBrand}>
                                <span className={styles.brandIcon}><VideoCallRoundedIcon /></span>
                                <span>VibeConnect</span>
                            </div>
                            <span className={styles.lobbyEyebrow}>You’re almost there</span>
                            <h1>Join the conversation.</h1>
                            <p className={styles.lobbyDescription}>
                                Choose the name others will see when you join this meeting.
                            </p>
                            {mediaError && <p className={styles.meetingError} role="alert">{mediaError}</p>}
                            {meetingError && <p className={styles.meetingError} role="alert">{meetingError}</p>}
                            <div className={styles.meetingCodeField}>
                                <label className={styles.nameLabel} htmlFor="meeting-code-to-copy">Meeting code</label>
                                <div className={styles.meetingCodeControl}>
                                    <input
                                        id="meeting-code-to-copy"
                                        className={styles.meetingCodeInput}
                                        type="text"
                                        value={meetingCode || ''}
                                        readOnly
                                        onFocus={(event) => event.currentTarget.select()}
                                        aria-label="Meeting code to share"
                                    />
                                    <Button
                                        className={styles.copyMeetingCodeButton}
                                        onClick={copyMeetingCode}
                                        startIcon={meetingCodeCopyStatus === 'copied' ? <CheckRoundedIcon /> : <ContentCopyRoundedIcon />}
                                        disabled={!meetingCode}
                                    >
                                        {meetingCodeCopyStatus === 'copied' ? 'Copied' : 'Copy code'}
                                    </Button>
                                </div>
                                <span className={`${styles.copyMeetingCodeHint} ${meetingCodeCopyStatus === 'error' ? styles.copyMeetingCodeError : ''}`} role="status">
                                    {meetingCodeCopyStatus === 'copied'
                                        ? 'Meeting code copied to clipboard.'
                                        : meetingCodeCopyStatus === 'error'
                                            ? 'Could not copy automatically. Select the code above and copy it.'
                                            : 'Share this code so others can join.'}
                                </span>
                            </div>
                            <label className={styles.nameLabel} htmlFor="meeting-username">Your name</label>
                            <input
                                id="meeting-username"
                                type="text"
                                placeholder="Enter your name"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && username.trim() && mediaReady) connect();
                                }}
                                autoComplete="name"
                            />
                            <Button
                                variant="contained"
                                onClick={connect}
                                disabled={!username.trim() || !mediaReady}
                                className={styles.connectButton}
                                fullWidth
                            >
                                {mediaReady ? 'Join meeting' : 'Checking devices…'}
                                <ArrowBackRoundedIcon className={styles.joinArrow} />
                            </Button>
                            <p className={styles.lobbyFootnote}>By joining, your camera and microphone will be shared according to your device settings.</p>
                        </div>
                    </section>
                </div>
            ) : (
                <div className={styles.meetingShell}>
                    <header className={styles.meetingHeader}>
                        <div className={styles.meetingBrand}>
                            <span className={styles.brandIcon}><VideoCallRoundedIcon /></span>
                            <span>VibeConnect</span>
                        </div>
                        <div className={styles.roomDetails}>
                            <span className={styles.roomTitle}>Meeting room</span>
                            <span className={styles.roomCode}>{meetingCode || 'Meeting'}</span>
                        </div>
                        <div className={styles.headerActions}>
                            <span className={styles.connectedStatus}><span /> In the meeting</span>
                            <Button className={styles.leaveButton} onClick={handleEndCall} startIcon={<CallEndIcon />}>
                                Leave
                            </Button>
                        </div>
                    </header>
                    {(meetingError || mediaError) && (
                        <p className={styles.meetingError} role="alert">{meetingError || mediaError}</p>
                    )}

                    <MeetingRoomContent
                        videos={videos}
                        localVideoref={localVideoref}
                        username={username}
                        video={video}
                        audio={audio}
                        screen={screen}
                        screenAvailable={screenAvailable}
                        meetingCode={meetingCode}
                        socketIdRef={socketIdRef}
                        messageHandlerRef={messageHandlerRef}
                        sendMessage={sendMessage}
                        handleAudio={handleAudio}
                        handleVideo={handleVideo}
                        handleScreen={handleScreen}
                        handleEndCall={handleEndCall}
                    />
                </div>
            )}
        </main>
    )
}