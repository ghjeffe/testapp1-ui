import { useState, type FormEvent } from 'react'
import './App.css'

interface GreetingResponse {
  message: string
}

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:18081'

function isGreetingResponse(value: unknown): value is GreetingResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

function App() {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function getGreeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setIsLoading(true)

    try {
      const query = new URLSearchParams({ name })
      const response = await fetch(
        `${apiBaseUrl.replace(/\/$/, '')}/api/greeting?${query}`,
      )

      if (!response.ok) {
        throw new Error(`The API returned an error (${response.status}).`)
      }

      const result: unknown = await response.json()
      if (!isGreetingResponse(result)) {
        throw new Error('The API returned an unexpected response.')
      }

      setMessage(result.message)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not get a greeting from the API.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="card">
      <p className="eyebrow">A small React + C# example</p>
      <h1>Get a greeting</h1>
      <p className="intro">
        Enter your name. The React page will ask the C# API for a greeting.
      </p>

      <form onSubmit={getGreeting}>
        <label htmlFor="name">Your name</label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Ada"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Asking the API…' : 'Get a greeting'}
        </button>
      </form>

      <p className={error ? 'result error' : 'result'} role="status" aria-live="polite">
        {isLoading ? 'Loading…' : message || error}
      </p>
      <p className="api-hint">
        API endpoint: <code>/api/greeting?name=Ada</code>
      </p>
    </main>
  )
}

export default App
