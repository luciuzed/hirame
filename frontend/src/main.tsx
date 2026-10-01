import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App'
import { ACCENT_COLOR, DEFAULT_COLOR, PRIMARY_COLOR } from './config'

document.documentElement.style.setProperty('--color-ink', DEFAULT_COLOR)
document.documentElement.style.setProperty('--color-primary', PRIMARY_COLOR)
document.documentElement.style.setProperty('--color-accent', ACCENT_COLOR)

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
