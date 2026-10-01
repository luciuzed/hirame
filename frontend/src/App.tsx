import { useState } from 'react'
import { AuthGate } from './account/auth-gate'
import { AccountSettings } from './account/account-settings'

export default function App() {
  const [open, setOpen] = useState(false)

  return (
    <AuthGate>
      {(user, logout) => (
        <main className="account-page">
          <section className="account-card floating-panel">
            <h1>@{user.username}</h1>
            <button className="primary-button" onClick={() => setOpen(true)}>
              Account settings
            </button>
            {open && (
              <AccountSettings
                username={user.username}
                onClose={() => setOpen(false)}
                onLogout={async () => {
                  await logout()
                  setOpen(false)
                }}
              />
            )}
          </section>
        </main>
      )}
    </AuthGate>
  )
}
