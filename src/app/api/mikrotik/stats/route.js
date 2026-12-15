import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(request) {
  try {
    const apiSecret = request.headers.get('x-api-secret');
    if (!apiSecret) {
      return NextResponse.json({ error: 'Falta x-api-secret' }, { status: 401 });
    }

    const db = getSupabaseAdmin();

    const { data: device, error } = await db
      .from('devices')
      .select('id, site_id')
      .eq('api_secret', apiSecret)
      .single();

    if (error || !device) {
      return NextResponse.json({ error: 'Dispositivo no autorizado' }, { status: 403 });
    }

    const body = await request.json();
    const { mac, ip, bytes_in, bytes_out, uptime_seconds, active_clients, router_uptime } = body;

    await db
      .from('devices')
      .update({
        status: 'online',
        last_heartbeat: new Date().toISOString(),
        active_clients: active_clients ?? 0,
        uptime: router_uptime || 'Activo',
      })
      .eq('id', device.id);

    if (mac && (bytes_in || bytes_out)) {
      await db.from('wifi_sessions').insert({
        site_id: device.site_id,
        device_id: device.id,
        mac_address: mac,
        ip_address: ip || null,
        bytes_in: Number(bytes_in) || 0,
        bytes_out: Number(bytes_out) || 0,
        session_seconds: Number(uptime_seconds) || 0,
        disconnected_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Error en /api/mikrotik/stats:', err);
    return NextResponse.json({ error: 'Error procesando telemetría' }, { status: 500 });
  }
}
