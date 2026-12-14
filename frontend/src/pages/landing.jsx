import React from 'react';
import { useNavigate } from 'react-router-dom';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import '../App.css'

export default function Landingpage() {
    const router = useNavigate();
    const joinAsGuest = () => {
        router(`/home/guest-${crypto.randomUUID()}`);
    };

    return (
        <main className="landing-page">
            <nav className="landing-nav" aria-label="Primary navigation">
                <button className="brand" onClick={() => router("/")} aria-label="VibeConnect home">
                    <span className="brand-mark"><VideoCallRoundedIcon /></span>
                    <span>VibeConnect</span>
                </button>
                <div className="landing-nav-actions">
                    <button className="nav-link" onClick={() => router("/auth")}>Sign in</button>
                    <button className="nav-primary" onClick={() => router("/auth")}>
                        Get started
                        <ArrowForwardRoundedIcon />
                    </button>
                </div>
            </nav>

            <section className="landing-hero">
                <div className="hero-copy">
                    <div className="eyebrow">
                        <span className="eyebrow-dot" />
                        Meet naturally, from anywhere
                    </div>
                    <h1>Make every conversation feel <span>closer.</span></h1>
                    <p className="hero-description">
                        Beautiful, simple video meetings for the people and conversations that matter.
                    </p>
                    <div className="hero-actions">
                        <button className="hero-primary" onClick={() => router("/auth")}>
                            Start a meeting
                            <ArrowForwardRoundedIcon />
                        </button>
                        <button className="hero-secondary" onClick={joinAsGuest}>
                            Join as guest
                        </button>
                    </div>
                    <div className="trust-row">
                        <span><LockRoundedIcon /> Secure meetings</span>
                        <span><ChatBubbleOutlineRoundedIcon /> Built-in chat</span>
                    </div>
                </div>

                <div className="hero-visual" aria-label="VibeConnect video meeting preview">
                    <div className="visual-glow visual-glow-one" />
                    <div className="visual-glow visual-glow-two" />
                    <div className="meeting-window">
                        <div className="meeting-topbar">
                            <div className="meeting-dots"><span /><span /><span /></div>
                            <div className="meeting-status"><span /> Meeting in progress</div>
                        </div>
                        <div className="meeting-grid">
                            <div className="participant participant-main">
                                <img src="/mobile.png" alt="" />
                                <div className="participant-name">Alex</div>
                            </div>
                            <div className="participant participant-small participant-one">
                                <div className="avatar avatar-coral">M</div>
                                <div className="participant-name">Maya</div>
                            </div>
                            <div className="participant participant-small participant-two">
                                <div className="avatar avatar-blue">J</div>
                                <div className="participant-name">Jordan</div>
                            </div>
                        </div>
                        <div className="meeting-controls">
                            <span className="control-button">◼</span>
                            <span className="control-button">◉</span>
                            <span className="control-button control-end">⌒</span>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    )
}
