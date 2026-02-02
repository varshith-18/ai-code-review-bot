import { Link } from 'react-router-dom'

export default function NotFound(){
  return (
    <div className="text-center py-10">
      <h1 className="text-3xl font-bold mb-3">404</h1>
      <p className="text-muted-foreground mb-6">Page not found.</p>
      <Link to="/" className="text-blue-600 hover:underline">Go back home</Link>
    </div>
  )
}
