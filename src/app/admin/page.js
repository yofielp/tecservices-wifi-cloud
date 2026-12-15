'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function AdminDashboard() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [devices, setDevices] = useState([]);
  const [leads, setLeads] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [couponSearch, setCouponSearch] = useState('');
  const [leadSearch, setLeadSearch] = useState('');

  const [siteForm, setSiteForm] = useState({
    name: '',
    slug: '',
    address: '',
    phone: '',
    schedule: '',
    primary_color: '#0f172a',
    accent_color: '#dc2626',
    show_banner: true,
    banner_title: '',
    banner_subtitle: '',
    show_cta: true,
    cta_text: '',
    cta_url: '',
    show_socials: true,
    instagram_url: '',
    facebook_url: '',
    tiktok_url: '',
    whatsapp_url: '',
    show_contact: true,
    coupon_enabled: true,
    coupon_title: 'Bono Bienvenida Wi-Fi',
    coupon_value: '10% DCTO',
    coupon_days: 15,
    legal_clauses: ''
  });

  const [newDevice, setNewDevice] = useState({
    name: '',
    model: 'RouterBOARD hAP ac2',
    serial_number: '',
    hotspot_user: 'invitado_wifi',
    hotspot_pass: 'Tec2026*'
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadSites();
  }, [session]);

  useEffect(() => {
    if (selectedSiteId) {
      const current = sites.find((s) => s.id === selectedSiteId);
      if (current) {
        const socials = current.socials || {};
        const inc = current.incentives_config || {};
        const cpn = inc.coupon || {};
        setSiteForm({
          name: current.name || '',
          slug: current.slug || '',
          address: current.address || '',
          phone: current.phone || '',
          schedule: current.schedule || '',
          primary_color: current.primary_color || '#0f172a',
          accent_color: current.accent_color || '#dc2626',
          show_banner: current.show_banner ?? true,
          banner_title: current.banner_title || '',
          banner_subtitle: current.banner_subtitle || '',
          show_cta: current.show_cta ?? true,
          cta_text: current.cta_text || '',
          cta_url: current.cta_url || '',
          show_socials: current.show_socials ?? true,
          instagram_url: socials.instagram?.url || '',
          facebook_url: socials.facebook?.url || '',
          tiktok_url: socials.tiktok?.url || '',
          whatsapp_url: socials.whatsapp?.url || '',
          show_contact: current.show_contact ?? true,
          coupon_enabled: cpn.enabled ?? true,
          coupon_title: cpn.title || 'Bono Bienvenida Wi-Fi',
          coupon_value: cpn.value || '10% DCTO',
          coupon_days: cpn.valid_days || 15,
          legal_clauses: inc.extra_legal_clauses || ''
        });
      }
      loadSiteResources(selectedSiteId);
    }
  }, [selectedSiteId, sites]);

  const loadSites = async () => {
    const { data, error } = await supabase
      .from('sites')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setSites(data);
      if (data.length > 0 && !selectedSiteId) {
        setSelectedSiteId(data[0].id);
      }
    }
  };

  const loadSiteResources = async (siteId) => {
    const [devRes, leadsRes, cpnRes] = await Promise.all([
      supabase.from('devices').select('*').eq('site_id', siteId).order('created_at', { ascending: true }),
      supabase.from('wifi_leads').select('*').eq('site_id', siteId).order('created_at', { ascending: false }),
      supabase.from('coupons').select('*, wifi_leads(full_name, phone)').eq('site_id', siteId).order('created_at', { ascending: false })
    ]);

    if (devRes.data) setDevices(devRes.data);
    if (leadsRes.data) setLeads(leadsRes.data);
    if (cpnRes.data) setCoupons(cpnRes.data);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleSaveSite = async (e) => {
    e.preventDefault();
    if (!selectedSiteId) return;
    setSaving(true);

    const payload = {
      name: siteForm.name,
      address: siteForm.address,
      phone: siteForm.phone,
      schedule: siteForm.schedule,
      primary_color: siteForm.primary_color,
      accent_color: siteForm.accent_color,
      show_banner: siteForm.show_banner,
      banner_title: siteForm.banner_title,
      banner_subtitle: siteForm.banner_subtitle,
      show_cta: siteForm.show_cta,
      cta_text: siteForm.cta_text,
      cta_url: siteForm.cta_url,
      show_socials: siteForm.show_socials,
      socials: {
        instagram: { enabled: Boolean(siteForm.instagram_url), url: siteForm.instagram_url },
        facebook: { enabled: Boolean(siteForm.facebook_url), url: siteForm.facebook_url },
        tiktok: { enabled: Boolean(siteForm.tiktok_url), url: siteForm.tiktok_url },
        whatsapp: { enabled: Boolean(siteForm.whatsapp_url), url: siteForm.whatsapp_url }
      },
      show_contact: siteForm.show_contact,
      incentives_config: {
        coupon: {
          enabled: siteForm.coupon_enabled,
          title: siteForm.coupon_title,
          value: siteForm.coupon_value,
          valid_days: Number(siteForm.coupon_days) || 15
        },
        extra_legal_clauses: siteForm.legal_clauses
      }
    };

    const { error } = await supabase.from('sites').update(payload).eq('id', selectedSiteId);
    setSaving(false);

    if (error) {
      notify('Error al guardar: ' + error.message);
    } else {
      notify('Configuración de la sede actualizada en tiempo real');
      loadSites();
    }
  };

  const handleRedeemCoupon = async (couponId) => {
    const { error } = await supabase
      .from('coupons')
      .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
      .eq('id', couponId);

    if (!error) {
      notify('Cupón marcado como CANJEADO en caja');
      loadSiteResources(selectedSiteId);
    }
  };

  const handleAddDevice = async (e) => {
    e.preventDefault();
    if (!selectedSiteId || !newDevice.name) return;

    const randomSecret = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const { error } = await supabase.from('devices').insert({
      site_id: selectedSiteId,
      name: newDevice.name,
      model: newDevice.model,
      serial_number: newDevice.serial_number || `MK-${Date.now()}`,
      status: 'online',
      hotspot_user: newDevice.hotspot_user,
      hotspot_pass: newDevice.hotspot_pass,
      api_secret: randomSecret
    });

    if (error) {
      notify('Error al agregar router: ' + error.message);
    } else {
      notify('Router MikroTik registrado correctamente');
      setNewDevice({
        name: '',
        model: 'RouterBOARD hAP ac2',
        serial_number: '',
        hotspot_user: 'invitado_wifi',
        hotspot_pass: 'Tec2026*'
      });
      loadSiteResources(selectedSiteId);
    }
  };

  const exportLeadsCSV = () => {
    if (leads.length === 0) {
      notify('No hay leads para exportar');
      return;
    }
    const headers = ['Nombre', 'WhatsApp', 'Correo', 'MAC', 'Consentimiento_Datos', 'Fecha_Registro'];
    const rows = leads.map((l) => [
      `"${(l.full_name || '').replace(/"/g, '""')}"`,
      `"${l.phone || ''}"`,
      `"${l.email || ''}"`,
      `"${l.mac_address || ''}"`,
      l.accepted_terms ? 'SI' : 'NO',
      `"${new Date(l.created_at).toLocaleString('es-CO')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `leads_${siteForm.slug || 'wifi'}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    notify(`${label} copiado al portapapeles`);
  };

  const filteredCoupons = useMemo(() => {
    const q = couponSearch.toLowerCase().trim();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        (c.code || '').toLowerCase().includes(q) ||
        (c.wifi_leads?.full_name || '').toLowerCase().includes(q) ||
        (c.wifi_leads?.phone || '').toLowerCase().includes(q)
    );
  }, [coupons, couponSearch]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.toLowerCase().trim();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        (l.full_name || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q)
    );
  }, [leads, leadSearch]);

  const redeemedCount = coupons.filter((c) => c.status === 'redeemed').length;
  const activeDevice = devices[0];
  const portalUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/p/${siteForm.slug || 'la-victoria'}`
    : `https://tecservices-wifi-cloud.vercel.app/p/${siteForm.slug || 'la-victoria'}`;

  const stylesTag = (
    <style>{`
      :root {
        --slate-950: #020617;
        --slate-900: #0f172a;
        --slate-800: #1e293b;
        --slate-700: #334155;
        --slate-600: #475569;
        --slate-500: #64748b;
        --slate-400: #94a3b8;
        --slate-300: #cbd5e1;
        --slate-200: #e2e8f0;
        --slate-100: #f1f5f9;
        --slate-50: #f8fafc;
        --blue-700: #1d4ed8;
        --blue-600: #2563eb;
        --blue-100: #dbeafe;
        --blue-50: #eff6ff;
        --emerald-700: #047857;
        --emerald-600: #059669;
        --emerald-500: #10b981;
        --emerald-100: #d1fae5;
        --emerald-50: #ecfdf5;
        --amber-800: #92400e;
        --amber-500: #f59e0b;
        --amber-100: #fef3c7;
        --rose-700: #be123c;
        --rose-50: #fff1f2;
        --radius-xl: 16px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
        --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
        --shadow-xl: 0 20px 35px -10px rgba(15, 23, 42, 0.28);
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", Helvetica, Arial, sans-serif;
        background-color: var(--slate-100);
        color: var(--slate-800);
        line-height: 1.45;
        min-height: 100vh;
      }
      button, input, select, textarea { font-family: inherit; }
      button { cursor: pointer; }
      .saas-shell { min-height: 100vh; display: flex; flex-direction: column; background: var(--slate-100); }
      .topbar {
        background: var(--slate-900);
        color: #fff;
        position: sticky;
        top: 0;
        z-index: 40;
        border-bottom: 1px solid var(--slate-800);
        box-shadow: var(--shadow-md);
      }
      .topbar-inner {
        max-width: 1360px;
        margin: 0 auto;
        padding: 0.7rem 1rem;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .brand-wrap { display: flex; align-items: center; gap: 0.75rem; }
      .brand-icon {
        width: 38px; height: 38px; border-radius: 11px;
        background: linear-gradient(135deg, var(--blue-600), var(--emerald-500));
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 0.9rem; color: #fff;
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
      }
      .brand-title-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
      .brand-title { font-weight: 800; font-size: 0.98rem; color: #fff; }
      .brand-badge {
        font-size: 0.65rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;
        padding: 0.15rem 0.5rem; border-radius: 999px;
        background: rgba(16, 185, 129, 0.18); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.35);
      }
      .brand-sub { font-size: 0.72rem; color: var(--slate-400); }
      .topbar-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
      .site-selector-box {
        display: flex; align-items: center; gap: 0.45rem;
        background: var(--slate-800); border: 1px solid var(--slate-700);
        padding: 0.38rem 0.7rem; border-radius: var(--radius-lg);
      }
      .site-selector {
        background: transparent; border: none; color: #fff;
        font-weight: 700; font-size: 0.8rem; outline: none;
      }
      .site-selector option { color: var(--slate-900); background: #fff; }
      .container {
        max-width: 1360px; width: 100%; margin: 0 auto;
        padding: 1.25rem 1rem 2.5rem; flex: 1;
        display: flex; flex-direction: column; gap: 1.2rem;
      }
      .card {
        background: #fff; border: 1px solid var(--slate-200);
        border-radius: var(--radius-xl); box-shadow: var(--shadow-sm);
      }
      .admin-nav-bar { padding: 0.7rem; display: flex; flex-wrap: wrap; gap: 0.4rem; }
      .admin-tab {
        border: 1px solid transparent; background: transparent; color: var(--slate-600);
        font-size: 0.78rem; font-weight: 700; padding: 0.5rem 0.85rem; border-radius: 10px;
        transition: all 0.15s ease;
      }
      .admin-tab:hover { background: var(--slate-100); color: var(--slate-900); }
      .admin-tab.active {
        background: var(--blue-50); color: var(--blue-700);
        border-color: #bfdbfe; font-weight: 800;
      }
      .kpi-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.9rem;
      }
      .kpi-card { padding: 1.05rem 1.15rem; }
      .kpi-label { font-size: 0.74rem; font-weight: 700; color: var(--slate-500); }
      .kpi-value { font-size: 1.65rem; font-weight: 800; color: var(--slate-900); margin: 0.2rem 0; }
      .kpi-sub { font-size: 0.72rem; color: var(--slate-500); }
      .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2rem; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; }
      @media (max-width: 900px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
      .panel-box { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.9rem; }
      .panel-title { font-size: 0.95rem; font-weight: 800; color: var(--slate-900); }
      .panel-sub { font-size: 0.75rem; color: var(--slate-500); }
      .form-label { display: block; font-size: 0.72rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem; }
      .form-input, .form-textarea {
        width: 100%; border: 1px solid var(--slate-300); border-radius: 10px;
        padding: 0.5rem 0.7rem; font-size: 0.79rem; color: var(--slate-900); background: #fff; outline: none;
      }
      .form-input:focus, .form-textarea:focus {
        border-color: var(--blue-600); box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
      }
      .switch-row {
        display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
        padding: 0.6rem 0.8rem; background: var(--slate-50);
        border: 1px solid var(--slate-200); border-radius: 10px; font-size: 0.76rem; font-weight: 700;
      }
      .switch-row input[type="checkbox"] { width: 17px; height: 17px; accent-color: var(--emerald-600); }
      .btn-primary {
        border: none; border-radius: 10px; padding: 0.62rem 1rem;
        background: var(--blue-600); color: #fff; font-size: 0.8rem; font-weight: 800;
        box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25);
      }
      .btn-primary:hover { background: var(--blue-700); }
      .btn-dark {
        border: 1px solid var(--slate-700); border-radius: 10px; padding: 0.5rem 0.85rem;
        background: var(--slate-800); color: #fff; font-size: 0.76rem; font-weight: 700;
        text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;
      }
      .btn-dark:hover { background: var(--slate-700); }
      .btn-emerald {
        border: none; border-radius: 9px; padding: 0.42rem 0.75rem;
        background: var(--emerald-600); color: #fff; font-size: 0.73rem; font-weight: 800;
      }
      .btn-emerald:hover { background: var(--emerald-700); }
      .badge {
        display: inline-flex; align-items: center; padding: 0.16rem 0.55rem;
        border-radius: 999px; font-size: 0.68rem; font-weight: 800;
      }
      .badge-emerald { background: var(--emerald-50); color: var(--emerald-700); border: 1px solid #a7f3d0; }
      .badge-amber { background: var(--amber-100); color: var(--amber-800); border: 1px solid #fde68a; }
      .table-wrap { width: 100%; overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.78rem; }
      th {
        padding: 0.68rem 0.75rem; font-size: 0.69rem; text-transform: uppercase;
        letter-spacing: 0.04em; color: var(--slate-500);
        border-bottom: 1px solid var(--slate-200); background: var(--slate-50);
      }
      td { padding: 0.72rem 0.75rem; border-bottom: 1px solid var(--slate-100); vertical-align: middle; }
      tr:hover td { background: var(--slate-50); }
      .console-box {
        background: var(--slate-900); color: var(--slate-200); border-radius: var(--radius-xl);
        padding: 1.2rem; display: flex; flex-direction: column; gap: 1rem;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.75rem;
      }
      .console-pre {
        background: var(--slate-950); border: 1px solid var(--slate-800); border-radius: 10px;
        padding: 0.75rem; overflow-x: auto; font-size: 0.71rem; color: #cbd5e1; white-space: pre-wrap;
      }
      .device-card {
        background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: var(--radius-lg);
        padding: 0.9rem; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.76rem;
      }
      .toast-box {
        position: fixed; bottom: 1rem; right: 1rem; z-index: 60;
        background: var(--slate-900); color: #fff; border: 1px solid var(--slate-700);
        padding: 0.7rem 1rem; border-radius: 12px; font-size: 0.78rem; font-weight: 700;
        box-shadow: var(--shadow-xl);
      }
      .login-wrap {
        min-height: 100vh; display: flex; align-items: center; justify-content: center;
        background: var(--slate-900); padding: 1rem;
      }
      .login-card {
        background: #fff; border-radius: var(--radius-xl); padding: 1.6rem;
        width: 100%; max-width: 390px; box-shadow: var(--shadow-xl);
        display: flex; flex-direction: column; gap: 0.9rem;
      }
    `}</style>
  );

  if (authLoading) {
    return (
      <>
        {stylesTag}
        <div className="login-wrap">
          <div style={{ color: '#cbd5e1', fontWeight: 700 }}>Cargando Tecservices Wi-Fi Cloud...</div>
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        {stylesTag}
        <div className="login-wrap">
          <form onSubmit={handleLogin} className="login-card">
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: '#2563eb' }}>
                Tecservices Wi-Fi Cloud
              </div>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
                Acceso Administrativo
              </h1>
              <p style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Portales cautivos, cupones y routers MikroTik
              </p>
            </div>

            {authError && (
              <div style={{ background: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3', padding: '0.6rem', borderRadius: '8px', fontSize: '0.75rem' }}>
                {authError}
              </div>
            )}

            <div>
              <label className="form-label">Correo electrónico</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" />
            </div>

            <div>
              <label className="form-label">Contraseña</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="form-input" />
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              Iniciar Sesión
            </button>
          </form>
        </div>
      </>
    );
  }

  return (
    <>
      {stylesTag}
      <div className="saas-shell">
        {toast && <div className="toast-box">{toast}</div>}

        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand-wrap">
              <div className="brand-icon">TW</div>
              <div>
                <div className="brand-title-row">
                  <span className="brand-title">Tecservices Wi-Fi Cloud</span>
                  <span className="brand-badge">En Línea</span>
                </div>
                <div className="brand-sub">Portal Cautivo SaaS • Leads, Cupones & MikroTik</div>
              </div>
            </div>

            <div className="topbar-controls">
              <div className="site-selector-box">
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8' }}>Sede:</span>
                <select
                  value={selectedSiteId}
                  onChange={(e) => setSelectedSiteId(e.target.value)}
                  className="site-selector"
                >
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <a href={`/p/${siteForm.slug || 'la-victoria'}`} target="_blank" rel="noreferrer" className="btn-dark" style={{ background: '#2563eb', borderColor: '#2563eb' }}>
                Ver Portal Cautivo
              </a>

              <button onClick={handleLogout} className="btn-dark">
                Salir
              </button>
            </div>
          </div>
        </header>

        <div className="container">
          <div className="card admin-nav-bar">
            {[
              { id: 'overview', label: 'Resumen & Telemetría' },
              { id: 'portal', label: 'Publicidad & Diseño Portal' },
              { id: 'coupons', label: `Cupones & Caja (${coupons.length})` },
              { id: 'leads', label: `Clientes / Leads (${leads.length})` },
              { id: 'mikrotik', label: `Routers & Scripts MikroTik (${devices.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <>
              <div className="kpi-grid">
                <div className="card kpi-card">
                  <div className="kpi-label">Clientes Capturados (Leads)</div>
                  <div className="kpi-value">{leads.length}</div>
                  <div className="kpi-sub" style={{ color: '#059669', fontWeight: 700 }}>Consentimiento Ley 1581</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Cupones Emitidos</div>
                  <div className="kpi-value">{coupons.length}</div>
                  <div className="kpi-sub">{redeemedCount} canjeados en caja</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Conversión en Local</div>
                  <div className="kpi-value" style={{ color: '#2563eb' }}>
                    {coupons.length > 0 ? Math.round((redeemedCount / coupons.length) * 100) : 0}%
                  </div>
                  <div className="kpi-sub">Bonos redimidos vs emitidos</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Router Principal</div>
                  <div className="kpi-value" style={{ color: '#059669', fontSize: '1.25rem', paddingTop: '0.25rem' }}>
                    {activeDevice ? activeDevice.status?.toUpperCase() : 'SIN ROUTER'}
                  </div>
                  <div className="kpi-sub">{activeDevice ? `${activeDevice.name} • ${activeDevice.model}` : 'Sin equipo'}</div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card panel-box">
                  <div className="panel-title">Enlace del Portal Cautivo</div>
                  <div className="panel-sub">URL configurada para redirección desde el Hotspot MikroTik:</div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input readOnly value={portalUrl} className="form-input" style={{ fontFamily: 'monospace', background: '#f8fafc' }} />
                    <button onClick={() => copyText(portalUrl, 'URL del portal')} className="btn-dark">Copiar</button>
                  </div>
                </div>

                <div className="card panel-box">
                  <div className="panel-title">Actividad Reciente de Cupones</div>
                  {coupons.length === 0 ? (
                    <div className="panel-sub">Aún no se han emitido cupones en esta sede.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {coupons.slice(0, 4).map((c) => (
                        <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.7rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '0.76rem' }}>
                          <div>
                            <strong style={{ fontFamily: 'monospace' }}>{c.code}</strong>
                            <span style={{ color: '#64748b', marginLeft: '0.5rem' }}>{c.wifi_leads?.full_name || 'Cliente Wi-Fi'}</span>
                          </div>
                          <span className={`badge ${c.status === 'redeemed' ? 'badge-emerald' : 'badge-amber'}`}>
                            {c.status === 'redeemed' ? 'Canjeado' : 'Activo'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'portal' && (
            <form onSubmit={handleSaveSite} className="grid-2">
              <div className="card panel-box">
                <div className="panel-title">Identidad, Colores y Contacto</div>

                <div className="grid-2">
                  <div>
                    <label className="form-label">Nombre de la Sede</label>
                    <input value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">Slug de URL</label>
                    <input readOnly value={siteForm.slug} className="form-input" style={{ background: '#f8fafc', fontFamily: 'monospace', color: '#64748b' }} />
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <label className="form-label">Color Primario</label>
                    <input type="color" value={siteForm.primary_color} onChange={(e) => setSiteForm({ ...siteForm, primary_color: e.target.value })} className="form-input" style={{ height: '38px', padding: '0.2rem' }} />
                  </div>
                  <div>
                    <label className="form-label">Color de Acento</label>
                    <input type="color" value={siteForm.accent_color} onChange={(e) => setSiteForm({ ...siteForm, accent_color: e.target.value })} className="form-input" style={{ height: '38px', padding: '0.2rem' }} />
                  </div>
                </div>

                <label className="switch-row">
                  <span>Mostrar datos de contacto y horarios</span>
                  <input type="checkbox" checked={siteForm.show_contact} onChange={(e) => setSiteForm({ ...siteForm, show_contact: e.target.checked })} />
                </label>

                <div className="grid-3">
                  <div>
                    <label className="form-label">Dirección</label>
                    <input value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">Teléfono</label>
                    <input value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">Horario</label>
                    <input value={siteForm.schedule} onChange={(e) => setSiteForm({ ...siteForm, schedule: e.target.value })} className="form-input" />
                  </div>
                </div>

                <label className="switch-row">
                  <span>Mostrar botones de Redes Sociales</span>
                  <input type="checkbox" checked={siteForm.show_socials} onChange={(e) => setSiteForm({ ...siteForm, show_socials: e.target.checked })} />
                </label>

                <div className="grid-2">
                  <input placeholder="URL Instagram" value={siteForm.instagram_url} onChange={(e) => setSiteForm({ ...siteForm, instagram_url: e.target.value })} className="form-input" />
                  <input placeholder="URL Facebook" value={siteForm.facebook_url} onChange={(e) => setSiteForm({ ...siteForm, facebook_url: e.target.value })} className="form-input" />
                  <input placeholder="URL TikTok" value={siteForm.tiktok_url} onChange={(e) => setSiteForm({ ...siteForm, tiktok_url: e.target.value })} className="form-input" />
                  <input placeholder="URL WhatsApp (https://wa.me/...)" value={siteForm.whatsapp_url} onChange={(e) => setSiteForm({ ...siteForm, whatsapp_url: e.target.value })} className="form-input" />
                </div>
              </div>

              <div className="card panel-box">
                <div className="panel-title">Banner Promocional, Cupón y Ley 1581</div>

                <label className="switch-row">
                  <span>Mostrar Banner Promocional</span>
                  <input type="checkbox" checked={siteForm.show_banner} onChange={(e) => setSiteForm({ ...siteForm, show_banner: e.target.checked })} />
                </label>

                <div>
                  <label className="form-label">Título del Banner</label>
                  <input value={siteForm.banner_title} onChange={(e) => setSiteForm({ ...siteForm, banner_title: e.target.value })} className="form-input" />
                </div>

                <div>
                  <label className="form-label">Subtítulo del Banner</label>
                  <input value={siteForm.banner_subtitle} onChange={(e) => setSiteForm({ ...siteForm, banner_subtitle: e.target.value })} className="form-input" />
                </div>

                <label className="switch-row">
                  <span>Mostrar Botón de Acción (CTA)</span>
                  <input type="checkbox" checked={siteForm.show_cta} onChange={(e) => setSiteForm({ ...siteForm, show_cta: e.target.checked })} />
                </label>

                <div className="grid-2">
                  <input placeholder="Texto CTA" value={siteForm.cta_text} onChange={(e) => setSiteForm({ ...siteForm, cta_text: e.target.value })} className="form-input" />
                  <input placeholder="Enlace CTA (https://...)" value={siteForm.cta_url} onChange={(e) => setSiteForm({ ...siteForm, cta_url: e.target.value })} className="form-input" />
                </div>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <label className="switch-row">
                    <span>Activar Cupón Automático al Conectarse</span>
                    <input type="checkbox" checked={siteForm.coupon_enabled} onChange={(e) => setSiteForm({ ...siteForm, coupon_enabled: e.target.checked })} />
                  </label>
                  <div className="grid-3">
                    <input placeholder="Título cupón" value={siteForm.coupon_title} onChange={(e) => setSiteForm({ ...siteForm, coupon_title: e.target.value })} className="form-input" />
                    <input placeholder="Valor (10% DCTO)" value={siteForm.coupon_value} onChange={(e) => setSiteForm({ ...siteForm, coupon_value: e.target.value })} className="form-input" />
                    <input type="number" placeholder="Días validez" value={siteForm.coupon_days} onChange={(e) => setSiteForm({ ...siteForm, coupon_days: e.target.value })} className="form-input" />
                  </div>
                </div>

                <div>
                  <label className="form-label">Cláusula Legal (Ley 1581 de 2012)</label>
                  <textarea rows={2} value={siteForm.legal_clauses} onChange={(e) => setSiteForm({ ...siteForm, legal_clauses: e.target.value })} className="form-textarea" />
                </div>

                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Guardando cambios...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'coupons' && (
            <div className="card panel-box">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div className="panel-title">Cupones Emitidos y Canje en Caja</div>
                  <div className="panel-sub">Verifica y redime los bonos entregados desde el portal cautivo</div>
                </div>
                <input
                  placeholder="Buscar código, cliente o celular..."
                  value={couponSearch}
                  onChange={(e) => setCouponSearch(e.target.value)}
                  className="form-input"
                  style={{ maxWidth: '260px' }}
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Cliente / WhatsApp</th>
                      <th>Beneficio</th>
                      <th>Vencimiento</th>
                      <th>Estado</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCoupons.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>No hay cupones registrados en esta sede.</td></tr>
                    ) : (
                      filteredCoupons.map((c) => (
                        <tr key={c.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 800 }}>{c.code}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{c.wifi_leads?.full_name || 'Invitado'}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{c.wifi_leads?.phone || '-'}</div>
                          </td>
                          <td>{c.title || c.discount_label || 'Bono Bienvenida'}</td>
                          <td style={{ color: '#64748b' }}>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('es-CO') : '-'}</td>
                          <td>
                            <span className={`badge ${c.status === 'redeemed' ? 'badge-emerald' : 'badge-amber'}`}>
                              {c.status === 'redeemed' ? 'CANJEADO' : 'PENDIENTE'}
                            </span>
                          </td>
                          <td>
                            {c.status !== 'redeemed' ? (
                              <button onClick={() => handleRedeemCoupon(c.id)} className="btn-emerald">Canjear en Caja</button>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Canjeado</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'leads' && (
            <div className="card panel-box">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div className="panel-title">Clientes / Leads Capturados</div>
                  <div className="panel-sub">Base de contactos registrados al conectarse al Wi-Fi</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    placeholder="Buscar nombre, teléfono o correo..."
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    className="form-input"
                    style={{ width: '230px' }}
                  />
                  <button onClick={exportLeadsCSV} className="btn-dark">Exportar CSV</button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>WhatsApp</th>
                      <th>Correo</th>
                      <th>MAC</th>
                      <th>Ley 1581</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLeads.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>Aún no hay leads registrados.</td></tr>
                    ) : (
                      filteredLeads.map((l) => (
                        <tr key={l.id}>
                          <td style={{ fontWeight: 700 }}>{l.full_name}</td>
                          <td style={{ fontFamily: 'monospace' }}>{l.phone}</td>
                          <td>{l.email || '-'}</td>
                          <td style={{ fontFamily: 'monospace', color: '#64748b' }}>{l.mac_address || '-'}</td>
                          <td><span className="badge badge-emerald">Autorizado</span></td>
                          <td style={{ color: '#64748b' }}>{new Date(l.created_at).toLocaleString('es-CO')}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'mikrotik' && (
            <div className="grid-2">
              <div className="card panel-box">
                <div className="panel-title">Dispositivos / Routers ({devices.length})</div>

                {devices.map((d) => (
                  <div key={d.id} className="device-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: '#0f172a' }}>{d.name} • {d.model}</strong>
                      <span className="badge badge-emerald">{d.status}</span>
                    </div>
                    <div style={{ color: '#475569' }}>Serial: <span style={{ fontFamily: 'monospace' }}>{d.serial_number}</span></div>
                    <div style={{ color: '#475569' }}>
                      Hotspot User: <strong style={{ fontFamily: 'monospace' }}>{d.hotspot_user}</strong> / Pass: <strong style={{ fontFamily: 'monospace' }}>{d.hotspot_pass}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', paddingTop: '0.2rem' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.7rem', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        API Secret: {d.api_secret}
                      </span>
                      <button onClick={() => copyText(d.api_secret, 'API Secret')} className="btn-dark" style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}>
                        Copiar Secret
                      </button>
                    </div>
                  </div>
                ))}

                <form onSubmit={handleAddDevice} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#334155' }}>
                    Registrar Nuevo Router MikroTik
                  </div>
                  <div className="grid-2">
                    <input required placeholder="Nombre (Ej: MK-SEDE-2)" value={newDevice.name} onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })} className="form-input" />
                    <input placeholder="Modelo" value={newDevice.model} onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })} className="form-input" />
                    <input placeholder="Serial" value={newDevice.serial_number} onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })} className="form-input" />
                    <input placeholder="Usuario Hotspot" value={newDevice.hotspot_user} onChange={(e) => setNewDevice({ ...newDevice, hotspot_user: e.target.value })} className="form-input" />
                  </div>
                  <button type="submit" className="btn-primary">Agregar Router</button>
                </form>
              </div>

              <div className="console-box">
                <div style={{ fontFamily: 'sans-serif', fontWeight: 800, fontSize: '0.95rem', color: '#fff' }}>
                  Guía de Integración RouterOS (MikroTik)
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ color: '#34d399', fontWeight: 700 }}>1. Walled Garden</span>
                    <button
                      onClick={() =>
                        copyText(
                          `/ip hotspot walled-garden\nadd dst-host=tecservices-wifi-cloud.vercel.app action=allow\nadd dst-host=*.vercel.app action=allow\nadd dst-host=*.supabase.co action=allow`,
                          'Walled Garden'
                        )
                      }
                      className="btn-dark"
                      style={{ padding: '0.25rem 0.55rem', fontSize: '0.68rem' }}
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="console-pre">
{`/ip hotspot walled-garden
add dst-host=tecservices-wifi-cloud.vercel.app action=allow
add dst-host=*.vercel.app action=allow
add dst-host=*.supabase.co action=allow`}
                  </pre>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ color: '#60a5fa', fontWeight: 700 }}>2. Redirección login.html</span>
                    <button
                      onClick={() =>
                        copyText(
                          `<meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)">`,
                          'Redirección login.html'
                        )
                      }
                      className="btn-dark"
                      style={{ padding: '0.25rem 0.55rem', fontSize: '0.68rem' }}
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="console-pre">
{`<meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)">`}
                  </pre>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ color: '#fbbf24', fontWeight: 700 }}>3. Script Telemetría (Scheduler 5 min)</span>
                    <button
                      onClick={() =>
                        copyText(
                          `:local apiSecret "${activeDevice?.api_secret || 'TU_API_SECRET'}"\n:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"\n:local activeUsers [/ip hotspot active print count-only]\n:local cpuLoad [/system resource get cpu-load]\n:local uptime [/system resource get uptime]\n:local payload "{\\"active_users\\":$activeUsers,\\"cpu_load\\":$cpuLoad,\\"uptime\\":\\"$uptime\\"}"\n/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`,
                          'Script telemetría'
                        )
                      }
                      className="btn-dark"
                      style={{ padding: '0.25rem 0.55rem', fontSize: '0.68rem' }}
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="console-pre">
{`:local apiSecret "${activeDevice?.api_secret || 'TU_API_SECRET'}"
:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"
:local activeUsers [/ip hotspot active print count-only]
:local cpuLoad [/system resource get cpu-load]
:local uptime [/system resource get uptime]
:local payload "{\\"active_users\\":$activeUsers,\\"cpu_load\\":$cpuLoad,\\"uptime\\":\\"$uptime\\"}"
/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
