'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function AdminDashboardPage() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [leads, setLeads] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [devices, setDevices] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) loadAllData();
    });
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
    } else {
      setSession(data.session);
      loadAllData();
    }
  }

  async function loadAllData() {
    const { data: sitesData } = await supabase.from('sites').select('*').order('created_at');
    if (sitesData?.length) {
      setSites(sitesData);
      const current = sitesData[0];
      setSelectedSite(current);
      loadSiteDetails(current.id);
    }
  }

  async function loadSiteDetails(siteId) {
    const [{ data: leadsData }, { data: couponsData }, { data: devicesData }] = await Promise.all([
      supabase.from('wifi_leads').select('*').eq('site_id', siteId).order('last_visit_at', { ascending: false }).limit(50),
      supabase.from('coupons').select('*, wifi_leads(full_name, phone_whatsapp)').eq('site_id', siteId).order('created_at', { ascending: false }),
      supabase.from('devices').select('*').eq('site_id', siteId),
    ]);
    setLeads(leadsData || []);
    setCoupons(couponsData || []);
    setDevices(devicesData || []);
  }

  async function saveSiteConfig() {
    if (!selectedSite) return;
    setSaving(true);
    await supabase
      .from('sites')
      .update({
        banner_title: selectedSite.banner_title,
        banner_subtitle: selectedSite.banner_subtitle,
        show_banner: selectedSite.show_banner,
        show_cta: selectedSite.show_cta,
        cta_text: selectedSite.cta_text,
        cta_url: selectedSite.cta_url,
        show_socials: selectedSite.show_socials,
        show_contact: selectedSite.show_contact,
        incentives_config: selectedSite.incentives_config,
      })
      .eq('id', selectedSite.id);
    setSaving(false);
    alert('Configuración guardada en Supabase.');
  }

  async function redeemCoupon(couponId) {
    await supabase
      .from('coupons')
      .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
      .eq('id', couponId);
    loadSiteDetails(selectedSite.id);
  }

  if (!session) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <form onSubmit={handleLogin} style={{ maxWidth: 360, width: '100%', background: '#fff', padding: 28, borderRadius: 16, boxShadow: '0 8px 24px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Panel Admin SaaS</h2>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>Ingresa con tu usuario creado en Supabase Auth</p>
          <input required type="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
          <input required type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
          {authError && <div style={{ color: '#dc2626', fontSize: 12 }}>{authError}</div>}
          <button type="submit" style={{ background: '#0f172a', color: '#fff', padding: 12, borderRadius: 10, border: 'none', fontWeight: 700, cursor: 'pointer' }}>Iniciar Sesión</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Tecservices Wi-Fi Cloud • Admin</h1>
          <span style={{ fontSize: 13, color: '#64748b' }}>Conectado a Supabase en tiempo real</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select
            value={selectedSite?.id || ''}
            onChange={(e) => {
              const found = sites.find((s) => s.id === e.target.value);
              setSelectedSite(found);
              if (found) loadSiteDetails(found.id);
            }}
            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button onClick={() => supabase.auth.signOut().then(() => setSession(null))} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
            Salir
          </button>
        </div>
      </div>

      {selectedSite && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <h3 style={{ marginTop: 0 }}>Publicidad y Botones</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label><input type="checkbox" checked={selectedSite.show_banner} onChange={(e) => setSelectedSite({ ...selectedSite, show_banner: e.target.checked })} /> Mostrar Banner</label>
              <input value={selectedSite.banner_title || ''} onChange={(e) => setSelectedSite({ ...selectedSite, banner_title: e.target.value })} placeholder="Título Banner" style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1' }} />
              <label><input type="checkbox" checked={selectedSite.show_cta} onChange={(e) => setSelectedSite({ ...selectedSite, show_cta: e.target.checked })} /> Mostrar Botón Acción (CTA)</label>
              <input value={selectedSite.cta_text || ''} onChange={(e) => setSelectedSite({ ...selectedSite, cta_text: e.target.value })} placeholder="Texto botón" style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1' }} />
              <label><input type="checkbox" checked={selectedSite.show_socials} onChange={(e) => setSelectedSite({ ...selectedSite, show_socials: e.target.checked })} /> Mostrar Redes Sociales</label>
              <label><input type="checkbox" checked={selectedSite.show_contact} onChange={(e) => setSelectedSite({ ...selectedSite, show_contact: e.target.checked })} /> Mostrar Datos de Contacto</label>
              <button onClick={saveSiteConfig} disabled={saving} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: 10, borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>

          <div style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <h3 style={{ marginTop: 0 }}>Dispositivos / Routers ({devices.length})</h3>
            {devices.map((d) => (
              <div key={d.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 10, fontSize: 13 }}>
                <div><b>{d.name}</b> • {d.model}</div>
                <div>Serial: <code>{d.serial_number}</code> • Estado: <b>{d.status}</b></div>
                <div>Hotspot User: <code>{d.hotspot_user}</code> / Pass: <code>{d.hotspot_pass}</code></div>
                <div style={{ marginTop: 4, wordBreak: 'break-all', fontSize: 11, color: '#475569' }}>
                  API Secret: <code>{d.api_secret}</code>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', gridColumn: '1 / -1' }}>
            <h3 style={{ marginTop: 0 }}>Cupones Emitidos y Canje en Caja ({coupons.length})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: 8 }}>Código</th>
                    <th style={{ padding: 8 }}>Cliente / WhatsApp</th>
                    <th style={{ padding: 8 }}>Beneficio</th>
                    <th style={{ padding: 8 }}>Estado</th>
                    <th style={{ padding: 8 }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: 8, fontFamily: 'monospace', fontWeight: 700 }}>{c.code}</td>
                      <td style={{ padding: 8 }}>{c.wifi_leads?.full_name} ({c.wifi_leads?.phone_whatsapp})</td>
                      <td style={{ padding: 8 }}>{c.benefit_value}</td>
                      <td style={{ padding: 8 }}>{c.status === 'redeemed' ? 'Canjeado' : 'Activo'}</td>
                      <td style={{ padding: 8 }}>
                        {c.status === 'active' && (
                          <button onClick={() => redeemCoupon(c.id)} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: 6, cursor: 'pointer' }}>
                            Canjear en Caja
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', gridColumn: '1 / -1' }}>
            <h3 style={{ marginTop: 0 }}>Leads Capturados con Consentimiento ({leads.length})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: 8 }}>Nombre</th>
                    <th style={{ padding: 8 }}>WhatsApp</th>
                    <th style={{ padding: 8 }}>Visitas</th>
                    <th style={{ padding: 8 }}>Canales Autorizados</th>
                    <th style={{ padding: 8 }}>Fecha Ley 1581</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: 8 }}>{l.full_name}</td>
                      <td style={{ padding: 8 }}>{l.phone_whatsapp}</td>
                      <td style={{ padding: 8 }}>{l.visits_count}</td>
                      <td style={{ padding: 8 }}>
                        {[l.consent_whatsapp && 'WhatsApp', l.consent_sms && 'SMS', l.consent_email && 'Email'].filter(Boolean).join(', ') || 'Solo Wi-Fi'}
                      </td>
                      <td style={{ padding: 8 }}>{new Date(l.consented_at).toLocaleString('es-CO')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}