import { AuthProvider, useAuth } from './auth/AuthContext'
import { AuthPage } from './pages/AuthPage'
import { BoardPage } from './pages/BoardPage'
import { ThemeProvider } from './theme/ThemeContext'

function AppContent() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return <p>Loading…</p>
  }

  if (!user) {
    return <AuthPage />
  }

  return <BoardPage user={user} onLogout={logout} />
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
