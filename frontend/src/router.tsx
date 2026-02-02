import { createBrowserRouter } from 'react-router-dom'
import App from './App'
import Dashboard from './pages/Dashboard'
import Reviews from './pages/Reviews'
import ReviewDetail from './pages/ReviewDetail'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <App />,
      children: [
        { index: true, element: <Dashboard /> },
        { path: 'reviews', element: <Reviews /> },
        { path: 'review/:id', element: <ReviewDetail /> },
        { path: 'settings', element: <Settings /> },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  {
    // The type definitions for future flags may lag behind; cast to any to opt-in safely.
    future: ({
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    } as any),
  }
)
