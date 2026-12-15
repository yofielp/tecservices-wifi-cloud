import Link from 'next/link';

export default function HomePage() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ maxWidth: 460, width: '100%', background: '#fff', borderRadius: 16, padding: 32, boxShadow: '0 10px 25px rgba(0,0,0,0.06)', textAlign: 'center' }}>
        <h1 style={{ fontSize: 24, marginBottom: 8 }}>Tecservices Wi-Fi Cloud</h1>
        <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>
          Plataforma multi-cliente para portales cautivos MikroTik, captura con Ley 1581 y cupones comerciales.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/p/la-victoria" style={{ background: '#dc2626', color: '#fff', padding: '12px 18px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            Probar Portal Piloto
          </Link>
          <Link href="/admin" style={{ background: '#0f172a', color: '#fff', padding: '12px 18px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            Entrar al Panel Admin
          </Link>
        </div>
      </div>
    </main>
  );
}
