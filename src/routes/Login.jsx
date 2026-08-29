import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../lib/auth.jsx'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'

function useSetupStatus() {
  return useQuery({
    queryKey: ['setup-status'],
    queryFn: async () => {
      const { count, error } = await supabase.from('users').select('*', { count: 'exact', head: true })
      if (error) throw error
      return { needsSetup: (count ?? 0) === 0 }
    },
    enabled: isSupabaseConfigured,
    retry: false,
  })
}

function Field({ label, ...inputProps }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        className="w-full rounded-lg border border-gray-300 bg-white text-gray-900 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        {...inputProps}
      />
    </div>
  )
}

function RegisterFirstAdmin({ onDone }) {
  const { registerFirstAdmin } = useAuth()
  const [username, setUsername] = useState('')
  const [passcode, setPasscode] = useState('')
  const [confirmPasscode, setConfirmPasscode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (passcode.length < 6) {
      setError('Passcode must be at least 6 characters.')
      return
    }
    if (passcode !== confirmPasscode) {
      setError('Passcodes do not match.')
      return
    }

    setBusy(true)
    try {
      await registerFirstAdmin(username.trim(), passcode)
      onDone()
    } catch (err) {
      setError(err.message || 'Could not create the admin account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Create the admin account</h1>
        <p className="text-sm text-gray-500">No accounts exist yet — set up the first admin to get started.</p>
      </div>

      <Field
        label="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoComplete="username"
        required
      />
      <Field
        label="Passcode"
        type="password"
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
        autoComplete="new-password"
        minLength={6}
        required
      />
      <Field
        label="Confirm passcode"
        type="password"
        value={confirmPasscode}
        onChange={(e) => setConfirmPasscode(e.target.value)}
        autoComplete="new-password"
        minLength={6}
        required
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-indigo-600 text-white py-2 font-medium hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? 'Creating account...' : 'Create admin account'}
      </button>
    </form>
  )
}

function SignIn() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const profile = await login(username, passcode)
      navigate(profile.role === 'admin' ? '/admin' : '/referee')
    } catch {
      setError('Invalid username or passcode.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Sign in</h1>
        <p className="text-sm text-gray-500">Admin &amp; referee access</p>
      </div>

      <Field
        label="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoComplete="username"
        required
      />
      <Field
        label="Passcode"
        type="password"
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
        autoComplete="current-password"
        required
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-indigo-600 text-white py-2 font-medium hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? 'Signing in...' : 'Sign in'}
      </button>

      <Link to="/leaderboard" className="block text-center text-sm text-indigo-600 hover:underline">
        View public leaderboard
      </Link>
    </form>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const setupStatus = useSetupStatus()

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      {setupStatus.isLoading ? (
        <p className="text-gray-500">Loading...</p>
      ) : setupStatus.data?.needsSetup ? (
        <RegisterFirstAdmin onDone={() => navigate('/admin')} />
      ) : (
        <SignIn />
      )}
    </div>
  )
}
