import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(req) {
  try {
    const apiSecret = req.headers.get('x-api-secret');
    if (!apiSecret) {
      return NextResponse.json({ error: 'Missing x-api-secret' }, { status: 401 });
    }

    const body = await req.json();

    const { data: device, error: findErr } = await supabase
      .from('devices')
      .select('id, site_id')
      .eq('api_secret', apiSecret)
      .single();

    if (findErr || !device) {
      return NextResponse.json({ error: 'Invalid API secret' }, { status: 403 });
    }

    const { error: updErr } = await supabase
      .from('devices')
      .update({
        active_users: Number(body.active_users ?? 0),
        cpu_load: Number(body.cpu_load ?? 0),
        uptime: String(body.uptime ?? '-'),
        free_memory_mb: Number(body.free_memory_mb ?? 0),
        router_os_version: body.ros_version ? String(body.ros_version) : undefined,
        status: 'online',
        last_seen: new Date().toISOString()
      })
      .eq('id', device.id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, updated_at: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
