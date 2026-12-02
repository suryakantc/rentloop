
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

function Auth({ onClose }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleRegister(event) {
    event.preventDefault();

    setMessage('');
    setIsError(false);
    setLoading(true);

    let error;

    if (isLogin) {
      // Login existing user
      const result = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      error = result.error;

      if (!error && result.data?.session) {
        setMessage('Login successful!');
        onClose?.();
      }
    } else {
      // Register new user
      const result = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      error = result.error;

      if (!error) {
        if (result.data?.session) {
          setMessage('Registration successful!');
          onClose?.();
        } else {
          setMessage('Registration successful! Check your email for confirmation.');
        }
      }
    }

    setLoading(false);

    if (error) {
      setIsError(true);
      setMessage(error.message);
    }
  }

  return (
    <div
      className="auth-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <form className="auth-form" onSubmit={handleRegister}>
        <button
          type="button"
          className="auth-close-btn"
          aria-label="Close login and registration modal"
          onClick={() => onClose?.()}
        >
          ×
        </button>

        <h2 id="auth-modal-title">
          {isLogin ? 'Welcome Back!' : 'Create your RentLoop account'}
        </h2>

        <p className="auth-subtitle">
          {isLogin
            ? 'Login to continue using RentLoop.'
            : 'Join RentLoop and start renting smarter.'}
        </p>

        {!isLogin && (
          <>
            <label htmlFor="auth-full-name">Full Name</label>
            <input
              id="auth-full-name"
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </>
        )}

        <label htmlFor="auth-email">Email Address</label>
        <input
          id="auth-email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          type="password"
          placeholder={isLogin ? 'Enter your password' : 'Create a password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Register'}
        </button>

        <div className="auth-switch">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage('');
              setIsError(false);
            }}
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </div>

        {message && (
          <p
            className={`auth-message ${
              isError ? 'auth-message-error' : 'auth-message-success'
            }`}
          >
            {message}
          </p>
        )}
      </form>
    </div>
  );
}

export default Auth;
