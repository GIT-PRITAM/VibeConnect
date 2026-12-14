import React, { useEffect, useRef, useState } from 'react'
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

var connections = {};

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

const MeetingStage = React.memo(function MeetingStage({ videos, localVideoref, username, video, meetingCode }) {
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
                    {!video && <span className={styles.videoOffOverlay}><VideocamOffIcon /></span>}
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

    var socketRef = useRef();
    let socketIdRef = useRef();
    let localVideoref = useRef();
    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);
    let [video, setVideo] = useState([]);
    let [audio, setAudio] = useState();
    let [screen, setScreen] = useState();
    let [screenAvailable, setScreenAvailable] = useState();
    let [askForUsername, setAskForUsername] = useState(true);
    let [username, setUsername] = useState("");
    const [meetingCodeCopyStatus, setMeetingCodeCopyStatus] = useState('idle');
    const videoRef = useRef([])
    const messageHandlerRef = useRef(null)
    let [videos, setVideos] = useState([])

    useEffect(() => {
        getPermissions();

    }, [])

    let getDisplayMedia = () => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDisplayMediaSuccess)
                    .then((stream) => { })
                    .catch((e) => console.log(e))
            }
        }
    }

    const getPermissions = async () => {
        try {
            const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoPermission) {
                setVideoAvailable(true);

            } else {
                setVideoAvailable(false);

            }

            const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (audioPermission) {
                setAudioAvailable(true);

            } else {
                setAudioAvailable(false);

            }

            if (navigator.mediaDevices.getDisplayMedia) {
                setScreenAvailable(true);
            } else {
                setScreenAvailable(false);
            }

            if (videoAvailable || audioAvailable) {
                const userMediaStream = await navigator.mediaDevices.getUserMedia({ video: videoAvailable, audio: audioAvailable });
                if (userMediaStream) {
                    window.localStream = userMediaStream;
                    if (localVideoref.current) {
                        localVideoref.current.srcObject = userMediaStream;
                    }
                }
            }
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();


        }
    }, [video, audio])

    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        connectToSocketServer();

    }

    let getUserMediaSuccess = (stream) => {
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {

                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setVideo(false);
            setAudio(false);

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            for (let id in connections) {
                connections[id].addStream(window.localStream)

                connections[id].createOffer().then((description) => {
                    connections[id].setLocalDescription(description)
                        .then(() => {
                            socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                        })
                        .catch(e => console.log(e))
                })
            }
        })
    }

    let getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .then((stream) => { })
                .catch((e) => console.log(e))
        } else {
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { }
        }
    }

    let getDisplayMediaSuccess = (stream) => {
        console.log("HERE")
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false)

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            getUserMedia()

        })
    }

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message)

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                            }).catch(e => console.log(e))
                        }).catch(e => console.log(e))
                    }
                }).catch(e => console.log(e))
            }

            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e))
            }
        }
    }

    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false })

        socketRef.current.on('signal', gotMessageFromServer)

        socketRef.current.on('connect', () => {
            socketRef.current.emit('join-call', window.location.href)
            socketIdRef.current = socketRef.current.id

            socketRef.current.on('chat-message', addMessage)

            socketRef.current.on('user-left', (id) => {
                setVideos((videos) => videos.filter((video) => video.socketId !== id))
            })

            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {

                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections)

                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                        }
                    }


                    connections[socketListId].onaddstream = (event) => {
                        console.log("BEFORE:", videoRef.current);
                        console.log("FINDING ID: ", socketListId);

                        let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                        if (videoExists) {
                            console.log("FOUND EXISTING");

                            setVideos(videos => {
                                const updatedVideos = videos.map(video =>
                                    video.socketId === socketListId ? { ...video, stream: event.stream } : video
                                );
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        } else {

                            console.log("CREATING NEW");
                            let newVideo = {
                                socketId: socketListId,
                                stream: event.stream,
                                autoplay: true,
                                playsinline: true
                            };

                            setVideos(videos => {
                                const updatedVideos = [...videos, newVideo];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        }
                    };



                    if (window.localStream !== undefined && window.localStream !== null) {
                        connections[socketListId].addStream(window.localStream)
                    } else {
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                        connections[socketListId].addStream(window.localStream)
                    }
                })

                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue

                        try {
                            connections[id2].addStream(window.localStream)
                        } catch (e) { }

                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        })
                    }
                }
            })
        })
    }

    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }

    let handleVideo = () => {
        setVideo(!video);

    }
    let handleAudio = () => {
        setAudio(!audio)

    }

    useEffect(() => {
        if (screen !== undefined) {
            getDisplayMedia();
        }
    }, [screen])
    let handleScreen = () => {
        setScreen(!screen);
    }

    const navigate = useNavigate();
    const { url: meetingCode } = useParams();


    let handleEndCall = () => {
        try {
            let tracks = localVideoref.current.srcObject.getTracks()
            tracks.forEach(track => track.stop())
        } catch (e) { }
        // window.location.href = "/home"
        navigate('/home');
    }

    const addMessage = (data, sender, socketIdSender) => {
        messageHandlerRef.current?.(data, sender, socketIdSender);
    };

    let sendMessage = (message) => {
        if (!message.trim() || !socketRef.current) return false;
        socketRef.current.emit('chat-message', message, username)
        return true;
    }

    let connect = () => {
        setAskForUsername(false);
        getMedia();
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
                                    if (e.key === 'Enter' && username.trim()) connect();
                                }}
                                autoComplete="name"
                            />
                            <Button
                                variant="contained"
                                onClick={connect}
                                disabled={!username.trim()}
                                className={styles.connectButton}
                                fullWidth
                            >
                                Join meeting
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