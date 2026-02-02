import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import './index.css'
import { ToastRootProvider } from '@/components/ui/toaster'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastRootProvider>
      <RouterProvider
        router={router}
        future={({
          // Opt into React Router v7 behavior ahead of time to silence warnings
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        } as any)}
      />
    </ToastRootProvider>
  </StrictMode>
)
