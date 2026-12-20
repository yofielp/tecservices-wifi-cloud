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
    setNewUserForm((prev) => ({ ...prev
