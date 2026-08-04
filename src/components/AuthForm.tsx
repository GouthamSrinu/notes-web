import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Spinner } from './Spinner';

// A union type: `mode` can only ever be exactly one of these two literal
// strings, nothing else. Assigning setMode('signup') anywhere would be a
// compile error -- TypeScript checks the exact set of allowed values, not
// just "some string".
type Mode = 'login' | 'register';

export function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err) {
      // `err` from a catch block is typed `unknown` in TypeScript (it could
      // be anything -- JS lets you `throw` any value at all, not just
      // Error objects). `instanceof Error` narrows it: inside this branch,
      // TypeScript knows `err` really is an Error and lets us read
      // `err.message` safely. Without the check, reading `.message` on an
      // `unknown` would be a compile error.
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-700 dark:focus:border-neutral-500';

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-70 flex-col gap-3">
      <h2 className="mb-1 text-lg font-medium">
        {mode === 'login' ? 'Log in' : 'Create an account'}
      </h2>

      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
        className={inputClass}
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
        className={inputClass}
      />

      {error && <p className="m-0 text-sm text-red-500">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="flex items-center justify-center gap-2 rounded-md bg-black py-2 text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {submitting && <Spinner className="h-4 w-4" />}
        {submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Register'}
      </button>

      <button
        type="button"
        onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        className="text-sm text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
      >
        {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Log in'}
      </button>
    </form>
  );
}
