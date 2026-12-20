'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const PALETTE_PRESETS = [
  { name: 'Rojo & Negro Racing', primary: '#0f172a', accent: '#dc2626', secondary: '#fef2f2' },
  { name: 'Azul Corporativo SaaS', primary: '#0f172a', accent: '#2563eb', secondary: '#eff6ff' },
  { name: 'Esmeralda & Pizarra', primary: '#064e3b', accent: '#10b981', secondary: '#ecfdf5' },
  { name: 'Café & Dorado Artesanal', primary: '#451a03', accent: '#d97706', secondary: '#fffbeb' },
  { name: 'Turquesa Clínico', primary: '#164e63', accent: '#06b6d4', secondary: '#ecfeff' },
  { name: 'Morado & Neón Moderno', primary: '#1e1b4b', accent: '#7c3aed', secondary: '#f5f3ff' }
];

const ALL_MODULES = [
  { key: 'dashboard', label: '1. Dashboard Métricas' },
  { key: 'simulator', label: '2. Vista Previa Portal' },
  { key: 'design', label: '3. Diseño & Paletas' },
  { key: 'coupons', label: '4. Cupones & Caja' },
  { key: 'leads', label: '5. Clientes / Leads' },
  { key: 'mikrotik', label: '6. Routers & MikroTik' },
  { key: 'admin_users', label: '7. Empresas & Usuarios' }
];

const ROLE_PRESETS = {
  super_admin: {
    label: 'Super Admin (Global)',
    perms: { dashboard: true, simulator: true, design: true, coupons: true, leads: true, mikrotik: true, admin_users: true }
  },
  client_admin: {
    label: 'Admin de Negocio',
    perms: { dashboard: true, simulator: true, design: true, coupons: true, leads: true, mikrotik: true, admin_users: false }
  },
  cashier: {
    label: 'Cajero / Mostrador',
    perms: { dashboard: false, simulator: true, design: false, coupons: true, leads: false, mikrotik: false, admin_users: false }
  },
  marketing: {
    label: 'Marketing & Diseño',
    perms: { dashboard: true, simulator: true, design: true, coupons: false, leads: true, mikrotik: false, admin_users: false }
  }
};

export default function TecservicesWifiCloudAdmin() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [orgs, setOrgs] = useState([]);
  const [sites, setSites] = useState([]);
  const [appUsers, setAppUsers] = useState([]);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);

  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [devices, setDevices] = useState([]);
  const [leads, setLeads] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const [activeTab, setActiveTab] = useState('dashboard');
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
    secondary_color: '#fef2f2',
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
    stamps_enabled: true,
    stamps_target: 5,
    stamps_reward: 'Beneficio Cliente Frecuente',
    legal_clauses: '',
    bandwidth_up: '2M',
    bandwidth_down: '5M',
    session_timeout: '2h',
    keepalive_timeout: '1h',
    shared_users: 50,
    cookie_lifetime: '3d'
  });

  const [newDevice, setNewDevice] = useState({
    name: '',
    model: 'RouterBOARD 2011iL',
    serial_number: '',
    hotspot_user: 'invitado_wifi',
    hotspot_pass: 'Tec2026*'
  });

  const [newOrgForm, setNewOrgForm] = useState({
    orgName: '',
    nit: '',
    siteName: '',
    siteSlug: '',
    address: '',
    phone: '',
    primary_color: '#0f172a',
    accent_color: '#2563eb',
    secondary_color: '#eff6ff'
  });

  const [newUserForm, setNewUserForm] = useState({
    full_name: '',
    email: '',
    org_id: '',
    role: 'client_admin',
    permissions: ROLE_PRESETS.client_admin.perms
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
      loadMasterData();
    }
  }, [session]);

  const loadMasterData = async () => {
    const [orgRes, siteRes, userRes] = await Promise.all([
      supabase.from('organizations').select('*').order('created_at', { ascending: true }),
      supabase.from('sites').select('*').order('created_at', { ascending: true }),
      supabase.from('app_users').select('*').order('created_at', { ascending: true })
    ]);

    const loadedOrgs = orgRes.data || [];
    const loadedSites = siteRes.data || [];
    const loadedUsers = userRes.data || [];

    setOrgs(loadedOrgs);
    setSites(loadedSites);
    setAppUsers(loadedUsers);

    const me = loadedUsers.find((u) => u.email?.toLowerCase() === session?.user?.email?.toLowerCase()) || {
      full_name: session?.user?.email || 'Administrador',
      email: session?.user?.email,
      role: 'super_admin',
      org_id: loadedOrgs[0]?.id || '',
      permissions: ROLE_PRESETS.super_admin.perms
    };
    setCurrentUserProfile(me);

    const initialOrgId =
      me.role === 'super_admin'
        ? (selectedOrgId || loadedOrgs[0]?.id || '')
        : (me.org_id || loadedOrgs[0]?.id || '');

    setSelectedOrgId(initialOrgId);
    setNewUserForm((prev) => ({ ...prev, org_id: initialOrgId }));

    const orgSites = loadedSites.filter((s) => s.org_id === initialOrgId);
    if (orgSites.length > 0 && !orgSites.some((s) => s.id === selectedSiteId)) {
      setSelectedSiteId(orgSites[0].id);
    } else if (loadedSites.length > 0 && !selectedSiteId) {
      setSelectedSiteId(loadedSites[0].id);
    }
  };

  const visibleSites = useMemo(() => {
    if (!selectedOrgId) return sites;
    const filtered = sites.filter((s) => s.org_id === selectedOrgId);
    return filtered.length > 0 ? filtered : sites;
  }, [sites, selectedOrgId]);

  useEffect(() => {
    if (visibleSites.length > 0 && !visibleSites.some((s) => s.id === selectedSiteId)) {
      setSelectedSiteId(visibleSites[0].id);
    }
  }, [visibleSites, selectedSiteId]);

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
          secondary_color: current.secondary_color || '#fef2f2',
          show_banner: current.show_banner ?? true,
          banner_title: current.banner_title || '¡Wi-Fi Gratis para Clientes!',
          banner_subtitle: current.banner_subtitle || 'Conéctate y reclama tu beneficio exclusivo en caja.',
          show_cta: current.show_cta ?? true,
          cta_text: current.cta_text || 'Ver Catálogo en WhatsApp',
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
          stamps_enabled: current.stamps_enabled ?? true,
          stamps_target: current.stamps_target || 5,
          stamps_reward: current.stamps_reward || 'Premio por Fidelidad',
          legal_clauses: inc.extra_legal_clauses || 'Autorizo el tratamiento de mis datos personales conforme a la Ley 1581 de 2012.',
          bandwidth_up: current.bandwidth_up || '2M',
          bandwidth_down: current.bandwidth_down || '5M',
          session_timeout: current.session_timeout || '2h',
          keepalive_timeout: current.keepalive_timeout || '1h',
          shared_users: current.shared_users || 50,
          cookie_lifetime: current.cookie_lifetime || '3d'
        });
      }
      loadSiteResources(selectedSiteId);
    }
  }, [selectedSiteId, sites]);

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

  const userPermissions = currentUserProfile?.permissions || ROLE_PRESETS.super_admin.perms;
  const availableTabs = useMemo(
    () => ALL_MODULES.filter((m) => userPermissions[m.key]),
    [userPermissions]
  );

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.key === activeTab)) {
      setActiveTab(availableTabs[0].key);
    }
  }, [availableTabs, activeTab]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const applyPreset = (preset) => {
    setSiteForm((prev) => ({
      ...prev,
      primary_color: preset.primary,
      accent_color: preset.accent,
      secondary_color: preset.secondary
    }));
    notify(`Paleta "${preset.name}" aplicada (recuerda guardar cambios)`);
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
      secondary_color: siteForm.secondary_color,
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
      bandwidth_up: siteForm.bandwidth_up || '2M',
      bandwidth_down: siteForm.bandwidth_down || '5M',
      session_timeout: siteForm.session_timeout || '2h',
      keepalive_timeout: siteForm.keepalive_timeout || '1h',
      shared_users: Number(siteForm.shared_users) || 50,
      cookie_lifetime: siteForm.cookie_lifetime || '3d',
      stamps_enabled: siteForm.stamps_enabled,
      stamps_target: Number(siteForm.stamps_target) || 5,
      stamps_reward: siteForm.stamps_reward,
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
      notify('Diseño, cuotas y configuración guardados en tiempo real');
      loadMasterData();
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
      serial_number: newDevice.serial_number || `MK-${Date.now()}`, status: 'online', hotspot_user: newDevice.hotspot_user, hotspot_pass: newDevice.hotspot_pass, api_secret: randomSecret });  if (error) { notify('Error al agregar router: ' + error.message); } else { notify('Router MikroTik registrado'); setNewDevice({ name: '', model: 'RouterBOARD 2011iL', serial_number: '', hotspot_user: 'invitado_wifi', hotspot_pass: 'Tec2026*' }); loadSiteResources(selectedSiteId); } };  const handleCreateOrgAndSite = async (e) => { e.preventDefault(); if (!newOrgForm.orgName \vert{}\vert{} !newOrgForm.siteName) return;  const slugSource = newOrgForm.siteSlug \vert{}\vert{} newOrgForm.orgName; const cleanSlug = slugSource .toLowerCase() .trim() .replace(/[^a-z0-9-]/g, '-') .replace(/-+/g, '-') .replace(/^-\vert{}-$/g, '') \vert{}\vert{} `sede-${Date.now()}`;

    const { data: orgData, error: orgErr } = await supabase
      .from('organizations')
      .insert({
        name: newOrgForm.orgName,
        nit: (newOrgForm.nit || '').trim() || 'SIN-NIT',
        primary_color: newOrgForm.primary_color,
        accent_color: newOrgForm.accent_color,
        secondary_color: newOrgForm.secondary_color
      })
      .select()
      .single();

    if (orgErr) {
      notify('Error creando empresa: ' + orgErr.message);
      return;
    }

    const { error: siteErr } = await supabase.from('sites').insert({
      org_id: orgData.id,
      name: newOrgForm.siteName,
      slug: cleanSlug,
      address: newOrgForm.address,
      phone: newOrgForm.phone,
      active: true,
      primary_color: newOrgForm.primary_color,
      accent_color: newOrgForm.accent_color,
      secondary_color: newOrgForm.secondary_color,
      banner_title: `¡Bienvenido a ${newOrgForm.orgName}!`, banner_subtitle: 'Conéctate gratis y obtén un cupón de bienvenida.', cta_text: 'Escribir por WhatsApp' });  if (siteErr) { notify('Empresa creada, error en sede: ' + siteErr.message); } else { notify(`Empresa "${newOrgForm.orgName}" y portal /p/${cleanSlug} creados`);
      setNewOrgForm({
        orgName: '',
        nit: '',
        siteName: '',
        siteSlug: '',
        address: '',
        phone: '',
        primary_color: '#0f172a',
        accent_color: '#2563eb',
        secondary_color: '#eff6ff'
      });
      setSelectedOrgId(orgData.id);
      loadMasterData();
    }
  };

  const handleUpdateOrg = async (orgObj) => {
    const { error } = await supabase
      .from('organizations')
      .update({
        name: orgObj.name,
        nit: (orgObj.nit || '').trim() || 'SIN-NIT',
        primary_color: orgObj.primary_color,
        accent_color: orgObj.accent_color,
        secondary_color: orgObj.secondary_color
      })
      .eq('id', orgObj.id);

    if (error) {
      notify('Error actualizando empresa: ' + error.message);
    } else {
      notify(`Empresa "${orgObj.name}" actualizada`); loadMasterData(); } };  const handleCreateAppUser = async (e) => { e.preventDefault(); if (!newUserForm.full_name \vert{}\vert{} !newUserForm.email) return;  const { error } = await supabase.from('app_users').insert({ full_name: newUserForm.full_name, email: newUserForm.email.toLowerCase().trim(), org_id: newUserForm.org_id \vert{}\vert{} selectedOrgId, role: newUserForm.role, permissions: newUserForm.permissions });  if (error) { notify('Error al crear usuario: ' + error.message); } else { notify(`Usuario ${newUserForm.full_name} registrado con permisos asignados`);
      setNewUserForm({
        full_name: '',
        email: '',
        org_id: selectedOrgId,
        role: 'client_admin',
        permissions: ROLE_PRESETS.client_admin.perms
      });
      loadMasterData();
    }
  };

  const handleToggleUserPermission = async (userObj, permKey) => {
    const updatedPerms = {
      ...userObj.permissions,
      [permKey]: !userObj.permissions?.[permKey]
    };

    const { error } = await supabase
      .from('app_users')
      .update({ permissions: updatedPerms })
      .eq('id', userObj.id);

    if (!error) {
      notify('Permisos actualizados');
      loadMasterData();
    }
  };

  const handleChangeUserRole = async (userObj, newRole) => {
    const presetPerms = ROLE_PRESETS[newRole]?.perms || userObj.permissions;
    const { error } = await supabase
      .from('app_users')
      .update({ role: newRole, permissions: presetPerms })
      .eq('id', userObj.id);

    if (!error) {
      notify(`Rol cambiado a ${ROLE_PRESETS[newRole]?.label \vert{}\vert{} newRole}`); loadMasterData(); } };  const exportLeadsCSV = () => { if (leads.length === 0) { notify('No hay leads para exportar'); return; } const headers = ['Nombre', 'WhatsApp', 'Correo', 'MAC', 'Consentimiento_Ley1581', 'Fecha']; const rows = leads.map((l) => [ `"${(l.full_name || '').replace(/"/g, '""')}"`,
      `"${l.phone \vert{}\vert{} ''}"`, `"${l.email || ''}"`,
      `"${l.mac_address \vert{}\vert{} ''}"`, l.accepted_terms ? 'SI' : 'NO', `"${new Date(l.created_at).toLocaleString('es-CO')}"`
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `leads_${siteForm.slug \vert{}\vert{} 'wifi'}.csv`); document.body.appendChild(link); link.click(); document.body.removeChild(link); };  const copyText = (text, label) => { navigator.clipboard.writeText(text); notify(`${label} copiado al portapapeles`);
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
  const conversionRate = coupons.length > 0 ? Math.round((redeemedCount / coupons.length) * 100) : 0;
  const activeDevice = devices[0];
  const portalUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/p/${siteForm.slug \vert{}\vert{} 'la-victoria'}` : `https://tecservices-wifi-cloud.vercel.app/p/${siteForm.slug || 'la-victoria'}`;

  const weeklyChart = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('es-CO', { weekday: 'short' });
      const count = leads.filter((l) => (l.created_at || '').slice(0, 10) === dateStr).length;
      days.push({ label: dayLabel, count });
    }
    const max = Math.max(...days.map((d) => d.count), 1);
    return days.map((d) => ({ ...d, pct: Math.max(Math.round((d.count / max) * 100), d.count > 0 ? 18 : 6) }));
  }, [leads]);

  const dynamicStyles = (
    <style>{`
      :root {
        --brand-primary: ${siteForm.primary_color || '#0f172a'};
        --brand-accent: ${siteForm.accent_color || '#dc2626'};
        --brand-soft: ${siteForm.secondary_color || '#fef2f2'};
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif;
        background: #f1f5f9; color: #1e293b; line-height: 1.45;
      }
      button, input, select, textarea { font-family: inherit; }
      button { cursor: pointer; }
      .saas-wrap { min-height: 100vh; display: flex; flex-direction: column; }
      .topbar {
        background: var(--brand-primary); color: #fff; position: sticky; top: 0; z-index: 40;
        border-bottom: 1px solid rgba(255,255,255,0.12); box-shadow: 0 4px 14px rgba(15,23,42,0.16);
      }
      .topbar-inner {
        max-width: 1400px; margin: 0 auto; padding: 0.7rem 1rem;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
      }
      .brand-box { display: flex; align-items: center; gap: 0.75rem; }
      .brand-avatar {
        width: 40px; height: 40px; border-radius: 11px; background: var(--brand-accent);
        display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 0.95rem; color: #fff;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      }
      .pill-online {
        font-size: 0.64rem; font-weight: 800; text-transform: uppercase; padding: 0.14rem 0.5rem;
        border-radius: 999px; background: rgba(16,185,129,0.2); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.35);
      }
      .top-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; }
      .select-pill {
        background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.18);
        border-radius: 10px; padding: 0.35rem 0.65rem; display: flex; align-items: center; gap: 0.4rem;
      }
      .select-pill select { background: transparent; border: none; color: #fff; font-size: 0.78rem; font-weight: 700; outline: none; }
      .select-pill option { color: #0f172a; background: #fff; }
      .container {
        max-width: 1400px; width: 100%; margin: 0 auto; padding: 1.2rem 1rem 2.5rem;
        display: flex; flex-direction: column; gap: 1.15rem; flex: 1;
      }
      .nav-bar {
        background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 0.55rem;
        display: flex; flex-wrap: wrap; gap: 0.4rem; box-shadow: 0 1px 3px rgba(15,23,42,0.05);
      }
      .nav-tab {
        border: 1px solid transparent; background: transparent; color: #475569;
        font-size: 0.77rem; font-weight: 700; padding: 0.5rem 0.85rem; border-radius: 10px; transition: all 0.15s;
      }
      .nav-tab:hover { background: #f1f5f9; color: #0f172a; }
      .nav-tab.active {
        background: var(--brand-soft); color: var(--brand-accent);
        border-color: var(--brand-accent); font-weight: 800;
      }
      .card {
        background: #fff; border: 1px solid #e2e8f0; border-radius: 16px;
        box-shadow: 0 1px 3px rgba(15,23,42,0.05);
      }
      .panel { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.9rem; }
      .panel-title { font-size: 0.96rem; font-weight: 800; color: #0f172a; }
      .panel-sub { font-size: 0.75rem; color: #64748b; }
      .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.9rem; }
      .kpi-card { padding: 1.1rem; border-top: 3
