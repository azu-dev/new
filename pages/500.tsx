export default function Custom500() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'white', background: '#0b0e1a' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Server error</h1>
        <p style={{ opacity: 0.7 }}>Something went wrong. Please try again later.</p>
      </div>
    </div>
  )
}
