import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

function createServerSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false },
      global: { fetch: (url, opts = {}) => fetch(url, { ...opts, cache: 'no-store' }) }
    }
  );
}

export default async function RouterRedirectPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const mac = sp.mac || '';
  const ip = sp.ip || '';
  const linkLogin = sp.link_login || '';
  const linkOrig = sp.link_orig || '';
  const identity = sp.identity || '';
  const deviceId = sp.device || '';

  const supabase = createServerSupabase();
  let targetSiteId = null;

  // 1. Buscar por parámetro ?device=UUID si fue enviado
  if (deviceId) {
    const { data: dev } = await supabase
      .from('devices')
      .select('site_id')
      .eq('id', deviceId)
      .maybeSingle();
    if (dev?.site_id) targetSiteId = dev.site_id;
  }

  // 2. Buscar por ?identity=NOMBRE_ROUTER si no se encontró por ID
  if (!targetSiteId && identity) {
    const { data: dev } = await supabase
      .from('devices')
      .select('site_id')
      .ilike('name', identity)
      .limit(1)
      .maybeSingle();
    if (dev?.site_id) targetSiteId = dev.site_id;
  }

  // 3. Respaldo: tomar el primer router registrado o activo en Supabase
  if (!targetSiteId) {
    const { data: dev } = await supabase
      .from('devices')
      .select('site_id')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (dev?.site_id) targetSiteId = dev.site_id;
  }

  let slug = 'la-victoria';

  if (targetSiteId) {
    const { data: site } = await supabase
      .from('sites')
      .select('slug')
      .eq('id', targetSiteId)
      .maybeSingle();
    if (site?.slug) slug = site.slug;
  }

  const qs = new URLSearchParams();
  if (mac) qs.set('mac', mac);
  if (ip) qs.set('ip', ip);
  if (linkLogin) qs.set('link_login', linkLogin);
  if (linkOrig) qs.set('link_orig', linkOrig);

  const queryString = qs.toString();
  redirect(`/p/${slug}${queryString ? `?${queryString}` : ''}`);
}
