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
      serial_number: newDevice.serial_number || `MK-${Date.now()}`,
      status: 'online',
      hotspot_user: newDevice.hotspot_user,
      hotspot_pass: newDevice.hotspot_pass,
      api_secret: randomSecret
    });

    if (error) {
      notify('Error al agregar router: ' + error.message);
    } else {
      notify('Router MikroTik registrado');
      setNewDevice({ name: '', model: 'RouterBOARD 2011iL', serial_number: '', hotspot_user: 'invitado_wifi', hotspot_pass: 'Tec2026*' });
      loadSiteResources(selectedSiteId);
    }
  };

  const handleCreateOrgAndSite = async (e) => {
    e.preventDefault();
    if (!newOrgForm.orgName || !newOrgForm.siteName || !newOrgForm.siteSlug) return;

    const cleanSlug = newOrgForm.siteSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-');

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
      banner_title: `¡Bienvenido a ${newOrgForm.orgName}!`,
      banner_subtitle: 'Conéctate gratis y obtén un cupón de bienvenida.',
      cta_text: 'Escribir por WhatsApp'
    });

    if (siteErr) {
      notify('Empresa creada, error en sede: ' + siteErr.message);
    } else {
      notify(`Empresa "${newOrgForm.orgName}" y portal /p/${cleanSlug} creados`);
      setNewOrgForm({
        orgName: '',
        siteName: '',
        siteSlug: '',
        address: '',
        phone: '',
        primary_color: '#0f172a',
        accent_color: '#2563eb',
        secondary_color: '#eff6ff'
      });
      loadMasterData();
    }
  };

  const handleCreateAppUser = async (e) => {
    e.preventDefault();
    if (!newUserForm.full_name || !newUserForm.email) return;

    const { error } = await supabase.from('app_users').insert({
      full_name: newUserForm.full_name,
      email: newUserForm.email.toLowerCase().trim(),
      org_id: newUserForm.org_id || selectedOrgId,
      role: newUserForm.role,
      permissions: newUserForm.permissions
    });

    if (error) {
      notify('Error al crear usuario: ' + error.message);
    } else {
      notify(`Usuario ${newUserForm.full_name} registrado con permisos asignados`);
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
      notify(`Rol cambiado a ${ROLE_PRESETS[newRole]?.label || newRole}`);
      loadMasterData();
    }
  };

  const exportLeadsCSV = () => {
    if (leads.length === 0) {
      notify('No hay leads para exportar');
      return;
    }
    const headers = ['Nombre', 'WhatsApp', 'Correo', 'MAC', 'Consentimiento_Ley1581', 'Fecha'];
    const rows = leads.map((l) => [
      `"${(l.full_name || '').replace(/"/g, '""')}"`,
      `"${l.phone || ''}"`,
      `"${l.email || ''}"`,
      `"${l.mac_address || ''}"`,
      l.accepted_terms ? 'SI' : 'NO',
      `"${new Date(l.created_at).toLocaleString('es-CO')}"`
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `leads_${siteForm.slug || 'wifi'}.csv`);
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
  const conversionRate = coupons.length > 0 ? Math.round((redeemedCount / coupons.length) * 100) : 0;
  const activeDevice = devices[0];
  const portalUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/p/${siteForm.slug || 'la-victoria'}`
    : `https://tecservices-wifi-cloud.vercel.app/p/${siteForm.slug || 'la-victoria'}`;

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
      .kpi-card { padding: 1.1rem; border-top: 3px solid var(--brand-accent); }
      .kpi-label { font-size: 0.73rem; font-weight: 700; color: #64748b; }
      .kpi-val { font-size: 1.7rem; font-weight: 900; color: #0f172a; margin: 0.2rem 0; }
      .kpi-note { font-size: 0.71rem; color: #64748b; }
      .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2rem; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; }
      @media (max-width: 920px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
      .form-label { display: block; font-size: 0.72rem; font-weight: 700; color: #334155; margin-bottom: 0.22rem; }
      .form-input, .form-textarea, .form-select {
        width: 100%; border: 1px solid #cbd5e1; border-radius: 10px;
        padding: 0.5rem 0.7rem; font-size: 0.79rem; color: #0f172a; background: #fff; outline: none;
      }
      .form-input:focus, .form-textarea:focus, .form-select:focus {
        border-color: var(--brand-accent); box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
      }
      .switch-row {
        display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
        padding: 0.58rem 0.8rem; background: #f8fafc; border: 1px solid #e2e8f0;
        border-radius: 10px; font-size: 0.76rem; font-weight: 700;
      }
      .switch-row input[type="checkbox"] { width: 17px; height: 17px; accent-color: var(--brand-accent); }
      .btn-accent {
        border: none; border-radius: 10px; padding: 0.6rem 1rem;
        background: var(--brand-accent); color: #fff; font-size: 0.79rem; font-weight: 800;
        text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;
      }
      .btn-accent:hover { opacity: 0.92; }
      .btn-dark {
        border: 1px solid #334155; border-radius: 10px; padding: 0.48rem 0.85rem;
        background: #1e293b; color: #fff; font-size: 0.76rem; font-weight: 700;
        text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;
      }
      .btn-dark:hover { background: #334155; }
      .btn-emerald {
        border: none; border-radius: 9px; padding: 0.42rem 0.75rem;
        background: #059669; color: #fff; font-size: 0.73rem; font-weight: 800;
      }
      .badge { display: inline-flex; align-items: center; padding: 0.16rem 0.55rem; border-radius: 999px; font-size: 0.68rem; font-weight: 800; }
      .badge-emerald { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
      .badge-amber { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
      .badge-blue { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
      .table-wrap { width: 100%; overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.78rem; }
      th { padding: 0.65rem 0.75rem; font-size: 0.69rem; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
      td { padding: 0.7rem 0.75rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
      .phone-mockup {
        max-width: 370px; width: 100%; margin: 0 auto; background: #0f172a;
        border-radius: 34px; padding: 10px; box-shadow: 0 20px 35px -10px rgba(15,23,42,0.3);
      }
      .phone-screen {
        background: #f8fafc; border-radius: 25px; padding: 0.9rem;
        display: flex; flex-direction: column; gap: 0.75rem; min-height: 540px;
      }
      .console-box {
        background: #0f172a; color: #e2e8f0; border-radius: 16px; padding: 1.2rem;
        display: flex; flex-direction: column; gap: 0.95rem; font-family: monospace; font-size: 0.75rem;
      }
      .console-pre {
        background: #020617; border: 1px solid #1e293b; border-radius: 10px;
        padding: 0.75rem; overflow-x: auto; font-size: 0.71rem; color: #cbd5e1; white-space: pre-wrap;
      }
      .toast-msg {
        position: fixed; bottom: 1rem; right: 1rem; z-index: 60;
        background: #0f172a; color: #fff; border: 1px solid #334155;
        padding: 0.7rem 1rem; border-radius: 12px; font-size: 0.78rem; font-weight: 700;
      }
    `}</style>
  );

  if (authLoading) {
    return (
      <>
        {dynamicStyles}
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff', fontWeight: 700 }}>
          Cargando Tecservices Wi-Fi Cloud...
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        {dynamicStyles}
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', padding: '1rem' }}>
          <form onSubmit={handleLogin} className="card panel" style={{ maxWidth: '390px', width: '100%' }}>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: '#2563eb' }}>Tecservices Wi-Fi Cloud</div>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>Acceso Administrativo SaaS</h1>
              <p className="panel-sub">Gestión multi-empresa de portales cautivos y MikroTik</p>
            </div>
            {authError && <div style={{ background: '#fff1f2', color: '#be123c', padding: '0.6rem', borderRadius: '8px', fontSize: '0.75rem' }}>{authError}</div>}
            <div>
              <label className="form-label">Correo electrónico</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Contraseña</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="form-input" />
            </div>
            <button type="submit" className="btn-accent" style={{ width: '100%' }}>Iniciar Sesión</button>
          </form>
        </div>
      </>
    );
  }

  return (
    <>
      {dynamicStyles}
      <div className="saas-wrap">
        {toast && <div className="toast-msg">{toast}</div>}

        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand-box">
              <div className="brand-avatar">TW</div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.98rem' }}>Tecservices Wi-Fi Cloud</span>
                  <span className="pill-online">En Línea</span>
                  <span style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.14)', padding: '0.12rem 0.5rem', borderRadius: '999px' }}>
                    {ROLE_PRESETS[currentUserProfile?.role]?.label || 'Super Admin'}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.72)' }}>
                  Usuario: {currentUserProfile?.full_name} ({session.user.email})
                </div>
              </div>
            </div>

            <div className="top-controls">
              {orgs.length > 0 && (
                <div className="select-pill">
                  <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.7)' }}>Empresa:</span>
                  <select
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    disabled={currentUserProfile?.role !== 'super_admin'}
                  >
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="select-pill">
                <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.7)' }}>Sede:</span>
                <select value={selectedSiteId} onChange={(e) => setSelectedSiteId(e.target.value)}>
                  {visibleSites.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <a href={`/p/${siteForm.slug || 'la-victoria'}`} target="_blank" rel="noreferrer" className="btn-accent">
                Abrir Portal Público
              </a>

              <button onClick={handleLogout} className="btn-dark">Salir</button>
            </div>
          </div>
        </header>

        <div className="container">
          <nav className="nav-bar">
            {availableTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`nav-tab ${activeTab === tab.key ? 'active' : ''}`}
              >
                {tab.label}
                {tab.key === 'coupons' ? ` (${coupons.length})` : ''}
                {tab.key === 'leads' ? ` (${leads.length})` : ''}
                {tab.key === 'mikrotik' ? ` (${devices.length})` : ''}
              </button>
            ))}
          </nav>

          {activeTab === 'dashboard' && (
            <>
              <div className="kpi-grid">
                <div className="card kpi-card">
                  <div className="kpi-label">Clientes Capturados (Leads)</div>
                  <div className="kpi-val">{leads.length}</div>
                  <div className="kpi-note" style={{ color: '#059669', fontWeight: 700 }}>Autorizados Ley 1581</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Cupones Emitidos</div>
                  <div className="kpi-val">{coupons.length}</div>
                  <div className="kpi-note">{redeemedCount} redimidos en mostrador</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Tasa de Conversión</div>
                  <div className="kpi-val" style={{ color: 'var(--brand-accent)' }}>{conversionRate}%</div>
                  <div className="kpi-note">Visitas Wi-Fi convertidas en venta</div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-label">Router MikroTik</div>
                  <div className="kpi-val" style={{ fontSize: '1.25rem', paddingTop: '0.2rem', color: '#059669' }}>
                    {activeDevice ? activeDevice.status?.toUpperCase() : 'SIN EQUIPO'}
                  </div>
                  <div className="kpi-note">{activeDevice ? `${activeDevice.name} • ${activeDevice.model}` : 'Sin router vinculado'}</div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card panel">
                  <div className="panel-title">Registros Wi-Fi (Últimos 7 Días)</div>
                  <div className="panel-sub">Actividad diaria capturada en {siteForm.name}</div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.65rem', height: '165px', paddingTop: '1rem' }}>
                    {weeklyChart.map((d, i) => (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', height: '100%', justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#334155' }}>{d.count}</span>
                        <div style={{ width: '100%', height: `${d.pct}%`, background: 'var(--brand-accent)', borderRadius: '8px 8px 2px 2px', transition: 'height 0.3s' }} />
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'capitalize' }}>{d.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card panel">
                  <div className="panel-title">Embudo de Conversión Comercial</div>
                  <div className="panel-sub">Del acceso Wi-Fi al canje efectivo en caja</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.4rem' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.2rem' }}>
                        <span>1. Usuarios Registrados (Leads)</span>
                        <span>{leads.length}</span>
                      </div>
                      <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: leads.length > 0 ? '100%' : '5%', height: '100%', background: 'var(--brand-primary)' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.2rem' }}>
                        <span>2. Cupones Entregados</span>
                        <span>{coupons.length}</span>
                      </div>
                      <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: leads.length > 0 ? `${Math.min(100, Math.round((coupons.length / leads.length) * 100))}%` : '5%', height: '100%', background: '#2563eb' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.2rem' }}>
                        <span>3. Cupones Canjeados en Caja</span>
                        <span>{redeemedCount} ({conversionRate}%)</span>
                      </div>
                      <div style={{ height: '10px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(conversionRate, 4)}%`, height: '100%', background: '#059669' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'simulator' && (
            <div className="grid-2">
              <div className="card panel">
                <div className="panel-title">Enlace Directo y Estado del Portal Cautivo</div>
                <div className="panel-sub">Vista previa sincronizada con la paleta y textos configurados para <strong>{siteForm.name}</strong>.</div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input readOnly value={portalUrl} className="form-input" style={{ fontFamily: 'monospace', background: '#f8fafc' }} />
                  <button onClick={() => copyText(portalUrl, 'Enlace público')} className="btn-dark">Copiar</button>
                </div>

                <div style={{ padding: '0.9rem', background: 'var(--brand-soft)', border: '1px solid var(--brand-accent)', borderRadius: '12px', fontSize: '0.77rem' }}>
                  <strong>Paleta Activa:</strong> Primario <code>{siteForm.primary_color}</code> • Acento <code>{siteForm.accent_color}</code>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <a href={`/p/${siteForm.slug || 'la-victoria'}`} target="_blank" rel="noreferrer" className="btn-accent">
                    Probar Portal Real en Nueva Pestaña
                  </a>
                </div>
              </div>

              <div className="phone-mockup">
                <div className="phone-screen">
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: siteForm.primary_color, color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}>
                      {siteForm.name.slice(0, 2).toUpperCase() || 'WF'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>{siteForm.name || 'Sede Wi-Fi'}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{siteForm.address || 'Zona Wi-Fi Clientes'}</div>
                    </div>
                  </div>

                  {siteForm.show_banner && (
                    <div style={{ background: `linear-gradient(135deg, ${siteForm.primary_color}, ${siteForm.accent_color})`, color: '#fff', borderRadius: '14px', padding: '0.95rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <span style={{ alignSelf: 'flex-start', background: 'rgba(0,0,0,0.28)', fontSize: '0.6rem', fontWeight: 800, padding: '0.15rem 0.45rem', borderRadius: '6px' }}>
                        PROMOCIÓN ACTIVA
                      </span>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{siteForm.banner_title}</div>
                      <div style={{ fontSize: '0.74rem', opacity: 0.92 }}>{siteForm.banner_subtitle}</div>
                      {siteForm.show_cta && (
                        <span style={{ alignSelf: 'flex-start', marginTop: '0.2rem', background: '#fff', color: '#0f172a', padding: '0.35rem 0.7rem', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800 }}>
                          {siteForm.cta_text || 'Ver Oferta'}
                        </span>
                      )}
                    </div>
                  )}

                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.78rem' }}>Conéctate al Wi-Fi Gratis</div>
                    <input readOnly placeholder="Nombre completo" className="form-input" />
                    <input readOnly placeholder="WhatsApp (300...)" className="form-input" />
                    <div style={{ fontSize: '0.66rem', color: '#64748b' }}>☑ {siteForm.legal_clauses}</div>
                    <button type="button" style={{ background: siteForm.accent_color, color: '#fff', border: 'none', borderRadius: '10px', padding: '0.6rem', fontWeight: 800, fontSize: '0.78rem' }}>
                      Conectar y Reclamar {siteForm.coupon_value}
                    </button>
                  </div>

                  {siteForm.stamps_enabled && (
                    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.7rem', fontSize: '0.72rem' }}>
                      <div style={{ fontWeight: 800, marginBottom: '0.35rem' }}>Tarjeta de Fidelidad ({siteForm.stamps_target} visitas)</div>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        {Array.from({ length: Number(siteForm.stamps_target) || 5 }).map((_, idx) => (
                          <span key={idx} style={{ width: '24px', height: '24px', borderRadius: '50%', background: idx === 0 ? siteForm.accent_color : '#e2e8f0', color: idx === 0 ? '#fff' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 800 }}>
                            {idx + 1}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'design' && (
            <form onSubmit={handleSaveSite} className="grid-2">
              <div className="card panel">
                <div className="panel-title">Paleta de Colores e Identidad del Negocio</div>
                <div className="panel-sub">Selecciona un preset de color o personaliza los tonos de marca para esta sede:</div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {PALETTE_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => applyPreset(p)}
                      style={{
                        border: '1px solid #cbd5e1', background: '#fff', borderRadius: '999px',
                        padding: '0.3rem 0.65rem', fontSize: '0.71rem', fontWeight: 700,
                        display: 'inline-flex', alignItems: 'center', gap: '0.35rem'
                      }}
                    >
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: p.primary }} />
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: p.accent }} />
                      {p.name}
                    </button>
                  ))}
                </div>

                <div className="grid-3">
                  <div>
                    <label className="form-label">Color Primario</label>
                    <input type="color" value={siteForm.primary_color} onChange={(e) => setSiteForm({ ...siteForm, primary_color: e.target.value })} className="form-input" style={{ height: '38px', padding: '0.2rem' }} />
                  </div>
                  <div>
                    <label className="form-label">Color Acento / Botones</label>
                    <input type="color" value={siteForm.accent_color} onChange={(e) => setSiteForm({ ...siteForm, accent_color: e.target.value })} className="form-input" style={{ height: '38px', padding: '0.2rem' }} />
                  </div>
                  <div>
                    <label className="form-label">Fondo Suave</label>
                    <input type="color" value={siteForm.secondary_color} onChange={(e) => setSiteForm({ ...siteForm, secondary_color: e.target.value })} className="form-input" style={{ height: '38px', padding: '0.2rem' }} />
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <label className="form-label">Nombre de la Sede</label>
                    <input value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">Slug URL</label>
                    <input readOnly value={siteForm.slug} className="form-input" style={{ background: '#f8fafc', fontFamily: 'monospace' }} />
                  </div>
                </div>

                <label className="switch-row">
                  <span>Mostrar contacto y horarios en el portal</span>
                  <input type="checkbox" checked={siteForm.show_contact} onChange={(e) => setSiteForm({ ...siteForm, show_contact: e.target.checked })} />
                </label>

                <div className="grid-3">
                  <input placeholder="Dirección" value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="form-input" />
                  <input placeholder="Teléfono" value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} className="form-input" />
                  <input placeholder="Horario" value={siteForm.schedule} onChange={(e) => setSiteForm({ ...siteForm, schedule: e.target.value })} className="form-input" />
                </div>

                <label className="switch-row">
                  <span>Mostrar redes sociales</span>
                  <input type="checkbox" checked={siteForm.show_socials} onChange={(e) => setSiteForm({ ...siteForm, show_socials: e.target.checked })} />
                </label>

                <div className="grid-2">
                  <input placeholder="URL Instagram" value={siteForm.instagram_url} onChange={(e) => setSiteForm({ ...siteForm, instagram_url: e.target.value })} className="form-input" />
                  <input placeholder="URL Facebook" value={siteForm.facebook_url} onChange={(e) => setSiteForm({ ...siteForm, facebook_url: e.target.value })} className="form-input" />
                  <input placeholder="URL TikTok" value={siteForm.tiktok_url} onChange={(e) => setSiteForm({ ...siteForm, tiktok_url: e.target.value })} className="form-input" />
                  <input placeholder="URL WhatsApp" value={siteForm.whatsapp_url} onChange={(e) => setSiteForm({ ...siteForm, whatsapp_url: e.target.value })} className="form-input" />
                </div>
              </div>

              <div className="card panel">
                <div className="panel-title">Banner, Cupón, Fidelización y Ley 1581</div>

                <label className="switch-row">
                  <span>Mostrar Banner Promocional</span>
                  <input type="checkbox" checked={siteForm.show_banner} onChange={(e) => setSiteForm({ ...siteForm, show_banner: e.target.checked })} />
                </label>

                <input placeholder="Título del banner" value={siteForm.banner_title} onChange={(e) => setSiteForm({ ...siteForm, banner_title: e.target.value })} className="form-input" />
                <input placeholder="Subtítulo del banner" value={siteForm.banner_subtitle} onChange={(e) => setSiteForm({ ...siteForm, banner_subtitle: e.target.value })} className="form-input" />

                <label className="switch-row">
                  <span>Mostrar Botón CTA</span>
                  <input type="checkbox" checked={siteForm.show_cta} onChange={(e) => setSiteForm({ ...siteForm, show_cta: e.target.checked })} />
                </label>

                <div className="grid-2">
                  <input placeholder="Texto CTA" value={siteForm.cta_text} onChange={(e) => setSiteForm({ ...siteForm, cta_text: e.target.value })} className="form-input" />
                  <input placeholder="Enlace CTA (https://...)" value={siteForm.cta_url} onChange={(e) => setSiteForm({ ...siteForm, cta_url: e.target.value })} className="form-input" />
                </div>

                <label className="switch-row">
                  <span>Cupón Automático de Bienvenida</span>
                  <input type="checkbox" checked={siteForm.coupon_enabled} onChange={(e) => setSiteForm({ ...siteForm, coupon_enabled: e.target.checked })} />
                </label>

                <div className="grid-3">
                  <input placeholder="Nombre cupón" value={siteForm.coupon_title} onChange={(e) => setSiteForm({ ...siteForm, coupon_title: e.target.value })} className="form-input" />
                  <input placeholder="Beneficio (10% DCTO)" value={siteForm.coupon_value} onChange={(e) => setSiteForm({ ...siteForm, coupon_value: e.target.value })} className="form-input" />
                  <input type="number" placeholder="Días validez" value={siteForm.coupon_days} onChange={(e) => setSiteForm({ ...siteForm, coupon_days: e.target.value })} className="form-input" />
                </div>

                <label className="switch-row">
                  <span>Tarjeta de Sellos (Fidelización por Visitas)</span>
                  <input type="checkbox" checked={siteForm.stamps_enabled} onChange={(e) => setSiteForm({ ...siteForm, stamps_enabled: e.target.checked })} />
                </label>

                <div className="grid-2">
                  <input type="number" min={2} max={10} placeholder="Meta visitas (Ej: 5)" value={siteForm.stamps_target} onChange={(e) => setSiteForm({ ...siteForm, stamps_target: e.target.value })} className="form-input" />
                  <input placeholder="Premio al completar" value={siteForm.stamps_reward} onChange={(e) => setSiteForm({ ...siteForm, stamps_reward: e.target.value })} className="form-input" />
                </div>

                <div>
                  <label className="form-label">Cláusula Legal Ley 1581</label>
                  <textarea rows={2} value={siteForm.legal_clauses} onChange={(e) => setSiteForm({ ...siteForm, legal_clauses: e.target.value })} className="form-textarea" />
                </div>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div className="panel-title">Control de Conexión y Ancho de Banda (MikroTik)</div>
                  <div className="grid-3">
                    <div>
                      <label className="form-label">Subida (ej: 2M)</label>
                      <input value={siteForm.bandwidth_up} onChange={(e) => setSiteForm({ ...siteForm, bandwidth_up: e.target.value })} className="form-input" placeholder="2M" />
                    </div>
                    <div>
                      <label className="form-label">Bajada (ej: 5M)</label>
                      <input value={siteForm.bandwidth_down} onChange={(e) => setSiteForm({ ...siteForm, bandwidth_down: e.target.value })} className="form-input" placeholder="5M" />
                    </div>
                    <div>
                      <label className="form-label">Usuarios Simultáneos</label>
                      <input type="number" min={1} max={500} value={siteForm.shared_users} onChange={(e) => setSiteForm({ ...siteForm, shared_users: e.target.value })} className="form-input" />
                    </div>
                  </div>
                  <div className="grid-3">
                    <div>
                      <label className="form-label">Tiempo Sesión</label>
                      <select value={siteForm.session_timeout} onChange={(e) => setSiteForm({ ...siteForm, session_timeout: e.target.value })} className="form-select">
                        <option value="30m">30 minutos</option>
                        <option value="1h">1 hora</option>
                        <option value="2h">2 horas</option>
                        <option value="4h">4 horas</option>
                        <option value="none">Ilimitado</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Keepalive Timeout</label>
                      <select value={siteForm.keepalive_timeout} onChange={(e) => setSiteForm({ ...siteForm, keepalive_timeout: e.target.value })} className="form-select">
                        <option value="5m">5 minutos</option>
                        <option value="30m">30 minutos</option>
                        <option value="1h">1 hora</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Recordar Sesión (Cookie)</label>
                      <select value={siteForm.cookie_lifetime} onChange={(e) => setSiteForm({ ...siteForm, cookie_lifetime: e.target.value })} className="form-select">
                        <option value="1d">1 día</option>
                        <option value="3d">3 días</option>
                        <option value="7d">7 días</option>
                        <option value="30d">30 días</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={saving} className="btn-accent">
                  {saving ? 'Guardando...' : 'Guardar Diseño y Configuración'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'coupons' && (
            <div className="card panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div className="panel-title">Cupones Emitidos y Canje en Caja</div>
                  <div className="panel-sub">Busca el código o teléfono del cliente y registra el canje en mostrador</div>
                </div>
                <input placeholder="Buscar código o WhatsApp..." value={couponSearch} onChange={(e) => setCouponSearch(e.target.value)} className="form-input" style={{ maxWidth: '260px' }} />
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
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>No hay cupones emitidos en esta sede.</td></tr>
                    ) : (
                      filteredCoupons.map((c) => (
                        <tr key={c.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 800 }}>{c.code}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{c.wifi_leads?.full_name || 'Cliente Wi-Fi'}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{c.wifi_leads?.phone || '-'}</div>
                          </td>
                          <td>{c.title || c.discount_label || 'Bono Bienvenida'}</td>
                          <td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('es-CO') : '-'}</td>
                          <td>
                            <span className={`badge ${c.status === 'redeemed' ? 'badge-emerald' : 'badge-amber'}`}>
                              {c.status === 'redeemed' ? 'CANJEADO' : 'ACTIVO'}
                            </span>
                          </td>
                          <td>
                            {c.status !== 'redeemed' ? (
                              <button onClick={() => handleRedeemCoupon(c.id)} className="btn-emerald">Canjear en Caja</button>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Redimido</span>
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
            <div className="card panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div className="panel-title">Base de Clientes / Leads Wi-Fi</div>
                  <div className="panel-sub">Contactos capturados con autorización de datos Ley 1581</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input placeholder="Filtrar nombre o WhatsApp..." value={leadSearch} onChange={(e) => setLeadSearch(e.target.value)} className="form-input" style={{ width: '230px' }} />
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
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>Aún no hay registros en esta sede.</td></tr>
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
              <div className="card panel">
                <div className="panel-title">Dispositivos / Routers MikroTik ({devices.length})</div>

                {devices.map((d) => (
                  <div key={d.id} style={{ padding: '0.85rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{d.name} • {d.model}</strong>
                      <span className="badge badge-emerald">{d.status}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.25rem', color: '#334155' }}>
                      <div>Usuarios activos: <strong>{d.active_users ?? 0}</strong></div>
                      <div>CPU: <strong>{d.cpu_load ?? 0}%</strong></div>
                      <div>RAM libre: <strong>{d.free_memory_mb ?? 0} MB</strong></div>
                      <div>Uptime: <strong>{d.uptime || '-'}</strong></div>
                      <div>RouterOS: <strong>{d.router_os_version || '-'}</strong></div>
                      <div>Último reporte: <strong>{d.last_seen ? new Date(d.last_seen).toLocaleTimeString('es-CO') : '-'}</strong></div>
                    </div>
                    <div>Serial: <code>{d.serial_number}</code></div>
                    <div>Hotspot: <code>{d.hotspot_user}</code> / <code>{d.hotspot_pass}</code></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <code style={{ fontSize: '0.7rem', color: '#64748b' }}>Secret: {d.api_secret}</code>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          onClick={() => {
                            const rateLimit = `${siteForm.bandwidth_up || '2M'}/${siteForm.bandwidth_down || '5M'}`;
                            const st = siteForm.session_timeout === 'none' ? '0s' : (siteForm.session_timeout || '2h');
                            const script = `/ip hotspot user profile set [ find name="default" ] rate-limit="${rateLimit}" session-timeout=${st} keepalive-timeout=${siteForm.keepalive_timeout || '1h'} shared-users=${siteForm.shared_users || 50} add-mac-cookie=yes mac-cookie-timeout=${siteForm.cookie_lifetime || '3d'}\n/ip hotspot profile set [ find name="hsprof1" ] http-cookie-lifetime=${siteForm.cookie_lifetime || '3d'}`;
                            copyText(script, 'Script de Cuotas');
                          }}
                          className="btn-accent"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.7rem' }}
                        >
                          Copiar Cuotas
                        </button>
                        <button type="button" onClick={() => copyText(d.api_secret, 'API Secret')} className="btn-dark" style={{ padding: '0.28rem 0.6rem', fontSize: '0.7rem' }}>
                          Copiar Secret
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <form onSubmit={handleAddDevice} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase' }}>Agregar Nuevo Router</div>
                  <div className="grid-2">
                    <input required placeholder="Nombre (MK-VICTORIA-02)" value={newDevice.name} onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })} className="form-input" />
                    <input placeholder="Modelo" value={newDevice.model} onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })} className="form-input" />
                    <input placeholder="Serial" value={newDevice.serial_number} onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })} className="form-input" />
                    <input placeholder="Usuario Hotspot" value={newDevice.hotspot_user} onChange={(e) => setNewDevice({ ...newDevice, hotspot_user: e.target.value })} className="form-input" />
                  </div>
                  <button type="submit" className="btn-accent">Registrar Router</button>
                </form>
              </div>

              <div className="console-box">
                <div style={{ fontFamily: 'sans-serif', fontWeight: 800, fontSize: '0.95rem', color: '#fff' }}>Scripts RouterOS Listos para Copiar</div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span style={{ color: '#34d399', fontWeight: 700 }}>1. Walled Garden</span>
                    <button onClick={() => copyText(`/ip hotspot walled-garden\nadd dst-host=tecservices-wifi-cloud.vercel.app action=allow\nadd dst-host=*.vercel.app action=allow\nadd dst-host=*.supabase.co action=allow`, 'Walled Garden')} className="btn-dark" style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem' }}>Copiar</button>
                  </div>
                  <pre className="console-pre">{`/ip hotspot walled-garden
add dst-host=tecservices-wifi-cloud.vercel.app action=allow
add dst-host=*.vercel.app action=allow
add dst-host=*.supabase.co action=allow`}</pre>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span style={{ color: '#60a5fa', fontWeight: 700 }}>2. Redirección hotspot/login.html</span>
                    <button onClick={() => copyText(`<meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)">`, 'login.html')} className="btn-dark" style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem' }}>Copiar</button>
                  </div>
                  <pre className="console-pre">{`<meta http-equiv="refresh" content="0; url=${portalUrl}?mac=$(mac)&ip=$(ip)&link_login=$(link-login-only)&link_orig=$(link-orig)">`}</pre>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span style={{ color: '#fbbf24', fontWeight: 700 }}>3. Telemetría Scheduler (5 min)</span>
                    <button onClick={() => copyText(`:local apiSecret "${activeDevice?.api_secret || '6bbfcf78117a0218421178c44e66aaf6'}"\n:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"\n:local activeUsers [/ip hotspot active print count-only]\n:local cpuLoad [/system resource get cpu-load]\n:local uptime [/system resource get uptime]\n:local freeMem ([/system resource get free-memory] / 1048576)\n:local rosVer [/system resource get version]\n:local payload ("{\\"active_users\\":" . $activeUsers . ",\\"cpu_load\\":" . $cpuLoad . ",\\"uptime\\":\\"" . $uptime . "\\",\\"free_memory_mb\\":" . $freeMem . ",\\"ros_version\\":\\"" . $rosVer . "\\"}")\n/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`, 'Telemetría')} className="btn-dark" style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem' }}>Copiar</button>
                  </div>
                  <pre className="console-pre">{`:local apiSecret "${activeDevice?.api_secret || '6bbfcf78117a0218421178c44e66aaf6'}"
:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"
:local activeUsers [/ip hotspot active print count-only]
:local cpuLoad [/system resource get cpu-load]
:local uptime [/system resource get uptime]
:local freeMem ([/system resource get free-memory] / 1048576)
:local rosVer [/system resource get version]
:local payload ("{\\"active_users\\":" . $activeUsers . ",\\"cpu_load\\":" . $cpuLoad . ",\\"uptime\\":\\"" . $uptime . "\\",\\"free_memory_mb\\":" . $freeMem . ",\\"ros_version\\":\\"" . $rosVer . "\\"}")
/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`}</pre>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin_users' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div className="grid-2">
                <form onSubmit={handleCreateOrgAndSite} className="card panel">
                  <div className="panel-title">Crear Nueva Empresa / Cliente y Sede</div>
                  <div className="panel-sub">Crea un nuevo negocio cliente con su propia paleta de colores y URL pública</div>

                  <div className="grid-2">
                    <div>
                      <label className="form-label">Nombre Empresa / Negocio</label>
                      <input required placeholder="Ej: La Casa del Pan" value={newOrgForm.orgName} onChange={(e) => setNewOrgForm({ ...newOrgForm, orgName: e.target.value })} className="form-input" />
                    </div>
                    <div>
                      <label className="form-label">Nombre Sede Inicial</label>
                      <input required placeholder="Ej: Sede Principal" value={newOrgForm.siteName} onChange={(e) => setNewOrgForm({ ...newOrgForm, siteName: e.target.value })} className="form-input" />
                    </div>
                  </div>

                  <div className="grid-3">
                    <div>
                      <label className="form-label">Slug URL (/p/slug)</label>
                      <input required placeholder="la-casa-del-pan" value={newOrgForm.siteSlug} onChange={(e) => setNewOrgForm({ ...newOrgForm, siteSlug: e.target.value })} className="form-input" />
                    </div>
                    <div>
                      <label className="form-label">Dirección</label>
                      <input placeholder="Turbaco / Cartagena" value={newOrgForm.address} onChange={(e) => setNewOrgForm({ ...newOrgForm, address: e.target.value })} className="form-input" />
                    </div>
                    <div>
                      <label className="form-label">Teléfono</label>
                      <input placeholder="300..." value={newOrgForm.phone} onChange={(e) => setNewOrgForm({ ...newOrgForm, phone: e.target.value })} className="form-input" />
                    </div>
                  </div>

                  <div className="grid-3">
                    <div>
                      <label className="form-label">Color Primario</label>
                      <input type="color" value={newOrgForm.primary_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, primary_color: e.target.value })} className="form-input" style={{ height: '36px', padding: '0.15rem' }} />
                    </div>
                    <div>
                      <label className="form-label">Color Acento</label>
                      <input type="color" value={newOrgForm.accent_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, accent_color: e.target.value })} className="form-input" style={{ height: '36px', padding: '0.15rem' }} />
                    </div>
                    <div>
                      <label className="form-label">Color Suave</label>
                      <input type="color" value={newOrgForm.secondary_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, secondary_color: e.target.value })} className="form-input" style={{ height: '36px', padding: '0.15rem' }} />
                    </div>
                  </div>

                  <button type="submit" className="btn-accent">Crear Empresa y Portal</button>
                </form>

                <form onSubmit={handleCreateAppUser} className="card panel">
                  <div className="panel-title">Crear Cuenta de Usuario y Permisos</div>
                  <div className="panel-sub">Asigna el negocio, rol y qué módulos puede ver cada usuario</div>

                  <div className="grid-2">
                    <div>
                      <label className="form-label">Nombre Completo</label>
                      <input required placeholder="Ej: Laura Gómez" value={newUserForm.full_name} onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })} className="form-input" />
                    </div>
                    <div>
                      <label className="form-label">Correo de Acceso</label>
                      <input required type="email" placeholder="caja@negocio.com" value={newUserForm.email} onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })} className="form-input" />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="form-label">Empresa Asignada</label>
                      <select value={newUserForm.org_id} onChange={(e) => setNewUserForm({ ...newUserForm, org_id: e.target.value })} className="form-select">
                        {orgs.map((o) => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Rol Base</label>
                      <select
                        value={newUserForm.role}
                        onChange={(e) => {
                          const r = e.target.value;
                          setNewUserForm({ ...newUserForm, role: r, permissions: ROLE_PRESETS[r]?.perms || newUserForm.permissions });
                        }}
                        className="form-select"
                      >
                        {Object.entries(ROLE_PRESETS).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Módulos Habilitados para este Usuario</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', paddingTop: '0.2rem' }}>
                      {ALL_MODULES.map((m) => (
                        <label key={m.key} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.3rem 0.6rem', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(newUserForm.permissions[m.key])}
                            onChange={(e) =>
                              setNewUserForm({
                                ...newUserForm,
                                permissions: { ...newUserForm.permissions, [m.key]: e.target.checked }
                              })
                            }
                          />
                          {m.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="btn-accent">Guardar Usuario y Permisos</button>
                </form>
              </div>

              <div className="card panel">
                <div className="panel-title">Matriz de Usuarios, Roles y Permisos por Módulo</div>
                <div className="panel-sub">Activa o desactiva módulos en tiempo real para cada usuario registrado</div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Usuario</th>
                        <th>Empresa</th>
                        <th>Rol</th>
                        {ALL_MODULES.map((m) => (
                          <th key={m.key} style={{ textAlign: 'center', fontSize: '0.63rem' }}>{m.label.replace(/^\d+\.\s/, '')}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {appUsers.map((u) => {
                        const orgObj = orgs.find((o) => o.id === u.org_id);
                        return (
                          <tr key={u.id}>
                            <td>
                              <div style={{ fontWeight: 800 }}>{u.full_name}</div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.email}</div>
                            </td>
                            <td><span className="badge badge-blue">{orgObj?.name || 'Global'}</span></td>
                            <td>
                              <select
                                value={u.role}
                                onChange={(e) => handleChangeUserRole(u, e.target.value)}
                                className="form-select"
                                style={{ fontSize: '0.72rem', padding: '0.3rem 0.5rem', minWidth: '145px' }}
                              >
                                {Object.entries(ROLE_PRESETS).map(([k, v]) => (
                                  <option key={k} value={k}>{v.label}</option>
                                ))}
                              </select>
                            </td>
                            {ALL_MODULES.map((m) => (
                              <td key={m.key} style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={Boolean(u.permissions?.[m.key])}
                                  onChange={() => handleToggleUserPermission(u, m.key)}
                                  style={{ width: '16px', height: '16px', accentColor: 'var(--brand-accent)' }}
                                />
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
