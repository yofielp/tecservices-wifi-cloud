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

  // Datos principales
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

  // Formulario de edición de sede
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

  // Formulario nuevo router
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
    if (session) {
      loadSites();
    }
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

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600 font-semibold">Cargando Tecservices Wi-Fi Cloud...</div>;
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
        <form onSubmit={handleLogin} className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm space-y-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600">Tecservices Wi-Fi Cloud</span>
            <h1 className="text-xl font-extrabold text-slate-900 mt-1">Acceso Administrativo</h1>
            <p className="text-xs text-slate-500">Gestiona portales cautivos, cupones y routers MikroTik</p>
          </div>
          {authError && <div className="p-2.5 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">{authError}</div>}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Correo electrónico</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-sm">
            Iniciar Sesión
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col">
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg border border-slate-700">
          {toast}
        </div>
      )}

      {/* Barra Superior */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center font-extrabold text-sm">
              TW
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-sm md:text-base">Tecservices Wi-Fi Cloud</h1>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  En Línea
                </span>
              </div>
              <p className="text-xs text-slate-400">Gestión de Portales Cautivos, Leads y MikroTik</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white text-xs font-bold rounded-lg px-3 py-2 outline-none"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <a
              href={`/p/${siteForm.slug || 'la-victoria'}`}
              target="_blank"
              rel="noreferrer"
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg"
            >
              Ver Portal Cautivo
            </a>

            <button
              onClick={handleLogout}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-lg"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        {/* Pestañas de Navegación */}
        <nav className="bg-white p-2 rounded-xl border border-slate-200 flex flex-wrap gap-1.5 shadow-sm">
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
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* TAB 1: RESUMEN & TELEMETRÍA */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-500">Clientes Capturados (Leads)</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</p>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">Con consentimiento Ley 1581</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-500">Cupones Emitidos</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{coupons.length}</p>
                <p className="text-[11px] text-slate-500 mt-1">{redeemedCount} canjeados en caja</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-500">Tasa de Canje en Local</p>
                <p className="text-2xl font-extrabold text-blue-600 mt-1">
                  {coupons.length > 0 ? Math.round((redeemedCount / coupons.length) * 100) : 0}%
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Conversión Wi-Fi a venta</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-500">Estado Router Principal</p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                  {activeDevice ? activeDevice.status?.toUpperCase() : 'SIN ROUTER'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {activeDevice ? `${activeDevice.name} (${activeDevice.model})` : 'Registra un MikroTik'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-extrabold text-sm text-slate-900">Enlace Público del Portal Cautivo</h2>
                <p className="text-xs text-slate-500">
                  Esta es la URL a la que el router MikroTik redirige a los clientes al conectarse al Wi-Fi:
                </p>
                <div className="flex items-center gap-2">
                  <input readOnly value={portalUrl} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono" />
                  <button onClick={() => copyText(portalUrl, 'URL del portal')} className="bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-lg shrink-0">
                    Copiar
                  </button>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-extrabold text-sm text-slate-900">Últimos Cupones Emitidos</h2>
                {coupons.length === 0 ? (
                  <p className="text-xs text-slate-500">Aún no se han generado cupones en esta sede.</p>
                ) : (
                  <div className="space-y-2">
                    {coupons.slice(0, 4).map((c) => (
                      <div key={c.id} className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                        <div>
                          <span className="font-mono font-extrabold text-slate-900">{c.code}</span>
                          <span className="text-slate-500 ml-2">{c.wifi_leads?.full_name || 'Cliente Wi-Fi'}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${c.status === 'redeemed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                          {c.status === 'redeemed' ? 'Canjeado' : 'Activo'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PUBLICIDAD & DISEÑO PORTAL */}
        {activeTab === 'portal' && (
          <form onSubmit={handleSaveSite} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-extrabold text-base text-slate-900">Identidad, Colores y Contacto</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la Sede</label>
                  <input value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Slug URL (solo lectura)</label>
                  <input readOnly value={siteForm.slug} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Color Primario</label>
                  <input type="color" value={siteForm.primary_color} onChange={(e) => setSiteForm({ ...siteForm, primary_color: e.target.value })} className="w-full h-9 border border-slate-300 rounded-lg p-1" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Color Acento / Botones</label>
                  <input type="color" value={siteForm.accent_color} onChange={(e) => setSiteForm({ ...siteForm, accent_color: e.target.value })} className="w-full h-9 border border-slate-300 rounded-lg p-1" />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-slate-700">Mostrar datos de contacto y horario</span>
                <input type="checkbox" checked={siteForm.show_contact} onChange={(e) => setSiteForm({ ...siteForm, show_contact: e.target.checked })} className="w-4 h-4" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dirección</label>
                  <input value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono / WhatsApp</label>
                  <input value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Horario</label>
                  <input value={siteForm.schedule} onChange={(e) => setSiteForm({ ...siteForm, schedule: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-slate-700">Mostrar botones de Redes Sociales</span>
                <input type="checkbox" checked={siteForm.show_socials} onChange={(e) => setSiteForm({ ...siteForm, show_socials: e.target.checked })} className="w-4 h-4" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="URL Instagram" value={siteForm.instagram_url} onChange={(e) => setSiteForm({ ...siteForm, instagram_url: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input placeholder="URL Facebook" value={siteForm.facebook_url} onChange={(e) => setSiteForm({ ...siteForm, facebook_url: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input placeholder="URL TikTok" value={siteForm.tiktok_url} onChange={(e) => setSiteForm({ ...siteForm, tiktok_url: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input placeholder="URL WhatsApp (https://wa.me/...)" value={siteForm.whatsapp_url} onChange={(e) => setSiteForm({ ...siteForm, whatsapp_url: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-extrabold text-base text-slate-900">Banner Promocional, Cupón y Ley 1581</h2>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-slate-700">Mostrar Banner Principal</span>
                <input type="checkbox" checked={siteForm.show_banner} onChange={(e) => setSiteForm({ ...siteForm, show_banner: e.target.checked })} className="w-4 h-4" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Título del Banner</label>
                <input value={siteForm.banner_title} onChange={(e) => setSiteForm({ ...siteForm, banner_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subtítulo / Descripción</label>
                <input value={siteForm.banner_subtitle} onChange={(e) => setSiteForm({ ...siteForm, banner_subtitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-slate-700">Mostrar Botón de Acción (CTA)</span>
                <input type="checkbox" checked={siteForm.show_cta} onChange={(e) => setSiteForm({ ...siteForm, show_cta: e.target.checked })} className="w-4 h-4" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Texto del botón (Ej: Ver Catálogo)" value={siteForm.cta_text} onChange={(e) => setSiteForm({ ...siteForm, cta_text: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input placeholder="Enlace destino (https://...)" value={siteForm.cta_url} onChange={(e) => setSiteForm({ ...siteForm, cta_url: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">Cupón Automático al Conectarse</span>
                  <input type="checkbox" checked={siteForm.coupon_enabled} onChange={(e) => setSiteForm({ ...siteForm, coupon_enabled: e.target.checked })} className="w-4 h-4" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input placeholder="Nombre bono" value={siteForm.coupon_title} onChange={(e) => setSiteForm({ ...siteForm, coupon_title: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                  <input placeholder="Valor (10% DCTO)" value={siteForm.coupon_value} onChange={(e) => setSiteForm({ ...siteForm, coupon_value: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                  <input type="number" placeholder="Días validez" value={siteForm.coupon_days} onChange={(e) => setSiteForm({ ...siteForm, coupon_days: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cláusula Legal (Ley 1581 de 2012)</label>
                <textarea rows={2} value={siteForm.legal_clauses} onChange={(e) => setSiteForm({ ...siteForm, legal_clauses: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>

              <button type="submit" disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs shadow">
                {saving ? 'Guardando cambios...' : 'Guardar Todos los Cambios'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: CUPONES & CAJA */}
        {activeTab === 'coupons' && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">Cupones Emitidos y Canje en Caja</h2>
                <p className="text-xs text-slate-500">Valida el código presentado por el cliente en mostrador</p>
              </div>
              <input
                placeholder="Buscar por código, nombre o celular..."
                value={couponSearch}
                onChange={(e) => setCouponSearch(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="p-3">Código</th>
                    <th className="p-3">Cliente / WhatsApp</th>
                    <th className="p-3">Beneficio</th>
                    <th className="p-3">Vencimiento</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCoupons.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-500">No hay cupones registrados aún.</td></tr>
                  ) : (
                    filteredCoupons.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-mono font-extrabold text-slate-900">{c.code}</td>
                        <td className="p-3">
                          <div className="font-bold">{c.wifi_leads?.full_name || 'Invitado'}</div>
                          <div className="text-slate-500">{c.wifi_leads?.phone || '-'}</div>
                        </td>
                        <td className="p-3 font-semibold">{c.title || c.discount_label || 'Bono Bienvenida'}</td>
                        <td className="p-3 text-slate-500">{c.expires_at ? new Date(c.expires_at).toLocaleDateString('es-CO') : 'Sin límite'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${c.status === 'redeemed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                            {c.status === 'redeemed' ? 'CANJEADO' : 'PENDIENTE'}
                          </span>
                        </td>
                        <td className="p-3">
                          {c.status !== 'redeemed' ? (
                            <button onClick={() => handleRedeemCoupon(c.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs">
                              Canjear en Caja
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Redimido</span>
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

        {/* TAB 4: CLIENTES / LEADS */}
        {activeTab === 'leads' && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">Base de Datos de Clientes Wi-Fi</h2>
                <p className="text-xs text-slate-500">Registros capturados desde el portal cautivo</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  placeholder="Filtrar por nombre o teléfono..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs w-56"
                />
                <button onClick={exportLeadsCSV} className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2 rounded-lg text-xs">
                  Exportar CSV (Excel)
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="p-3">Nombre</th>
                    <th className="p-3">WhatsApp</th>
                    <th className="p-3">Correo</th>
                    <th className="p-3">MAC Dispositivo</th>
                    <th className="p-3">Ley 1581</th>
                    <th className="p-3">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-500">Aún no hay clientes registrados.</td></tr>
                  ) : (
                    filteredLeads.map((l) => (
                      <tr key={l.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{l.full_name}</td>
                        <td className="p-3 font-mono">{l.phone}</td>
                        <td className="p-3 text-slate-600">{l.email || '-'}</td>
                        <td className="p-3 font-mono text-slate-500">{l.mac_address || '-'}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">Aceptado</span>
                        </td>
                        <td className="p-3 text-slate-500">{new Date(l.created_at).toLocaleString('es-CO')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: ROUTERS & SCRIPTS MIKROTIK */}
        {activeTab === 'mikrotik' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lista de Routers */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <h2 className="font-extrabold text-base text-slate-900">Dispositivos MikroTik Vinculados</h2>
                {devices.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900">{d.name} • {d.model}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">{d.status}</span>
                    </div>
                    <p className="text-slate-600">Serial: <span className="font-mono">{d.serial_number}</span></p>
                    <p className="text-slate-600">Hotspot User: <span className="font-mono font-bold">{d.hotspot_user}</span> / Pass: <span className="font-mono font-bold">{d.hotspot_pass}</span></p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono text-[11px] text-slate-500 truncate max-w-[260px]">API Secret: {d.api_secret}</span>
                      <button onClick={() => copyText(d.api_secret, 'API Secret')} className="bg-slate-900 text-white px-2.5 py-1 rounded text-[11px] font-bold">
                        Copiar Secret
                      </button>
                    </div>
                  </div>
                ))}

                <form onSubmit={handleAddDevice} className="border-t border-slate-200 pt-4 space-y-3">
                  <h3 className="font-extrabold text-xs text-slate-800 uppercase">Agregar Nuevo Router MikroTik</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="Nombre (Ej: MK-SEDE-2)" value={newDevice.name} onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                    <input placeholder="Modelo (hAP ac2)" value={newDevice.model} onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                    <input placeholder="Serial" value={newDevice.serial_number} onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                    <input placeholder="Usuario Hotspot" value={newDevice.hotspot_user} onChange={(e) => setNewDevice({ ...newDevice, hotspot_user: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs" />
                  </div>
                  <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-xs">
                    Registrar Dispositivo
                  </button>
                </form>
              </div>

              {/* Guía de Scripts RouterOS */}
              <div className="bg-slate-900 text-slate-200 p-5 rounded-xl shadow-sm space-y-4 font-mono text-xs">
                <h2 className="font-sans font-extrabold text-base text-white">Comandos Listos para MikroTik RouterOS</h2>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-emerald-400 font-bold">1. Walled Garden (Terminal MikroTik)</span>
                    <button
                      onClick={() =>
                        copyText(
                          `/ip hotspot walled-garden\nadd dst-host=tecservices-wifi-cloud.vercel.app action=allow\nadd dst-host=*.vercel.app action=allow\nadd dst-host=*.supabase.co action=allow`,
                          'Comando Walled Garden'
                        )
                      }
                      className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-[11px]"
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="bg-slate-950 p-3 rounded-lg overflow-x-auto text-[11px] text-slate-300">
{`/ip hotspot walled-garden
add dst-host=tecservices-wifi-cloud.vercel.app action=allow
add dst-host=*.vercel.app action=allow
add dst-host=*.supabase.co action=allow`}
                  </pre>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-blue-400 font-bold">2. Archivo hotspot/login.html</span>
                    <button
                      onClick={() =>
                        copyText(
                          `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)"></head><body><script>window.location.href="${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)";</script></body></html>`,
                          'HTML login.html'
                        )
                      }
                      className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-[11px]"
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="bg-slate-950 p-3 rounded-lg overflow-x-auto text-[11px] text-slate-300">
{`<meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)">`}
                  </pre>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-amber-400 font-bold">3. Script Telemetría (Scheduler 5 min)</span>
                    <button
                      onClick={() =>
                        copyText(
                          `:local apiSecret "${activeDevice?.api_secret || 'TU_API_SECRET'}"\n:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"\n:local activeUsers [/ip hotspot active print count-only]\n:local cpuLoad [/system resource get cpu-load]\n:local uptime [/system resource get uptime]\n:local payload "{\\"active_users\\":$activeUsers,\\"cpu_load\\":$cpuLoad,\\"uptime\\":\\"$uptime\\"}"\n/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`,
                          'Script de telemetría'
                        )
                      }
                      className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-[11px]"
                    >
                      Copiar
                    </button>
                  </div>
                  <pre className="bg-slate-950 p-3 rounded-lg overflow-x-auto text-[11px] text-slate-300">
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
          </div>
        )}
      </main>
    </div>
  );
}
