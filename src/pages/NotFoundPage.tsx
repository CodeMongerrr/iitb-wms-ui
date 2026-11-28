import { Link } from 'react-router-dom'
import { FloorMark } from '../components/Icons'

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <FloorMark size={64} />
      <h1>This slot is empty</h1>
      <p className="muted">Nothing is stored at this address.</p>
      <div className="actions">
        <Link className="button primary" to="/app">Open the console</Link>
        <Link className="button" to="/">Home</Link>
      </div>
    </main>
  )
}
