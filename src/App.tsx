import { useEffect, useState } from 'react'
import { getHealth, type HealthResponse } from './api/client'
import './App.css'

function App() {
  // The `<HealthResponse | null>` here is a TypeScript generic: it tells
  // useState exactly what this state can hold (either a HealthResponse
  // object, or null before the fetch resolves). Without it, TS would infer
  // the type from the initial value alone (`null`) and complain later when
  // we try to read `.status` off it.
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>notes-web</h1>
      {error && <p style={{ color: 'red' }}>Backend error: {error}</p>}
      {!error && !health && <p>Checking backend…</p>}
      {health && (
        <pre>{JSON.stringify(health, null, 2)}</pre>
      )}
    </main>
  )
}

export default App
