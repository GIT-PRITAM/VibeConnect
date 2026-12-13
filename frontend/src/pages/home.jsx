import React, { useContext, useState } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import RestoreIcon from '@mui/icons-material/Restore';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { TextField } from '@mui/material';
import { AuthContext } from '../contexts/AuthContext';
import '../App.css';

function HomeComponent() {
    const navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState('');
    const [joinError, setJoinError] = useState('');
    const { addToUserHistory } = useContext(AuthContext);

    const createMeetingCode = () => {
        const part = Math.random().toString(36).slice(2, 8).toUpperCase();
        return `VIBE-${part}`;
    };

    const handleJoinVideoCall = async () => {
        const code = meetingCode.trim();
        if (!code) {
            setJoinError('Enter a meeting code to continue.');
            return;
        }
        setJoinError('');
        try {
            await addToUserHistory(code);
        } catch {
            // Joining should remain available even if history persistence fails.
        }
        navigate(`/home/${encodeURIComponent(code)}`);
    };

    const handleCreateMeeting = async () => {
        const code = createMeetingCode();
        setMeetingCode(code);
        try {
            await addToUserHistory(code);
        } catch {
            // Joining should remain available even if history persistence fails.
        }
        navigate(`/home/${encodeURIComponent(code)}`);
    };

    return (
        <main className="home-page">
            <nav className="home-nav" aria-label="Account navigation">
                <button className="home-brand" onClick={() => navigate("/home")} aria-label="VibeConnect home">
                    <span className="brand-mark"><VideoCallRoundedIcon /></span>
                    <span>VibeConnect</span>
                </button>
                <div className="home-nav-actions">
                    <button className="history-button" onClick={() => navigate("/history")}>
                        <RestoreIcon />
                        History
                    </button>
                    <button
                        className="logout-button"
                        onClick={() => {
                            localStorage.removeItem("token");
                            navigate("/auth");
                        }}
                    >
                        <LogoutRoundedIcon />
                        <span>Log out</span>
                    </button>
                </div>
            </nav>

            <section className="home-content">
                <header className="home-heading">
                    <p className="home-kicker">Your meeting space</p>
                    <h1>Good to see you.</h1>
                    <p>Start a new conversation or join one that’s already waiting.</p>
                </header>

                <div className="meeting-action-grid">
                    <section className="meeting-card create-card">
                        <div className="meeting-card-icon create-icon">
                            <VideoCallRoundedIcon />
                        </div>
                        <div>
                            <span className="card-label">New meeting</span>
                            <h2>Start a conversation</h2>
                            <p>Create an instant meeting and share the code with anyone.</p>
                        </div>
                        <button className="create-meeting-button" onClick={handleCreateMeeting}>
                            <AddRoundedIcon />
                            Create meeting
                        </button>
                    </section>

                    <section className="meeting-card join-card">
                        <div>
                            <span className="card-label">Join a meeting</span>
                            <h2>Enter a meeting code</h2>
                            <p>Use the code shared by the meeting organizer.</p>
                        </div>
                        <div className="join-form">
                            <TextField
                                onChange={(e) => {
                                    setMeetingCode(e.target.value);
                                    setJoinError('');
                                }}
                                value={meetingCode}
                                id="meeting-code"
                                label="Meeting code"
                                variant="outlined"
                                fullWidth
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleJoinVideoCall();
                                }}
                            />
                            {joinError && <p className="join-error" role="alert">{joinError}</p>}
                            <button className="join-meeting-button" onClick={handleJoinVideoCall}>
                                Join meeting
                                <ArrowForwardRoundedIcon />
                            </button>
                        </div>
                    </section>
                </div>

                <button
                    className="history-callout"
                    onClick={() => navigate("/history")}
                >
                    <span className="history-callout-icon"><RestoreIcon /></span>
                    <span>
                        <strong>Meeting history</strong>
                        <small>View and rejoin previous conversations</small>
                    </span>
                    <ContentCopyRoundedIcon className="history-arrow" />
                </button>
            </section>
        </main>
    );
}

export default withAuth(HomeComponent);
