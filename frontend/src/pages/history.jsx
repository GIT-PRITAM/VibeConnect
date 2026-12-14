import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import styles from '../styles/history.module.css';
import withAuth from '../utils/withAuth';

function History() {
    const { getHistoryOfUser } = useContext(AuthContext);
    const [meetings, setMeetings] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const routeTo = useNavigate();

    const loadHistory = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const history = await getHistoryOfUser();
            setMeetings(Array.isArray(history) ? history : []);
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                'We couldn’t load your meeting history. Check your connection and try again.'
            );
        } finally {
            setLoading(false);
        }

    }, [getHistoryOfUser]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const filteredMeetings = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return meetings;
        return meetings.filter((meeting) => meeting.meetingCode?.toLowerCase().includes(query));
    }, [meetings, search]);

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return 'Date unavailable';
        return new Intl.DateTimeFormat(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        }).format(date);
    };

    return (
        <main className={styles.page}>
            <header className={styles.topbar}>
                <button className={styles.brand} onClick={() => routeTo('/home')}>
                    <span className={styles.brandMark}><VideoCallRoundedIcon /></span>
                    <span>VibeConnect</span>
                </button>
                <button className={styles.backButton} onClick={() => routeTo('/home')}>
                    <ArrowBackRoundedIcon />
                    Back to home
                </button>
            </header>

            <section className={styles.content}>
                <div className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>YOUR ACTIVITY</span>
                        <h1>Meeting history</h1>
                        <p>Pick up where your last conversation left off.</p>
                    </div>
                    <div className={styles.totalCard} aria-live="polite">
                        <span className={styles.totalIcon}><HistoryRoundedIcon /></span>
                        <span className={styles.totalCopy}>
                            <strong>{loading ? '—' : meetings.length}</strong>
                            <small>{meetings.length === 1 ? 'meeting saved' : 'meetings saved'}</small>
                        </span>
                    </div>
                </div>

                <div className={styles.listHeader}>
                    <div>
                        <h2>Recent meetings</h2>
                        <p>{loading ? 'Fetching your activity…' : `${filteredMeetings.length} ${filteredMeetings.length === 1 ? 'meeting' : 'meetings'}`}</p>
                    </div>
                    <label className={styles.searchBox}>
                        <SearchRoundedIcon />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search meeting code"
                            aria-label="Search meeting history by code"
                            disabled={loading || Boolean(error)}
                        />
                        {search && (
                            <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                                <CloseRoundedIcon />
                            </button>
                        )}
                    </label>
                </div>

                <section className={styles.meetingList} aria-live="polite" aria-busy={loading}>
                    {loading && (
                        <div className={styles.loadingState} role="status">
                            <div className={styles.loaderVisual}>
                                <span className={styles.loaderOrbit} />
                                <span className={styles.loaderCore}><HistoryRoundedIcon /></span>
                            </div>
                            <strong>Gathering your meetings</strong>
                            <span className={styles.loadingHint}>Your recent conversations are on their way</span>
                            <div className={styles.progressTrack}><span /></div>
                            <div className={styles.skeletonList} aria-hidden="true">
                                {[0, 1, 2].map((item) => (
                                    <div className={styles.skeletonRow} key={item}>
                                        <span />
                                        <div><i /><i /></div>
                                        <b />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {!loading && error && (
                        <div className={styles.messageState} role="alert">
                            <span className={styles.stateIcon}><HistoryRoundedIcon /></span>
                            <h3>History didn’t load</h3>
                            <p>{error}</p>
                            <button className={styles.retryButton} onClick={loadHistory}>
                                <ReplayRoundedIcon />
                                Try again
                            </button>
                        </div>
                    )}

                    {!loading && !error && meetings.length === 0 && (
                        <div className={styles.messageState}>
                            <span className={styles.stateIcon}><VideoCallRoundedIcon /></span>
                            <h3>Your next conversation starts here</h3>
                            <p>Your meeting activity will appear here after you join a meeting.</p>
                            <button className={styles.retryButton} onClick={() => routeTo('/home')}>
                                Go to meetings
                            </button>
                        </div>
                    )}

                    {!loading && !error && meetings.length > 0 && filteredMeetings.length === 0 && (
                        <div className={styles.messageState}>
                            <span className={styles.stateIcon}><SearchRoundedIcon /></span>
                            <h3>No matching meetings</h3>
                            <p>Try a different meeting code or clear your search.</p>
                            <button className={styles.retryButton} onClick={() => setSearch('')}>
                                Clear search
                            </button>
                        </div>
                    )}

                    {!loading && !error && filteredMeetings.map((meeting, index) => (
                        <article className={styles.meetingRow} key={meeting._id || `${meeting.meetingCode}-${meeting.date}-${index}`}>
                            <span className={styles.meetingIcon}><VideoCallRoundedIcon /></span>
                            <div className={styles.meetingDetails}>
                                <span className={styles.meetingLabel}>Meeting code</span>
                                <strong>{meeting.meetingCode || 'Untitled meeting'}</strong>
                            </div>
                            <div className={styles.meetingDate}>
                                <CalendarMonthRoundedIcon />
                                <span>{formatDate(meeting.date)}</span>
                            </div>
                            <button
                                className={styles.joinAgain}
                                onClick={() => routeTo(`/home/${encodeURIComponent(meeting.meetingCode)}`)}
                                disabled={!meeting.meetingCode}
                            >
                                Join again
                                <ArrowBackRoundedIcon />
                            </button>
                        </article>
                    ))}
                </section>
            </section>
        </main>
    );
}

export default withAuth(History);
