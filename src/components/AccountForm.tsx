import { useState, type FormEvent } from 'react';
import { ArrowRight, FolderLock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { sessionApi, type Account } from '../services/api';

export type AccountMode = 'login' | 'signup';

export function AccountForm({ mode, onMode, onLogin, onClose, initialError }: {
  mode: AccountMode;
  onMode: (mode: AccountMode) => void;
  onLogin: (account: Account) => void;
  onClose: () => void;
  initialError?: string;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(initialError ?? '');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      if (signup) {
        const result = await sessionApi.signup(email, password);
        setMessage(result.message);
        setPassword('');
      } else {
        onLogin(await sessionApi.login(email, password));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { url } = await sessionApi.google();
      window.location.assign(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Google sign-in could not start.');
      setBusy(false);
    }
  }

  return <section className="panel account-page" aria-labelledby="account-title">
    <aside className="account-intro">
      <p className="account-brand"><img src="/icons/studio-192.png" width="30" height="30" alt="" className="rounded-md" /> Legacy Review Studio</p>
      <h2>Your private<br className="account-break" /> review workspace</h2>
      <p>Upload or paste source code, inspect findings and reopen past reviews from your history.</p>
      <div className="account-preview" aria-hidden="true">
        <div><span /><span /><span /><strong>DiscountCalculator.java</strong></div>
        <pre><i>1</i><code>if (billAmount &gt; 1000) &#123;</code>{'\n'}<i>2</i><code>  return billAmount - 100;</code>{'\n'}<i>3</i><code>&#125;</code></pre>
        <p><ShieldCheck size={15} /> Review the boundary at exactly 1,000</p>
      </div>
      <p className="account-private"><FolderLock size={16} aria-hidden="true" /> Reviews are visible to your account.</p>
    </aside>
    <div className="account-content">
      <div className="account-email-icon"><Mail size={21} aria-hidden="true" /></div>
      <h1 id="account-title">{signup ? 'Create your account' : 'Sign in to the studio'}</h1>
      <button type="button" className="secondary account-google" disabled={busy} onClick={continueWithGoogle}>
        <LogIn size={17} aria-hidden="true" /> Continue with Google
      </button>
      <p className="account-email-divider">{signup ? 'Or register with email' : 'Or sign in with email'}</p>
      <form onSubmit={submit}>
      <label>Email
        <input autoFocus type="email" required autoComplete="email" maxLength={254}
          value={email} onChange={event => setEmail(event.target.value)} />
      </label>
      <label>Password
        <input type="password" required minLength={signup ? 8 : undefined} maxLength={128}
          autoComplete={signup ? 'new-password' : 'current-password'}
          value={password} onChange={event => setPassword(event.target.value)} />
      </label>
      {signup && <p>Use at least eight characters and verify your email before signing in.</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button type="submit" className="primary account-submit" disabled={busy}>
        {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} aria-hidden="true" />
      </button>
      </form>
      <div className="account-actions">
        <button type="button" className="secondary" disabled={busy}
          onClick={() => onMode(signup ? 'login' : 'signup')}>
          {signup ? 'I already have an account' : 'Create an account'}
        </button>
        <button type="button" className="secondary" disabled={busy} onClick={onClose}>Explore Benchmark Demo</button>
      </div>
    </div>
  </section>;
}
