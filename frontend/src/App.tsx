import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '@/components/Sidebar'
import RobotAssistant from '@/components/RobotAssistant'
import { Toaster } from '@/components/ui/toaster'

export default function App(){
  const loc = useLocation();
  const navigate = useNavigate();
  const showBack = loc.pathname !== '/';

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <Sidebar />
      <main className="flex-1 p-6">
        {showBack && (
          <div className="mb-4">
            <button
              className="text-sm text-blue-600 hover:underline"
              onClick={() => navigate(-1)}
            >
              ← Back
            </button>
          </div>
        )}
        {/* Route content */}
        <Outlet />
      </main>
      <RobotAssistant />
      <Toaster />
    </div>
  )
}
