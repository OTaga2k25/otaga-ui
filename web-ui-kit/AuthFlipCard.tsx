'use client';
import { CSSProperties, useState } from 'react';

export type AuthFlipCardProps = {
  onLogin?: (email: string, password: string) => void;
  onSignUp?: (name: string, email: string, password: string) => void;
};

const MAIN        = '#323232';
const INPUT_FOCUS = '#2d8cf0';
const BG          = '#fff';

export function AuthFlipCard({ onLogin, onSignUp }: AuthFlipCardProps) {
  const [isSignUp, setIsSignUp]         = useState(false);
  const [loginEmail, setLoginEmail]     = useState('');
  const [loginPwd, setLoginPwd]         = useState('');
  const [signName, setSignName]         = useState('');
  const [signEmail, setSignEmail]       = useState('');
  const [signPwd, setSignPwd]           = useState('');
  const [focused, setFocused]           = useState('');

  const inputStyle = (key: string): CSSProperties => ({
    width: 250,
    height: 40,
    borderRadius: 5,
    border: `2px solid ${focused === key ? INPUT_FOCUS : MAIN}`,
    backgroundColor: BG,
    boxShadow: `4px 4px ${MAIN}`,
    fontSize: 15,
    fontWeight: 600,
    color: MAIN,
    padding: '5px 10px',
    outline: 'none',
    boxSizing: 'border-box',
  });

  const btnStyle: CSSProperties = {
    margin: '20px 0',
    width: 120,
    height: 40,
    borderRadius: 5,
    border: `2px solid ${MAIN}`,
    backgroundColor: BG,
    boxShadow: `4px 4px ${MAIN}`,
    fontSize: 17,
    fontWeight: 600,
    color: MAIN,
    cursor: 'pointer',
    transition: 'all 0.1s',
  };

  const faceBase: CSSProperties = {
    padding: 20,
    position: 'absolute',
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    background: 'lightgrey',
    gap: 20,
    borderRadius: 5,
    border: `2px solid ${MAIN}`,
    boxSizing: 'border-box',
  };

  const labelBtn: CSSProperties = {
    fontSize: 14, fontWeight: 600, color: MAIN, cursor: 'pointer',
    background: 'none', border: 'none', padding: 0, fontFamily: 'inherit',
  };

  // The face turned away must not be reachable with Tab or by screen readers
  const hideWhen = (hidden: boolean) => (el: HTMLDivElement | null) => {
    if (el) el.inert = hidden;
  };

  const onBtnDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.boxShadow = 'none';
    e.currentTarget.style.transform = 'translate(3px,3px)';
  };
  const onBtnUp = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.boxShadow = `4px 4px ${MAIN}`;
    e.currentTarget.style.transform = 'none';
  };

  return (
    <div style={{ fontFamily: 'sans-serif' }}>

      {/* ── Toggle ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 30 }}>
        <button
          type="button"
          onClick={() => setIsSignUp(false)}
          aria-pressed={!isSignUp}
          style={{ ...labelBtn, textDecoration: !isSignUp ? 'underline' : 'none' }}
        >
          Log in
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={isSignUp}
          aria-label="Sign up"
          style={{ position: 'relative', width: 50, height: 20, cursor: 'pointer', flexShrink: 0, padding: 0, border: 'none', background: 'none' }}
          onClick={() => setIsSignUp(s => !s)}
        >
          {/* track */}
          <span style={{
            position: 'absolute', inset: 0, borderRadius: 5,
            border: `2px solid ${MAIN}`, boxShadow: `4px 4px ${MAIN}`,
            backgroundColor: isSignUp ? INPUT_FOCUS : BG,
            transition: '0.3s',
          }} />
          {/* thumb */}
          <span style={{
            position: 'absolute', width: 20, height: 20, boxSizing: 'border-box',
            border: `2px solid ${MAIN}`, borderRadius: 5,
            bottom: 2, left: -2,
            backgroundColor: BG, boxShadow: `0 3px 0 ${MAIN}`,
            transition: '0.3s',
            transform: isSignUp ? 'translateX(30px)' : 'translateX(0)',
            zIndex: 1,
          }} />
        </button>

        <button
          type="button"
          onClick={() => setIsSignUp(true)}
          aria-pressed={isSignUp}
          style={{ ...labelBtn, textDecoration: isSignUp ? 'underline' : 'none' }}
        >
          Sign up
        </button>
      </div>

      {/* ── Card ── */}
      <div style={{ perspective: 1000 }}>
        <div style={{
          width: 300,
          height: isSignUp ? 390 : 350,
          position: 'relative',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.8s, height 0.3s',
          transform: isSignUp ? 'rotateY(180deg)' : 'rotateY(0deg)',
        } as CSSProperties}>

          {/* Front — Log in */}
          <div ref={hideWhen(isSignUp)} aria-hidden={isSignUp} style={{ ...faceBase, boxShadow: isSignUp ? 'none' : `4px 4px ${MAIN}` }}>
            <div style={{ fontSize: 25, fontWeight: 900, textAlign: 'center', color: MAIN }}>Log in</div>
            <form
              onSubmit={e => { e.preventDefault(); onLogin?.(loginEmail, loginPwd); }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}
            >
              <input
                placeholder="Email" type="email" aria-label="Email" autoComplete="email" name="email"
                value={loginEmail} onChange={e => setLoginEmail(e.target.value)}
                onFocus={() => setFocused('le')} onBlur={() => setFocused('')}
                style={inputStyle('le')}
              />
              <input
                placeholder="Password" type="password" aria-label="Password" autoComplete="current-password" name="password"
                value={loginPwd} onChange={e => setLoginPwd(e.target.value)}
                onFocus={() => setFocused('lp')} onBlur={() => setFocused('')}
                style={inputStyle('lp')}
              />
              <button type="submit" style={btnStyle} onMouseDown={onBtnDown} onMouseUp={onBtnUp} onMouseLeave={onBtnUp}>
                Let's go!
              </button>
            </form>
          </div>

          {/* Back — Sign up */}
          <div ref={hideWhen(!isSignUp)} aria-hidden={!isSignUp} style={{ ...faceBase, boxShadow: `4px 4px ${MAIN}`, transform: 'rotateY(180deg)' }}>
            <div style={{ fontSize: 25, fontWeight: 900, textAlign: 'center', color: MAIN }}>Sign up</div>
            <form
              onSubmit={e => { e.preventDefault(); onSignUp?.(signName, signEmail, signPwd); }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}
            >
              <input
                placeholder="Name" type="text" aria-label="Name" autoComplete="name" name="name"
                value={signName} onChange={e => setSignName(e.target.value)}
                onFocus={() => setFocused('sn')} onBlur={() => setFocused('')}
                style={inputStyle('sn')}
              />
              <input
                placeholder="Email" type="email" aria-label="Email" autoComplete="email" name="email"
                value={signEmail} onChange={e => setSignEmail(e.target.value)}
                onFocus={() => setFocused('se')} onBlur={() => setFocused('')}
                style={inputStyle('se')}
              />
              <input
                placeholder="Password" type="password" aria-label="Password" autoComplete="new-password" name="new-password"
                value={signPwd} onChange={e => setSignPwd(e.target.value)}
                onFocus={() => setFocused('sp')} onBlur={() => setFocused('')}
                style={inputStyle('sp')}
              />
              <button type="submit" style={btnStyle} onMouseDown={onBtnDown} onMouseUp={onBtnUp} onMouseLeave={onBtnUp}>
                Confirm!
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
