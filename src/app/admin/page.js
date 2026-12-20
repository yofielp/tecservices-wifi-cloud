'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import DevicesManager from './components/DevicesManager';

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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadMasterData();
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
    if (!selectedSiteId) return;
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
        stamps_reward: current.stamps_reward || 'Beneficio Cliente Frecuente',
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
  }, [selectedSiteId, sites]);

  const loadSiteResources = async (siteId) => {
    const [devRes, leadsRes, cpnRes] = await Promise.all([
      supabase.from('devices').select('*').order('created_at', { ascending: true }),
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
    notify(`Paleta "${preset.name}" aplicada`);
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

    if (error) notify('Error al guardar: ' + error.message);
    else {
      notify('Diseño, cuotas y configuración guardados');
      loadMasterData();
    }
  };

  const handleRedeemCoupon = async (couponId) => {
    const { error } = await supabase
      .from('coupons')
      .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
      .eq('id', couponId);

    if (!error) {
      notify('Cupón CANJEADO');
      loadSiteResources(selectedSiteId);
    }
  };

  const handleCreateDeviceFromManager = async (form) => {
    const secret = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const { error } = await supabase.from('devices').insert({
      org_id: form.org_id || selectedOrgId || null,
      site_id: form.site_id || selectedSiteId,
      name: form.name,
      model: form.model || 'RouterBOARD 2011iL',
      serial_number: form.serial_number || `MK-${Date.now()}`,
      ip_address: form.ip_address || '192.168.10.1',
      status: 'online',
      hotspot_user: form.hotspot_user || 'invitado_wifi',
      hotspot_pass: form.hotspot_pass || 'Tec2026*',
      api_secret: secret
    });

    if (error) notify('Error creando router: ' + error.message);
    else {
      notify('Router creado y asignado');
      loadSiteResources(selectedSiteId);
    }
  };

  const handleUpdateDeviceFromManager = async (deviceId, patch, saveToDb) => {
    setDevices((prev) => prev.map((d) => (d.id === deviceId ? { ...d, ...patch } : d)));
    if (!saveToDb) return;

    const { error } = await supabase.from('devices').update(patch).eq('id', deviceId);
    if (error) notify('Error actualizando router: ' + error.message);
    else {
      notify('Router actualizado');
      loadSiteResources(selectedSiteId);
    }
  };

  const handleDeleteDeviceFromManager = async (deviceId) => {
    const { error } = await supabase.from('devices').delete().eq('id', deviceId);
    if (error) notify('Error borrando router: ' + error.message);
    else {
      notify('Router eliminado');
      loadSiteResources(selectedSiteId);
    }
  };

  const handleQueueDeviceConfig = async (device, commandScript) => {
    const { error } = await supabase.from('device_commands').insert({
      device_id: device.id,
      site_id: device.site_id || selectedSiteId,
      command_script: commandScript,
      status: 'pending'
    });

    if (error) notify('Error encolando config: ' + error.message);
    else notify(`Configuración encolada para ${device.name}`);
  };

  const handleCreateOrgAndSite = async (e) => {
    e.preventDefault();
    if (!newOrgForm.orgName || !newOrgForm.siteName) return;

    const cleanSlug =
      (newOrgForm.siteSlug || newOrgForm.orgName)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || `sede-${Date.now()}`;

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
      banner_subtitle: 'Conéctate gratis y obtén un cupón.',
      cta_text: 'Escribir por WhatsApp'
    });

    if (siteErr) notify('Error en sede: ' + siteErr.message);
    else {
      notify(`Empresa "${newOrgForm.orgName}" y portal /p/${cleanSlug} creados`);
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

  const handleUpdateOrg = async (o, syncSites = true) => {
    const cleanNit = (o.nit || '').trim() || 'SIN-NIT';
    const { error } = await supabase
      .from('organizations')
      .update({
        name: o.name,
        nit: cleanNit,
        primary_color: o.primary_color,
        accent_color: o.accent_color,
        secondary_color: o.secondary_color
      })
      .eq('id', o.id);

    if (error) {
      notify('Error: ' + error.message);
      return;
    }

    if (syncSites) {
      await supabase
        .from('sites')
        .update({
          primary_color: o.primary_color,
          accent_color: o.accent_color,
          secondary_color: o.secondary_color
        })
        .eq('org_id', o.id);
    }

    notify(`Empresa "${o.name}" actualizada y colores sincronizados`);
    loadMasterData();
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

    if (error) notify('Error: ' + error.message);
    else {
      notify('Usuario registrado');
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

  const handleToggleUserPermission = async (u, k) => {
    const { error } = await supabase
      .from('app_users')
      .update({ permissions: { ...u.permissions, [k]: !u.permissions?.[k] } })
      .eq('id', u.id);
    if (!error) {
      notify('Permisos actualizados');
      loadMasterData();
    }
  };

  const handleChangeUserRole = async (u, r) => {
    const { error } = await supabase
      .from('app_users')
      .update({ role: r, permissions: ROLE_PRESETS[r]?.perms || u.permissions })
      .eq('id', u.id);
    if (!error) {
      notify('Rol actualizado');
      loadMasterData();
    }
  };

  const exportLeadsCSV = () => {
    if (!leads.length) {
      notify('No hay leads');
      return;
    }
    const rows = leads.map((l) => [
      `"${(l.full_name || '').replace(/"/g, '""')}"`,
      `"${l.phone || ''}"`,
      `"${l.email || ''}"`,
      `"${l.mac_address || ''}"`,
      l.accepted_terms ? 'SI' : 'NO',
      `"${new Date(l.created_at).toLocaleString('es-CO')}"`
    ]);
    const link = document.createElement('a');
    link.href = encodeURI('data:text/csv;charset=utf-8,' + ['Nombre,WhatsApp,Correo,MAC,Ley1581,Fecha', ...rows.map((r) => r.join(','))].join('\n'));
    link.download = `leads_${siteForm.slug || 'wifi'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyText = (t, l) => {
    navigator.clipboard.writeText(t);
    notify(`${l} copiado`);
  };

  const filteredCoupons = useMemo(() => {
    const q = couponSearch.toLowerCase().trim();
    return q
      ? coupons.filter(
          (c) =>
            (c.code || '').toLowerCase().includes(q) ||
            (c.wifi_leads?.full_name || '').toLowerCase().includes(q) ||
            (c.wifi_leads?.phone || '').toLowerCase().includes(q)
        )
      : coupons;
  }, [coupons, couponSearch]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.toLowerCase().trim();
    return q
      ? leads.filter(
          (l) =>
            (l.full_name || '').toLowerCase().includes(q) ||
            (l.phone || '').toLowerCase().includes(q) ||
            (l.email || '').toLowerCase().includes(q)
        )
      : leads;
  }, [leads, leadSearch]);

  const siteDevices = useMemo(
    () => devices.filter((d) => !selectedSiteId || d.site_id === selectedSiteId),
    [devices, selectedSiteId]
  );

  const redeemedCount = coupons.filter((c) => c.status === 'redeemed').length;
  const conversionRate = coupons.length ? Math.round((redeemedCount / coupons.length) * 100) : 0;
  const activeDevice = siteDevices[0] || devices[0];
  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/p/${siteForm.slug || 'la-victoria'}`
      : `https://tecservices-wifi-cloud.vercel.app/p/${siteForm.slug || 'la-victoria'}`;

  const weeklyChart = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const iso = d.toISOString().slice(0, 10);
      return {
        label: d.toLocaleDateString('es-CO', { weekday: 'short' }),
        count: leads.filter((l) => (l.created_at || '').slice(0, 10) === iso).length
      };
    });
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
      body { font-family: system-ui, -apple-system, sans-serif; background: #f1f5f9; color: #1e293b; }
      button, input, select, textarea { font-family: inherit; }
      button { cursor: pointer; }
      .saas-wrap { min-height: 100vh; display: flex; flex-direction: column; }
      .topbar { background: var(--brand-primary); color: #fff; position: sticky; top: 0; z-index: 40; }
      .topbar-inner { max-width: 1400px; margin: 0 auto; padding: .7rem 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: .75rem; }
      .brand-box { display: flex; align-items: center; gap: .75rem; }
      .brand-avatar { width: 40px; height: 40px; border-radius: 11px; background: var(--brand-accent); display: flex; align-items: center; justify-content: center; font-weight: 900; color: #fff; }
      .pill-online { font-size: .64rem; font-weight: 800; text-transform: uppercase; padding: .14rem .5rem; border-radius: 999px; background: rgba(16,185,129,.2); color: #6ee7b7; }
      .top-controls { display: flex; flex-wrap: wrap; gap: .55rem; align-items: center; }
      .select-pill { background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2); border-radius: 10px; padding: .35rem .65rem; display: flex; align-items: center; gap: .4rem; }
      .select-pill select { background: transparent; border: none; color: #fff; font-weight: 700; outline: none; }
      .select-pill option { color: #0f172a; background: #fff; }
      .container { max-width: 1400px; width: 100%; margin: 0 auto; padding: 1.2rem 1rem 2.5rem; display: flex; flex-direction: column; gap: 1.15rem; }
      .nav-bar { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: .55rem; display: flex; flex-wrap: wrap; gap: .4rem; }
      .nav-tab { border: 1px solid transparent; background: none; color: #475569; font-size: .77rem; font-weight: 700; padding: .5rem .85rem; border-radius: 10px; }
      .nav-tab.active { background: var(--brand-soft); color: var(--brand-accent); border-color: var(--brand-accent); font-weight: 800; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; }
      .panel { padding: 1.25rem; display: flex; flex-direction: column; gap: .9rem; }
      .panel-title { font-size: .96rem; font-weight: 800; color: #0f172a; }
      .panel-sub { font-size: .75rem; color: #64748b; }
      .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: .9rem; }
      .kpi-card { padding: 1.1rem; border-top: 3px solid var(--brand-accent); }
      .kpi-label { font-size: .73rem; font-weight: 700; color: #64748b; }
      .kpi-val { font-size: 1.7rem; font-weight: 900; color: #0f172a; }
      .kpi-note { font-size: .71rem; color: #64748b; }
      .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2rem; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: .75rem; }
      @media (max-width: 920px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
      .form-label { display: block; font-size: .72rem; font-weight: 700; color: #334155; margin-bottom: .22rem; }
      .form-input, .form-textarea, .form-select { width: 100%; border: 1px solid #cbd5e1; border-radius: 10px; padding: .5rem .7rem; font-size: .79rem; background: #fff; color: #0f172a; }
      .switch-row { display: flex; align-items: center; justify-content: space-between; padding: .58rem .8rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-size: .76rem; font-weight: 700; }
      .btn-accent { border: none; border-radius: 10px; padding: .6rem 1rem; background: var(--brand-accent); color: #fff; font-weight: 800; font-size: .79rem; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
      .btn-dark { border: 1px solid #334155; border-radius: 10px; padding: .48rem .85rem; background: #1e293b; color: #fff; font-weight: 700; font-size: .76rem; text-decoration: none; }
      .btn-emerald { border: none; border-radius: 9px; padding: .42rem .75rem; background: #059669; color: #fff; font-weight: 800; font-size: .73rem; }
      .badge { display: inline-flex; padding: .16rem .55rem; border-radius: 999px; font-size: .68rem; font-weight: 800; }
      .badge-emerald { background: #ecfdf5; color: #047857; }
      .badge-amber { background: #fef3c7; color: #92400e; }
      .badge-blue { background: #eff6ff; color: #1d4ed8; }
      .table-wrap { width: 100%; overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; font-size: .78rem; }
      th, td { padding: .65rem .75rem; border-bottom: 1px solid #e2e8f0; text-align: left; }
      .phone-mockup { max-width: 370px; width: 100%; margin: 0 auto; background: #0f172a; border-radius: 34px; padding: 10px; }
      .phone-screen { background: #f8fafc; border-radius: 25px; padding: .9rem; display: flex; flex-direction: column; gap: .75rem; min-height: 540px; }
      .console-box { background: #0f172a; color: #e2e8f0; border-radius: 16px; padding: 1.2rem; display: flex; flex-direction: column; gap: .95rem; font-family: monospace; font-size: .75rem; }
      .console-pre { background: #020617; border: 1px solid #1e293b; border-radius: 10px; padding: .75rem; color: #cbd5e1; white-space: pre-wrap; font-size: .71rem; }
      .toast-msg { position: fixed; bottom: 1rem; right: 1rem; z-index: 60; background: #0f172a; color: #fff; padding: .7rem 1rem; border-radius: 12px; font-size: .78rem; font-weight: 700; }
    `}</style>
  );

  if (authLoading) {
    return (
      <>
        {dynamicStyles}
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff' }}>
          Cargando...
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        {dynamicStyles}
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', padding: '1rem' }}>
          <form onSubmit={handleLogin} className="card panel" style={{ maxWidth: 390, width: '100%' }}>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Tecservices Wi-Fi Cloud</h1>
            {authError && <div style={{ background: '#fff1f2', color: '#be123c', padding: '.6rem', borderRadius: 8, fontSize: '.75rem' }}>{authError}</div>}
            <div><label className="form-label">Correo</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" /></div>
            <div><label className="form-label">Contraseña</label><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="form-input" /></div>
            <button type="submit" className="btn-accent">Iniciar Sesión</button>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800 }}>Tecservices Wi-Fi Cloud</span>
                  <span className="pill-online">En Línea</span>
                  <span style={{ fontSize: '.68rem' }}>{ROLE_PRESETS[currentUserProfile?.role]?.label || 'Super Admin'}</span>
                </div>
                <div style={{ fontSize: '.72rem', opacity: 0.75 }}>{currentUserProfile?.full_name} ({session.user.email})</div>
              </div>
            </div>
            <div className="top-controls">
              {orgs.length > 0 && (
                <div className="select-pill">
                  <span>Empresa:</span>
                  <select value={selectedOrgId} onChange={(e) => setSelectedOrgId(e.target.value)} disabled={currentUserProfile?.role !== 'super_admin'}>
                    {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
              )}
              <div className="select-pill">
                <span>Sede:</span>
                <select value={selectedSiteId} onChange={(e) => setSelectedSiteId(e.target.value)}>
                  {visibleSites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <a href={`/p/${siteForm.slug || 'la-victoria'}`} target="_blank" rel="noreferrer" className="btn-accent">Abrir Portal</a>
              <button onClick={handleLogout} className="btn-dark">Salir</button>
            </div>
          </div>
        </header>

        <div className="container">
          <nav className="nav-bar">
            {availableTabs.map((t) => (
              <button key={t.key} onClick={() => setActiveTab(t.key)} className={`nav-tab ${activeTab === t.key ? 'active' : ''}`}>
                {t.label}
                {t.key === 'coupons' ? ` (${coupons.length})` : ''}
                {t.key === 'leads' ? ` (${leads.length})` : ''}
                {t.key === 'mikrotik' ? ` (${devices.length})` : ''}
              </button>
            ))}
          </nav>

          {activeTab === 'dashboard' && (
            <>
              <div className="kpi-grid">
                <div className="card kpi-card"><div className="kpi-label">Leads</div><div className="kpi-val">{leads.length}</div><div className="kpi-note">Autorizados Ley 1581</div></div>
                <div className="card kpi-card"><div className="kpi-label">Cupones</div><div className="kpi-val">{coupons.length}</div><div className="kpi-note">{redeemedCount} canjeados</div></div>
                <div className="card kpi-card"><div className="kpi-label">Conversión</div><div className="kpi-val">{conversionRate}%</div><div className="kpi-note">Visitas redimidas</div></div>
                <div className="card kpi-card"><div className="kpi-label">Router</div><div className="kpi-val" style={{ fontSize: '1.25rem' }}>{activeDevice?.status?.toUpperCase() || 'SIN EQUIPO'}</div><div className="kpi-note">{activeDevice?.name || 'Sin router'}</div></div>
              </div>
              <div className="card panel">
                <div className="panel-title">Registros últimos 7 días</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '.65rem', height: 150 }}>
                  {weeklyChart.map((d, i) => (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 4 }}>
                      <span style={{ fontSize: '.7rem', fontWeight: 800 }}>{d.count}</span>
                      <div style={{ width: '100%', height: `${d.pct}%`, background: 'var(--brand-accent)', borderRadius: '8px 8px 2px 2px' }} />
                      <span style={{ fontSize: '.68rem', color: '#64748b' }}>{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'simulator' && (
            <div className="grid-2">
              <div className="card panel">
                <div className="panel-title">Enlace del Portal</div>
                <div style={{ display: 'flex', gap: '.5rem' }}>
                  <input readOnly value={portalUrl} className="form-input" />
                  <button onClick={() => copyText(portalUrl, 'Enlace')} className="btn-dark">Copiar</button>
                </div>
                <a href={`/p/${siteForm.slug || 'la-victoria'}`} target="_blank" rel="noreferrer" className="btn-accent">Probar Portal</a>
              </div>
              <div className="phone-mockup">
                <div className="phone-screen">
                  <div style={{ fontWeight: 800 }}>{siteForm.name}</div>
                  {siteForm.show_banner && (
                    <div style={{ background: `linear-gradient(135deg,${siteForm.primary_color},${siteForm.accent_color})`, color: '#fff', borderRadius: 14, padding: '.9rem' }}>
                      <div style={{ fontWeight: 800 }}>{siteForm.banner_title}</div>
                      <div style={{ fontSize: '.74rem' }}>{siteForm.banner_subtitle}</div>
                    </div>
                  )}
                  <div style={{ background: '#fff', borderRadius: 12, padding: '.8rem', display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                    <input readOnly placeholder="Nombre" className="form-input" />
                    <input readOnly placeholder="WhatsApp" className="form-input" />
                    <button type="button" className="btn-accent">Conectar • {siteForm.coupon_value}</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'design' && (
            <form onSubmit={handleSaveSite} className="grid-2">
              <div className="card panel">
                <div className="panel-title">Paleta e Identidad</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem' }}>
                  {PALETTE_PRESETS.map((p) => (
                    <button key={p.name} type="button" onClick={() => applyPreset(p)} className="nav-tab active">{p.name}</button>
                  ))}
                </div>
                <div className="grid-3">
                  <input type="color" value={siteForm.primary_color} onChange={(e) => setSiteForm({ ...siteForm, primary_color: e.target.value })} className="form-input" style={{ height: 38 }} />
                  <input type="color" value={siteForm.accent_color} onChange={(e) => setSiteForm({ ...siteForm, accent_color: e.target.value })} className="form-input" style={{ height: 38 }} />
                  <input type="color" value={siteForm.secondary_color} onChange={(e) => setSiteForm({ ...siteForm, secondary_color: e.target.value })} className="form-input" style={{ height: 38 }} />
                </div>
                <div className="grid-2">
                  <input value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="form-input" />
                  <input readOnly value={siteForm.slug} className="form-input" />
                </div>
                <label className="switch-row"><span>Mostrar contacto</span><input type="checkbox" checked={siteForm.show_contact} onChange={(e) => setSiteForm({ ...siteForm, show_contact: e.target.checked })} /></label>
                <div className="grid-3">
                  <input placeholder="Dirección" value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="form-input" />
                  <input placeholder="Teléfono" value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} className="form-input" />
                  <input placeholder="Horario" value={siteForm.schedule} onChange={(e) => setSiteForm({ ...siteForm, schedule: e.target.value })} className="form-input" />
                </div>
                <label className="switch-row"><span>Mostrar redes</span><input type="checkbox" checked={siteForm.show_socials} onChange={(e) => setSiteForm({ ...siteForm, show_socials: e.target.checked })} /></label>
                <div className="grid-2">
                  <input placeholder="Instagram" value={siteForm.instagram_url} onChange={(e) => setSiteForm({ ...siteForm, instagram_url: e.target.value })} className="form-input" />
                  <input placeholder="Facebook" value={siteForm.facebook_url} onChange={(e) => setSiteForm({ ...siteForm, facebook_url: e.target.value })} className="form-input" />
                  <input placeholder="TikTok" value={siteForm.tiktok_url} onChange={(e) => setSiteForm({ ...siteForm, tiktok_url: e.target.value })} className="form-input" />
                  <input placeholder="WhatsApp" value={siteForm.whatsapp_url} onChange={(e) => setSiteForm({ ...siteForm, whatsapp_url: e.target.value })} className="form-input" />
                </div>
              </div>

              <div className="card panel">
                <div className="panel-title">Banner, Cupones y Cuotas MikroTik</div>
                <label className="switch-row"><span>Banner</span><input type="checkbox" checked={siteForm.show_banner} onChange={(e) => setSiteForm({ ...siteForm, show_banner: e.target.checked })} /></label>
                <input placeholder="Título banner" value={siteForm.banner_title} onChange={(e) => setSiteForm({ ...siteForm, banner_title: e.target.value })} className="form-input" />
                <input placeholder="Subtítulo banner" value={siteForm.banner_subtitle} onChange={(e) => setSiteForm({ ...siteForm, banner_subtitle: e.target.value })} className="form-input" />
                <label className="switch-row"><span>Botón CTA</span><input type="checkbox" checked={siteForm.show_cta} onChange={(e) => setSiteForm({ ...siteForm, show_cta: e.target.checked })} /></label>
                <div className="grid-2">
                  <input placeholder="Texto CTA" value={siteForm.cta_text} onChange={(e) => setSiteForm({ ...siteForm, cta_text: e.target.value })} className="form-input" />
                  <input placeholder="URL CTA" value={siteForm.cta_url} onChange={(e) => setSiteForm({ ...siteForm, cta_url: e.target.value })} className="form-input" />
                </div>
                <div className="grid-3">
                  <input placeholder="Cupón" value={siteForm.coupon_title} onChange={(e) => setSiteForm({ ...siteForm, coupon_title: e.target.value })} className="form-input" />
                  <input placeholder="Beneficio" value={siteForm.coupon_value} onChange={(e) => setSiteForm({ ...siteForm, coupon_value: e.target.value })} className="form-input" />
                  <input type="number" value={siteForm.coupon_days} onChange={(e) => setSiteForm({ ...siteForm, coupon_days: e.target.value })} className="form-input" />
                </div>
                <div className="grid-2">
                  <input type="number" value={siteForm.stamps_target} onChange={(e) => setSiteForm({ ...siteForm, stamps_target: e.target.value })} className="form-input" />
                  <input value={siteForm.stamps_reward} onChange={(e) => setSiteForm({ ...siteForm, stamps_reward: e.target.value })} className="form-input" />
                </div>
                <textarea rows={2} value={siteForm.legal_clauses} onChange={(e) => setSiteForm({ ...siteForm, legal_clauses: e.target.value })} className="form-textarea" />
                <div className="grid-3">
                  <div><label className="form-label">Subida</label><input value={siteForm.bandwidth_up} onChange={(e) => setSiteForm({ ...siteForm, bandwidth_up: e.target.value })} className="form-input" /></div>
                  <div><label className="form-label">Bajada</label><input value={siteForm.bandwidth_down} onChange={(e) => setSiteForm({ ...siteForm, bandwidth_down: e.target.value })} className="form-input" /></div>
                  <div><label className="form-label">Usuarios</label><input type="number" value={siteForm.shared_users} onChange={(e) => setSiteForm({ ...siteForm, shared_users: e.target.value })} className="form-input" /></div>
                </div>
                <div className="grid-3">
                  <select value={siteForm.session_timeout} onChange={(e) => setSiteForm({ ...siteForm, session_timeout: e.target.value })} className="form-select"><option value="30m">30m</option><option value="1h">1h</option><option value="2h">2h</option><option value="4h">4h</option><option value="none">Ilimitado</option></select>
                  <select value={siteForm.keepalive_timeout} onChange={(e) => setSiteForm({ ...siteForm, keepalive_timeout: e.target.value })} className="form-select"><option value="5m">5m</option><option value="30m">30m</option><option value="1h">1h</option></select>
                  <select value={siteForm.cookie_lifetime} onChange={(e) => setSiteForm({ ...siteForm, cookie_lifetime: e.target.value })} className="form-select"><option value="1d">1d</option><option value="3d">3d</option><option value="7d">7d</option><option value="30d">30d</option></select>
                </div>
                <button type="submit" disabled={saving} className="btn-accent">{saving ? 'Guardando...' : 'Guardar Diseño y Configuración'}</button>
              </div>
            </form>
          )}

          {activeTab === 'coupons' && (
            <div className="card panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.75rem', flexWrap: 'wrap' }}>
                <div className="panel-title">Cupones</div>
                <input placeholder="Buscar..." value={couponSearch} onChange={(e) => setCouponSearch(e.target.value)} className="form-input" style={{ maxWidth: 260 }} />
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Código</th><th>Cliente</th><th>Beneficio</th><th>Estado</th><th>Acción</th></tr></thead>
                  <tbody>
                    {filteredCoupons.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 800 }}>{c.code}</td>
                        <td>{c.wifi_leads?.full_name || 'Cliente'}</td>
                        <td>{c.title || c.discount_label || 'Bono'}</td>
                        <td><span className={`badge ${c.status === 'redeemed' ? 'badge-emerald' : 'badge-amber'}`}>{c.status}</span></td>
                        <td>{c.status !== 'redeemed' ? <button onClick={() => handleRedeemCoupon(c.id)} className="btn-emerald">Canjear</button> : 'Redimido'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'leads' && (
            <div className="card panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.75rem', flexWrap: 'wrap' }}>
                <div className="panel-title">Leads</div>
                <div style={{ display: 'flex', gap: '.5rem' }}>
                  <input placeholder="Buscar..." value={leadSearch} onChange={(e) => setLeadSearch(e.target.value)} className="form-input" style={{ width: 220 }} />
                  <button onClick={exportLeadsCSV} className="btn-dark">CSV</button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Nombre</th><th>WhatsApp</th><th>Correo</th><th>MAC</th><th>Fecha</th></tr></thead>
                  <tbody>
                    {filteredLeads.map((l) => (
                      <tr key={l.id}><td>{l.full_name}</td><td>{l.phone}</td><td>{l.email || '-'}</td><td>{l.mac_address || '-'}</td><td>{new Date(l.created_at).toLocaleString('es-CO')}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'mikrotik' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <DevicesManager
                devices={devices}
                orgs={orgs}
                sites={sites}
                selectedSiteId={selectedSiteId}
                siteForm={siteForm}
                onCreateDevice={handleCreateDeviceFromManager}
                onUpdateDevice={handleUpdateDeviceFromManager}
                onDeleteDevice={handleDeleteDeviceFromManager}
                onQueueConfig={handleQueueDeviceConfig}
                onCopy={copyText}
              />

              <div className="console-box">
                <div style={{ color: '#34d399', fontWeight: 700 }}>Telemetría Scheduler (5 min)</div>
                <pre className="console-pre">{`:local apiSecret "${activeDevice?.api_secret || '6bbfcf78117a0218421178c44e66aaf6'}"\n:local url "https://tecservices-wifi-cloud.vercel.app/api/mikrotik/stats"\n:local activeUsers [/ip hotspot active print count-only]\n:local cpuLoad [/system resource get cpu-load]\n:local uptime [/system resource get uptime]\n:local freeMem ([/system resource get free-memory] / 1048576)\n:local rosVer [/system resource get version]\n:local payload ("{\\"active_users\\":" . $activeUsers . ",\\"cpu_load\\":" . $cpuLoad . ",\\"uptime\\":\\"" . $uptime . "\\",\\"free_memory_mb\\":" . $freeMem . ",\\"ros_version\\":\\"" . $rosVer . "\\"}")\n/tool fetch url=$url http-method=post http-header-field="Content-Type:application/json,x-api-secret:$apiSecret" http-data=$payload keep-result=no`}</pre>
              </div>
            </div>
          )}

          {activeTab === 'admin_users' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div className="grid-2">
                <form onSubmit={handleCreateOrgAndSite} className="card panel">
                  <div className="panel-title">Crear Empresa / Cliente y Sede</div>
                  <div className="grid-3">
                    <div><label className="form-label">Empresa</label><input required value={newOrgForm.orgName} onChange={(e) => setNewOrgForm({ ...newOrgForm, orgName: e.target.value })} className="form-input" /></div>
                    <div><label className="form-label">NIT</label><input placeholder="901234567-8" value={newOrgForm.nit} onChange={(e) => setNewOrgForm({ ...newOrgForm, nit: e.target.value })} className="form-input" /></div>
                    <div><label className="form-label">Sede</label><input required value={newOrgForm.siteName} onChange={(e) => setNewOrgForm({ ...newOrgForm, siteName: e.target.value })} className="form-input" /></div>
                  </div>
                  <div className="grid-3">
                    <input placeholder="Slug (ej: yeidis-castro)" value={newOrgForm.siteSlug} onChange={(e) => setNewOrgForm({ ...newOrgForm, siteSlug: e.target.value })} className="form-input" />
                    <input placeholder="Dirección" value={newOrgForm.address} onChange={(e) => setNewOrgForm({ ...newOrgForm, address: e.target.value })} className="form-input" />
                    <input placeholder="Teléfono" value={newOrgForm.phone} onChange={(e) => setNewOrgForm({ ...newOrgForm, phone: e.target.value })} className="form-input" />
                  </div>
                  <div className="grid-3">
                    <input type="color" value={newOrgForm.primary_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, primary_color: e.target.value })} className="form-input" style={{ height: 36 }} />
                    <input type="color" value={newOrgForm.accent_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, accent_color: e.target.value })} className="form-input" style={{ height: 36 }} />
                    <input type="color" value={newOrgForm.secondary_color} onChange={(e) => setNewOrgForm({ ...newOrgForm, secondary_color: e.target.value })} className="form-input" style={{ height: 36 }} />
                  </div>
                  <button type="submit" className="btn-accent">Crear Empresa y Portal</button>
                </form>

                <form onSubmit={handleCreateAppUser} className="card panel">
                  <div className="panel-title">Crear Usuario</div>
                  <div className="grid-2">
                    <input required placeholder="Nombre" value={newUserForm.full_name} onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })} className="form-input" />
                    <input required type="email" placeholder="Correo" value={newUserForm.email} onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })} className="form-input" />
                  </div>
                  <div className="grid-2">
                    <select value={newUserForm.org_id} onChange={(e) => setNewUserForm({ ...newUserForm, org_id: e.target.value })} className="form-select">{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
                    <select value={newUserForm.role} onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value, permissions: ROLE_PRESETS[e.target.value]?.perms || newUserForm.permissions })} className="form-select">{Object.entries(ROLE_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  </div>
                  <button type="submit" className="btn-accent">Guardar Usuario</button>
                </form>
              </div>

              <div className="card panel">
                <div className="panel-title">Empresas Registradas (Editar NIT, Nombre y Colores)</div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Empresa</th><th>NIT</th><th>Primario</th><th>Acento</th><th>Suave</th><th>Acción</th></tr></thead>
                    <tbody>
                      {orgs.map((o) => (
                        <tr key={o.id}>
                          <td><input value={o.name || ''} onChange={(e) => setOrgs((p) => p.map((i) => (i.id === o.id ? { ...i, name: e.target.value } : i)))} className="form-input" /></td>
                          <td><input value={o.nit || ''} onChange={(e) => setOrgs((p) => p.map((i) => (i.id === o.id ? { ...i, nit: e.target.value } : i)))} className="form-input" placeholder="SIN-NIT" /></td>
                          <td><input type="color" value={o.primary_color || '#0f172a'} onChange={(e) => setOrgs((p) => p.map((i) => (i.id === o.id ? { ...i, primary_color: e.target.value } : i)))} /></td>
                          <td><input type="color" value={o.accent_color || '#2563eb'} onChange={(e) => setOrgs((p) => p.map((i) => (i.id === o.id ? { ...i, accent_color: e.target.value } : i)))} /></td>
                          <td><input type="color" value={o.secondary_color || '#eff6ff'} onChange={(e) => setOrgs((p) => p.map((i) => (i.id === o.id ? { ...i, secondary_color: e.target.value } : i)))} /></td>
                          <td><button type="button" onClick={() => handleUpdateOrg(o, true)} className="btn-emerald">Guardar</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card panel">
                <div className="panel-title">Usuarios y Permisos</div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Usuario</th><th>Empresa</th><th>Rol</th>{ALL_MODULES.map((m) => <th key={m.key}>{m.label.replace(/^\d+\.\s/, '')}</th>)}</tr></thead>
                    <tbody>
                      {appUsers.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.full_name}</strong><div style={{ fontSize: '.7rem', color: '#64748b' }}>{u.email}</div></td>
                          <td><span className="badge badge-blue">{orgs.find((o) => o.id === u.org_id)?.name || 'Global'}</span></td>
                          <td><select value={u.role} onChange={(e) => handleChangeUserRole(u, e.target.value)} className="form-select">{Object.entries(ROLE_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></td>
                          {ALL_MODULES.map((m) => <td key={m.key}><input type="checkbox" checked={Boolean(u.permissions?.[m.key])} onChange={() => handleToggleUserPermission(u, m.key)} /></td>)}
                        </tr>
                      ))}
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
