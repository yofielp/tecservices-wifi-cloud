import { createClient } from '@supabase/supabase-js';
import PortalClientForm from './PortalClientForm';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function createServerSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );
}

function normalizeSocials(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw)
    .map(([key, val]) => {
      if (typeof val === 'string') return [key, val];
      if (val && typeof val === 'object') return [key, val.url || ''];
      return [key, ''];
    })
    .filter(([, url]) => Boolean(url && String(url).trim()));
}

export default async function PortalPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = (await searchParams) || {};
  const supabase = createServerSupabase();

  const { data: site, error } = await supabase
    .from('sites')
    .select('*, organizations(id, name, nit, primary_color, accent_color, secondary_color)')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !site) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', fontFamily: 'system-ui, sans-serif', background: '#f1f5f9' }}>
        <div style={{ maxWidth: 420, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 20, padding: '1.5rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Portal no encontrado</h1>
          <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.5rem' }}>
            No existe una sede activa con el identificador <code>{slug}</code>.
          </p>
        </div>
      </main>
    );
  }

  const org = site.organizations || {};
  const primary = site.primary_color || org.primary_color || '#0f172a';
  const accent = site.accent_color || org.accent_color || '#2563eb';
  const soft = site.secondary_color || org.secondary_color || '#eff6ff';

  const inc = site.incentives_config || {};
  const coupon = inc.coupon || {};
  const socialLinks = normalizeSocials(site.socials);

  return (
    <main
      style={{
        '--brand-primary': primary,
        '--brand-accent': accent,
        '--brand-soft': soft,
        minHeight: '100vh',
        background: `radial-gradient(circle at top, ${soft} 0%, #f8fafc 52%, #e2e8f0 100%)`,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        color: '#0f172a',
        padding: '1.25rem 1rem 2.5rem'
      }}
    >
      <div style={{ maxWidth: 460, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
        <header
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 20,
            padding: '0.95rem 1.1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem',
            boxShadow: '0 10px 25px -18px rgba(15,23,42,0.35)'
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: primary,
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 900,
              fontSize: '1rem',
              flexShrink: 0
            }}
          >
            {(site.name || 'WF').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1.2 }}>{site.name}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {org.name || 'Tecservices Wi-Fi Cloud'}
              {site.address ? ` · ${site.address}` : ''}
            </div>
          </div>
        </header>

        {(site.show_banner ?? true) && (
          <section
            style={{
              background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
              color: '#fff',
              borderRadius: 22,
              padding: '1.3rem',
              boxShadow: '0 18px 34px -18px rgba(15,23,42,0.5)'
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.68rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                background: 'rgba(255,255,255,0.2)',
                padding: '0.22rem 0.65rem',
                borderRadius: 999,
                marginBottom: '0.55rem'
              }}
            >
              Zona Wi-Fi Verificada
            </span>
            <h1 style={{ fontSize: '1.32rem', fontWeight: 900, lineHeight: 1.2 }}>
              {site.banner_title || '¡Conéctate al Wi-Fi Gratis!'}
            </h1>
            <p style={{ fontSize: '0.88rem', opacity: 0.94, marginTop: '0.45rem', lineHeight: 1.45 }}>
              {site.banner_subtitle || 'Regístrate para navegar y reclama tu beneficio en caja.'}
            </p>
            {(site.show_cta ?? true) && site.cta_url && (
              <a
                href={site.cta_url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-block',
                  marginTop: '0.9rem',
                  background: '#fff',
                  color: primary,
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  padding: '0.55rem 0.95rem',
                  borderRadius: 12,
                  textDecoration: 'none'
                }}
              >
                {site.cta_text || 'Ver Oferta'}
              </a>
            )}
          </section>
        )}

        <section
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 20,
            padding: '1.2rem',
            boxShadow: '0 10px 24px -18px rgba(15,23,42,0.3)'
          }}
        >
          <PortalClientForm
            siteId={site.id}
            primary={primary}
            accent={accent}
            soft={soft}
            couponEnabled={coupon.enabled ?? true}
            couponTitle={coupon.title || 'Bono Bienvenida Wi-Fi'}
            couponValue={coupon.value || '10% DCTO'}
            couponDays={Number(coupon.valid_days) || 15}
            legalText={inc.extra_legal_clauses || 'Autorizo el tratamiento de mis datos personales conforme a la Ley 1581 de 2012.'}
            hotspotParams={{
              mac: sp.mac || '',
              ip: sp.ip || '',
              linkLogin: sp.link_login || '',
              linkOrig: sp.link_orig || ''
            }}
          />
        </section>

        {(site.show_contact ?? true) && (site.phone || site.schedule) && (
          <footer
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              padding: '0.85rem 1.05rem',
              fontSize: '0.78rem',
              color: '#475569',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '0.6rem',
              flexWrap: 'wrap'
            }}
          >
            <span>{site.phone ? `Tel: ${site.phone}` : ''}</span>
            <span>{site.schedule || ''}</span>
          </footer>
        )}

        {(site.show_socials ?? true) && socialLinks.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {socialLinks.map(([network, url]) => (
              <a
                key={network}
                href={url}
                target="_blank"
                rel="noreferrer"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: primary,
                  background: '#fff',
                  border: '1px solid #cbd5e1',
                  padding: '0.35rem 0.78rem',
                  borderRadius: 999,
                  textDecoration: 'none',
                  textTransform: 'capitalize'
                }}
              >
                {network}
              </a>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
