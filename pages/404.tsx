export default function Custom404() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'white', background: '#0b0e1a' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Page not found</h1>
        <p style={{ opacity: 0.7 }}>The page you are looking for does not exist.</p>
      </div>
    </div>
  )
}
