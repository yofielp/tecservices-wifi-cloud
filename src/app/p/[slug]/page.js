'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function CaptivePortalContent() {
  const { slug } = useParams();
  const searchParams = useSearchParams();

  const mac = searchParams.get('mac') || '';
  const ip = searchParams.get('ip') || '';
  const linkLogin = searchParams.get('link_login') || '';
  const linkOrig = searchParams.get('link_orig') || '';

  const [site, setSite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    phoneWhatsapp: '',
    email: '',
    consentWhatsapp: false,
    consentSms: false,
    consentEmail: false,
  });

  useEffect(() => {
    async function loadSite() {
      const { data } = await supabase
        .from('sites')
        .select('*, organizations(name, nit)')
        .eq('slug', slug)
        .eq('active', true)
        .single();
      setSite(data);
      setLoading(false);
    }
    if (slug) loadSite();
  }, [slug]);

  async function handleConnect(e) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/portal/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteSlug: slug,
          ...form,
          macAddress: mac,
          ipAddress: ip,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo conectar');

      setResult(data);

      if (linkLogin) {
        setTimeout(() => {
          const mkForm = document.getElementById('mikrotik-auth-form');
          if (mkForm) mkForm.submit();
        }, 1800);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Cargando Wi-Fi...</div>;
  if (!site) return <div style={{ padding: 40, textAlign: 'center' }}>Punto Wi-Fi no disponible.</div>;

  const couponCfg = site.incentives_config?.coupon;

  return (
    <div style={{ maxWidth: 430, margin: '0 auto', minHeight: '100vh', background: '#fff', boxShadow: '0 0 30px rgba(0,0,0,0.06)' }}>
      <div style={{ background: site.primary_color, color: '#fff', padding: '22px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: 12, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 1 }}>Wi-Fi Gratuito</div>
        <h1 style={{ fontSize: 20, margin: '4px 0 0' }}>{site.name}</h1>
      </div>

      <div style={{ padding: 20 }}>
        {site.show_banner && (
          <div style={{ background: `linear-gradient(135deg, ${site.primary_color}, ${site.accent_color})`, color: '#fff', borderRadius: 14, padding: 18, marginBottom: 18 }}>
            <h2 style={{ fontSize: 17, margin: '0 0 6px' }}>{site.banner_title}</h2>
            <p style={{ fontSize: 13, margin: '0 0 12px', opacity: 0.92 }}>{site.banner_subtitle}</p>
            {site.show_cta && site.cta_url && (
              <a href={site.cta_url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', background: '#fff', color: site.primary_color, padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                {site.cta_text || 'Ver promoción'}
              </a>
            )}
          </div>
        )}

        {result ? (
          <div style={{ textAlign: 'center', padding: '20px 10px' }}>
            <div style={{ background: '#dcfce7', color: '#166534', padding: 14, borderRadius: 12, fontWeight: 700, marginBottom: 16 }}>
              ¡Conexión Autorizada! Disfruta tu internet gratis.
            </div>
            {result.coupon && (
              <div style={{ border: `2px dashed ${site.accent_color}`, borderRadius: 14, padding: 16, marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>{result.coupon.title}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: site.accent_color, margin: '4px 0' }}>{result.coupon.benefit_value}</div>
                <div style={{ background: '#f1f5f9', padding: '8px 12px', borderRadius: 8, fontFamily: 'monospace', fontSize: 18, fontWeight: 700 }}>
                  {result.coupon.code}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
                  Compra mínima: ${Number(result.coupon.min_purchase_cop).toLocaleString('es-CO')} COP
                </div>
              </div>
            )}
            {linkLogin && (
              <form id="mikrotik-auth-form" method="post" action={linkLogin}>
                <input type="hidden" name="username" value={result.hotspot.username} />
                <input type="hidden" name="password" value={result.hotspot.password} />
                <input type="hidden" name="dst" value={linkOrig || result.hotspot.redirectUrl} />
                <button type="submit" style={{ background: site.accent_color, color: '#fff', border: 'none', padding: '12px 20px', borderRadius: 10, fontWeight: 700, width: '100%' }}>
                  Continuar a Internet ahora
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              required
              placeholder="Tu nombre completo *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              style={{ padding: 12, borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
            />
            <input
              required
              type="tel"
              placeholder="Número de WhatsApp (ej. 3001234567) *"
              value={form.phoneWhatsapp}
              onChange={(e) => setForm({ ...form, phoneWhatsapp: e.target.value })}
              style={{ padding: 12, borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
            />
            <input
              type="email"
              placeholder="Correo electrónico (opcional)"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              style={{ padding: 12, borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
            />

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, fontSize: 12, color: '#334155', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <input type="checkbox" checked={form.consentWhatsapp} onChange={(e) => setForm({ ...form, consentWhatsapp: e.target.checked })} />
                <span>Autorizo recibir promociones y cupones por <b>WhatsApp</b>.</span>
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <input type="checkbox" checked={form.consentSms} onChange={(e) => setForm({ ...form, consentSms: e.target.checked })} />
                <span>Autorizo notificaciones por <b>Mensaje de Texto (SMS)</b>.</span>
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <input type="checkbox" checked={form.consentEmail} onChange={(e) => setForm({ ...form, consentEmail: e.target.checked })} />
                <span>Autorizo boletines y ofertas por <b>Correo Electrónico</b>.</span>
              </label>
              <button type="button" onClick={() => setShowTerms(!showTerms)} style={{ background: 'none', border: 'none', color: site.accent_color, textDecoration: 'underline', padding: 0, textAlign: 'left', fontSize: 12, cursor: 'pointer' }}>
                Ver Términos, Condiciones de Cupones y Política Habeas Data (Ley 1581)
              </button>
            </div>

            {showTerms && (
              <div style={{ background: '#f1f5f9', padding: 12, borderRadius: 10, fontSize: 11, color: '#475569', lineHeight: 1.5 }}>
                <b>Responsable:</b> {site.organizations?.name} (NIT {site.organizations?.nit}).<br />
                <b>Condiciones de Incentivos:</b> {couponCfg?.enabled ? `${couponCfg.title} (${couponCfg.value}) válido por ${couponCfg.valid_days} días con compra mínima de $${Number(couponCfg.min_purchase_cop).toLocaleString('es-CO')} COP. ${couponCfg.condition_note}` : 'Sin cupones activos.'}<br />
                {site.incentives_config?.extra_legal_clauses}
              </div>
            )}

            {errorMsg && <div style={{ color: '#dc2626', fontSize: 13 }}>{errorMsg}</div>}

            <button disabled={submitting} type="submit" style={{ background: site.accent_color, color: '#fff', border: 'none', padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
              {submitting ? 'Conectando...' : 'Conectarme al Wi-Fi Gratis'}
            </button>
          </form>
        )}

        {site.show_socials && site.socials && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            {Object.entries(site.socials).map(([net, cfg]) =>
              cfg?.enabled && cfg?.url ? (
                <a key={net} href={cfg.url} target="_blank" rel="noreferrer" style={{ padding: '6px 12px', borderRadius: 20, border: '1px solid #e2e8f0', fontSize: 12, textDecoration: 'none', color: '#0f172a', textTransform: 'capitalize' }}>
                  {net}
                </a>
              ) : null
            )}
          </div>
        )}

        {site.show_contact && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #e2e8f0', fontSize: 12, color: '#64748b', textAlign: 'center' }}>
            <div>{site.address}</div>
            <div>Tel / WhatsApp: {site.phone} • {site.schedule}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CaptivePortalPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Cargando portal...</div>}>
      <CaptivePortalContent />
    </Suspense>
  );
}