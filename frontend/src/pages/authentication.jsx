import * as React from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Typography from '@mui/material/Typography';
import Snackbar from '@mui/material/Snackbar';
import { AuthContext } from '../contexts/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function Authentication() {
    const [username, setUsername] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [name, setName] = React.useState("");
    const [error, setError] = React.useState("");
    const [message, setMessage] = React.useState("");

    const [formState, setFormState] = React.useState(0);
    const [open, setOpen] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const navigate = useNavigate();

    const { handleRegister, handleLogin } = React.useContext(AuthContext);

    const handelAuth = async () => {
        setLoading(true);
        setError("");
        try {
            if (formState === 0) {
                await handleLogin(username, password);
            }
            if (formState === 1) {
                let result = await handleRegister(name, username, password);
                setUsername("");
                setMessage(result);
                setOpen(true);
                setError("");
                setFormState(0);
                setPassword("");
            }
        } catch (err) {
            const serverMessage = err.response?.data?.message;
            if (typeof serverMessage === "string" && serverMessage.trim()) {
                setError(serverMessage);
            } else if (err.message?.includes("VITE_PROD_BACKEND_URL")) {
                setError(err.message);
            } else if (!err.response) {
                setError("Unable to reach the login service. Check the backend URL and try again.");
            } else {
                setError("The login service returned an unexpected response. Verify the production backend URL.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <button className="auth-back" onClick={() => navigate("/")}>
                <ArrowBackRoundedIcon />
                Back to home
            </button>

            <section className="auth-shell">
                <aside className="auth-story">
                    <div className="auth-brand">
                        <span className="brand-mark"><VideoCallRoundedIcon /></span>
                        <span>VibeConnect</span>
                    </div>
                    <div className="auth-quote">
                        <div className="quote-mark">“</div>
                        <p>Good conversations deserve a comfortable place to happen.</p>
                        <span>Stay connected, wherever you are.</span>
                    </div>
                </aside>

                <div className="auth-card">
                    <div className="auth-heading">
                        <Typography component="h1" variant="h4">
                            {formState === 0 ? 'Welcome back' : 'Create your account'}
                        </Typography>
                        <p>
                            {formState === 0
                                ? 'Sign in to join or manage your meetings.'
                                : 'A few details and you’ll be ready to connect.'}
                        </p>
                    </div>

                    <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
                        <button
                            className={formState === 0 ? 'active' : ''}
                            onClick={() => { setFormState(0); setError(""); }}
                            role="tab"
                            aria-selected={formState === 0}
                        >
                            Sign in
                        </button>
                        <button
                            className={formState === 1 ? 'active' : ''}
                            onClick={() => { setFormState(1); setError(""); }}
                            role="tab"
                            aria-selected={formState === 1}
                        >
                            Create account
                        </button>
                    </div>

                    <form className="auth-form" onSubmit={(event) => { event.preventDefault(); handelAuth(); }}>
                        {formState === 1 && (
                            <TextField
                                fullWidth
                                label="Full name"
                                value={name}
                                required
                                onChange={(e) => setName(e.target.value)}
                            />
                        )}
                        <TextField
                            fullWidth
                            label="Username"
                            value={username}
                            required
                            onChange={(e) => setUsername(e.target.value)}
                        />
                        <TextField
                            fullWidth
                            label="Password"
                            type="password"
                            value={password}
                            required
                            onChange={(e) => setPassword(e.target.value)}
                        />

                        {error && <div className="auth-error" role="alert">{error}</div>}

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            disabled={loading}
                            className="auth-submit"
                        >
                            {loading
                                ? 'Please wait…'
                                : formState === 0 ? 'Sign in' : 'Create account'}
                        </Button>
                    </form>
                </div>
            </section>
            <Snackbar open={open} autoHideDuration={4000} message={message} />
        </main>
    );
}

