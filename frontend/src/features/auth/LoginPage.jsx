import { useEffect, useState } from 'react';
import { Logos } from '../../components/Logos';
import { useApp } from '../../context/AppContext';

export function LoginPage() {
  const {
    schedules,
    isRegistering,
    toggleReg,
    login,
    sendRegisterOtp,
    register,
    requestPasswordReset,
    resetPassword,
  } = useApp();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [contact, setContact] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpNotice, setDemoOtpNotice] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);

  const [showPw, setShowPw] = useState(false);
  const [brgy, setBrgy] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password recovery state
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetUsername, setResetUsername] = useState('');
  const [resetContact, setResetContact] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');
  const [resetDemoCode, setResetDemoCode] = useState('');

  useEffect(() => {
    if (!brgy && schedules.length > 0) {
      setBrgy(schedules[0].id);
    }
  }, [brgy, schedules]);

  const clearAuthFields = () => {
    setName('');
    setUsername('');
    setPassword('');
    setContact('');
    setOtpCode('');
    setDemoOtpNotice('');
    setShowPw(false);
    setError('');
  };

  const handleToggleMode = () => {
    clearAuthFields();
    setIsResetMode(false);
    toggleReg();
  };

  const handleOpenReset = () => {
    setError('');
    setIsResetMode(true);
    setResetStep(1);
    setResetUsername(username || '');
    setResetContact('');
    setResetOtp('');
    setResetNewPw('');
    setResetDemoCode('');
  };

  const handleCloseReset = () => {
    setError('');
    setIsResetMode(false);
    setResetStep(1);
    setResetDemoCode('');
  };

  const handleDemoFill = (u, p) => {
    setError('');
    setUsername(u);
    setPassword(p);
  };

  const handleSendRegOtp = async () => {
    setError('');
    setSendingOtp(true);
    try {
      const res = await sendRegisterOtp(contact);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDemoOtpNotice(`Prototype demo verification code sent to ${res.contact}: ${res.demoCode}`);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = isRegistering
        ? await register({
            name,
            username,
            password,
            brgy: brgy || schedules[0]?.id || '',
            contact,
            otpCode,
          })
        : await login(username, password);

      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await requestPasswordReset({
        username: resetUsername,
        contact: resetContact,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResetDemoCode(res.demoCode);
      setResetStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await resetPassword({
        username: resetUsername,
        otpCode: resetOtp,
        newPassword: resetNewPw,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setUsername(resetUsername);
      setPassword('');
      handleCloseReset();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-split">
      <section className="login-art">
        <div className="art-center">
          <Logos />
          <h1>C.A.L.A.U.A.N.</h1>
          <span className="art-line" />
          <p>
            Community Alerts for Litter, Area Updates,
            <br />
            And Neighborhood
          </p>
          <p className="place">Calauan, Laguna</p>
        </div>
        <div className="art-foot">
          Serving {schedules.length} barangays of Calauan · Sama-sama para sa malinis na bayan
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <span className="eyebrow">
            <i />
            Garbage Collection System
          </span>

          {isResetMode ? (
            <>
              <h2>Reset password</h2>
              <p className="muted" style={{ marginTop: 6 }}>
                {resetStep === 1
                  ? 'Enter your username and registered email or mobile number'
                  : 'Enter the 6-digit verification code and your new password'}
              </p>

              {resetStep === 1 ? (
                <form onSubmit={handleResetRequest} autoComplete="off">
                  <label className="f">
                    Username
                    <input
                      className="input"
                      required
                      maxLength={30}
                      placeholder="e.g. maria"
                      value={resetUsername}
                      onChange={(e) => {
                        setError('');
                        setResetUsername(e.target.value);
                      }}
                    />
                  </label>
                  <label className="f">
                    Registered email or PH mobile
                    <input
                      className="input"
                      required
                      maxLength={60}
                      placeholder="e.g. maria@calauan.local or 09171234502"
                      value={resetContact}
                      onChange={(e) => {
                        setError('');
                        setResetContact(e.target.value);
                      }}
                    />
                  </label>

                  {error ? (
                    <div className="err" role="alert">
                      {error}
                    </div>
                  ) : null}

                  <div className="btn-group" style={{ marginTop: 18 }}>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={handleCloseReset}
                    >
                      Back to log in
                    </button>
                    <button className="btn sm" disabled={submitting}>
                      {submitting ? 'Sending...' : 'Send reset code'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} autoComplete="off">
                  {resetDemoCode ? (
                    <div className="demo-otp-box" role="status">
                      Demo verification code for <b>@{resetUsername}</b>:{' '}
                      <code>{resetDemoCode}</code>
                    </div>
                  ) : null}
                  <label className="f">
                    6-digit verification code
                    <input
                      className="input"
                      required
                      maxLength={6}
                      placeholder="Enter 6-digit code"
                      value={resetOtp}
                      onChange={(e) => {
                        setError('');
                        setResetOtp(e.target.value);
                      }}
                    />
                  </label>
                  <label className="f">
                    New password
                    <input
                      className="input"
                      type="password"
                      required
                      minLength={4}
                      placeholder="At least 4 characters"
                      value={resetNewPw}
                      onChange={(e) => {
                        setError('');
                        setResetNewPw(e.target.value);
                      }}
                    />
                  </label>

                  {error ? (
                    <div className="err" role="alert">
                      {error}
                    </div>
                  ) : null}

                  <div className="btn-group" style={{ marginTop: 18 }}>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => setResetStep(1)}
                    >
                      ← Back
                    </button>
                    <button className="btn sm" disabled={submitting}>
                      {submitting ? 'Updating...' : 'Reset password'}
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <>
              <h2>{isRegistering ? 'Create account' : 'Welcome back'}</h2>
              <p className="muted" style={{ marginTop: 6 }}>
                {isRegistering
                  ? 'Register as a resident and verify your contact info'
                  : 'Log in to see your collection schedule'}
              </p>

              <form onSubmit={handleAuthSubmit} autoComplete="off">
                {isRegistering ? (
                  <label className="f">
                    Full name
                    <input
                      className="input"
                      name="name"
                      required
                      maxLength={50}
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => {
                        setError('');
                        setName(e.target.value);
                      }}
                    />
                  </label>
                ) : null}

                <label className="f">
                  Username
                  <input
                    className="input"
                    name="username"
                    required
                    maxLength={30}
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => {
                      setError('');
                      setUsername(e.target.value);
                    }}
                  />
                </label>

                <label className="f">
                  Password
                  <span className="pw">
                    <input
                      className="input"
                      type={showPw ? 'text' : 'password'}
                      name="password"
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setError('');
                        setPassword(e.target.value);
                      }}
                    />
                    <button
                      type="button"
                      className="eye"
                      aria-pressed={showPw}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPw((prev) => !prev)}
                    >
                      {showPw ? 'Hide' : 'Show'}
                    </button>
                  </span>
                </label>

                {!isRegistering ? (
                  <div style={{ textAlign: 'right', marginTop: 6 }}>
                    <button
                      type="button"
                      className="btn link small"
                      style={{ padding: 0 }}
                      onClick={handleOpenReset}
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : null}

                {isRegistering ? (
                  <>
                    <label className="f">
                      Barangay
                      <select
                        className="input"
                        name="brgy"
                        value={brgy}
                        onChange={(e) => setBrgy(e.target.value)}
                      >
                        {schedules.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="f">
                      Email or PH mobile number
                      <div className="otp-row">
                        <input
                          className="input"
                          name="contact"
                          required
                          maxLength={60}
                          placeholder="e.g. juan@email.com or 09171234567"
                          value={contact}
                          onChange={(e) => {
                            setError('');
                            setContact(e.target.value);
                          }}
                        />
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={sendingOtp}
                          onClick={handleSendRegOtp}
                        >
                          {sendingOtp ? 'Sending...' : 'Send code'}
                        </button>
                      </div>
                    </label>

                    {demoOtpNotice ? (
                      <div className="demo-otp-box" role="status">
                        {demoOtpNotice}
                      </div>
                    ) : null}

                    <label className="f">
                      Verification code
                      <input
                        className="input"
                        name="otpCode"
                        required
                        maxLength={6}
                        placeholder="Enter 6-digit code"
                        value={otpCode}
                        onChange={(e) => {
                          setError('');
                          setOtpCode(e.target.value);
                        }}
                      />
                    </label>
                  </>
                ) : null}

                {error ? (
                  <div className="err" role="alert">
                    {error}
                  </div>
                ) : null}

                <button className="btn block" style={{ marginTop: 18 }} disabled={submitting}>
                  {submitting
                    ? isRegistering
                      ? 'Creating account...'
                      : 'Logging in...'
                    : isRegistering
                      ? 'Verify & Register'
                      : 'Log in'}
                </button>
              </form>

              <p className="muted" style={{ textAlign: 'center', marginTop: 14 }}>
                {isRegistering ? 'May account na?' : 'No account yet?'}{' '}
                <button type="button" className="btn link" onClick={handleToggleMode}>
                  {isRegistering ? 'Log in' : 'Register'}
                </button>
              </p>

              {!isRegistering ? (
                <div className="demo">
                  <b>Demo accounts</b> (i-click para ma-fill)
                  <div className="opts">
                    <button type="button" onClick={() => handleDemoFill('maria', 'maria123')}>
                      Resident
                    </button>
                    <button type="button" onClick={() => handleDemoFill('jun', 'jun123')}>
                      Collector
                    </button>
                    <button type="button" onClick={() => handleDemoFill('admin', 'admin123')}>
                      Admin
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}

          <p className="foot">Demo version · sample data only</p>
        </div>
      </section>
    </div>
  );
}
