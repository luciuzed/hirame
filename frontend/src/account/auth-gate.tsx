import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Account } from '../../../packages/shared/auth'
import { sessionExpiredEvent } from '../api/http'
import { discardAccountSaveQueues, flushAccountSaveQueues } from '../canvas/use-autosave'
import { logout, sessionQuery } from './account-api'
import { AuthPage } from './auth-page'

export function AuthGate({
  children,
}: {
  children: (account: Account, onLogout: () => Promise<void>) => ReactNode
}) {
  const client = useQueryClient()
  const session = useQuery(sessionQuery)
  const activeAccount = session.data?.user
  const lastAccount = useRef<string>(undefined)
  const accountId = activeAccount?.id

  useEffect(() => {
    const previous = lastAccount.current
    if (previous && previous !== accountId) {
      discardAccountSaveQueues(previous)
      client.removeQueries({ queryKey: ['workspaces', previous] })
      client.removeQueries({ queryKey: ['workspace', previous] })
      if (!accountId) window.history.replaceState(null, '', '/login')
    }
    lastAccount.current = accountId
    if (
      accountId &&
      (window.location.pathname === '/login' || window.location.pathname === '/register')
    ) {
      window.history.replaceState(null, '', '/')
    }
  }, [accountId, client])

  useEffect(() => {
    const expire = () => {
      void client.invalidateQueries({ queryKey: sessionQuery.queryKey })
    }
    window.addEventListener(sessionExpiredEvent, expire)
    return () => window.removeEventListener(sessionExpiredEvent, expire)
  }, [client])

  async function endSession() {
    if (accountId) await flushAccountSaveQueues(accountId)
    await logout()
    await client.cancelQueries({ queryKey: sessionQuery.queryKey })
    window.history.replaceState(null, '', '/login')
    client.setQueryData(sessionQuery.queryKey, { user: null })
  }

  function startSession(user: Account) {
    void client.cancelQueries({ queryKey: sessionQuery.queryKey })
    window.history.replaceState(null, '', '/')
    client.setQueryData(sessionQuery.queryKey, { user })
  }

  if (activeAccount) return children(activeAccount, endSession)
  if (session.isPending)
    return (
      <main className="account-page">
        <p role="status">Checking your session…</p>
      </main>
    )
  if (session.isError && !session.data)
    return (
      <main className="account-page">
        <section className="account-card floating-panel">
          <h1>Can’t reach Hirame</h1>
          <p className="modal-description form-error">{session.error.message}</p>
          <button type="button" className="secondary-button" onClick={() => void session.refetch()}>
            Try again
          </button>
        </section>
      </main>
    )
  return <AuthPage isRegistration={window.location.pathname === '/register'} onSuccess={startSession} />
}
