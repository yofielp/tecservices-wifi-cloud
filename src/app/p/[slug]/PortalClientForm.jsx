'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function PortalClientForm({
  siteId,
  accent,
  soft,
  couponEnabled,
  couponTitle,
  couponValue,
  couponDays,
  legalText,
  hotspotParams
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [issuedCode, setIssuedCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accepted) {
      setErrorMsg('Debes aceptar la autorización de datos (Ley 1581).');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const { data: lead, error: leadErr } = await supabase
      .from('wifi_leads')
      .insert({
        site_id: siteId,
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        mac_address: hotspotParams.mac || null,
        accepted_terms: true
      })
      .select('id')
      .single();

    if (leadErr) {
      setSubmitting(false);
      setErrorMsg('No se pudo registrar el acceso: ' + leadErr.message);
      return;
    }

    let code = '';
    if (couponEnabled) {
      code = `WIFI-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const expiresAt = new Date(Date.now() + couponDays * 86400000).toISOString();
      await supabase.from('coupons').insert({
        site_id: siteId,
        lead_id: lead.id,
        code,
        title: couponTitle,
        discount_label: couponValue,
        status: 'active',
        expires_at: expiresAt
      });
      setIssuedCode(code);
    }

    setSubmitting(false);

    if (hotspotParams.linkLogin) {
      const target = new URL(hotspotParams.linkLogin);
      if (hotspotParams.linkOrig) target.searchParams.set('dst', hotspotParams.linkOrig);
      window.location.href = target.toString();
    }
  };

  if (issuedCode) {
    return (
      <div style={{ background: soft, border: `1px solid ${accent}`, borderRadius: 16, padding: '1rem', textAlign: 'center' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: accent }}>
          Acceso habilitado · {couponTitle}
        </div>
        <div style={{ fontSize: '1.45rem', fontWeight: 900, letterSpacing: '0.08em', margin: '0.35rem 0', fontFamily: 'monospace' }}>
          {issuedCode}
        </div>
        <div style={{ fontSize: '0.82rem', color: '#334155' }}>
          Beneficio: <strong>{couponValue}</strong> · Válido por {couponDays} días.
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
      <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>Conéctate al Wi-Fi Gratis</div>
      {errorMsg && (
        <div style={{ background: '#fff1f2', color: '#be123c', padding: '0.6rem', borderRadius: 10, fontSize: '0.78rem' }}>
          {errorMsg}
        </div>
      )}
      <input required placeholder="Nombre completo" value={fullName} onChange={(e) => setFullName(e.target.value)} style={{ border: '1px solid #cbd5e1', borderRadius: 12, padding: '0.65rem 0.8rem', fontSize: '0.88rem' }} />
      <input required placeholder="WhatsApp (ej. 3001234567)" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ border: '1px solid #cbd5e1', borderRadius: 12, padding: '0.65rem 0.8rem', fontSize: '0.88rem' }} />
      <input type="email" placeholder="Correo (opcional)" value={email} onChange={(e) => setEmail(e.target.value)} style={{ border: '1px solid #cbd5e1', borderRadius: 12, padding: '0.65rem 0.8rem', fontSize: '0.88rem' }} />
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.74rem', color: '#475569' }}>
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} style={{ marginTop: 2 }} />
        <span>{legalText}</span>
      </label>
      <button
        type="submit"
        disabled={submitting}
        style={{
          border: 0,
          borderRadius: 12,
          padding: '0.82rem 1rem',
          background: accent,
          color: '#fff',
          fontWeight: 800,
          fontSize: '0.92rem',
          cursor: 'pointer'
        }}
      >
        {submitting ? 'Conectando...' : couponEnabled ? `Conectar y Reclamar ${couponValue}` : 'Conectar a Internet'}
      </button>
    </form>
  );
}
