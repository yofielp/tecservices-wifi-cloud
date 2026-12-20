import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function GET(req) {
  const apiSecret = req.headers.get('x-api-secret');
  if (!apiSecret) return NextResponse.json({ error: 'Missing secret' }, { status: 401 });

  const { data: device } = await supabase
    .from('devices')
    .select('id')
    .eq('api_secret', apiSecret)
    .single();

  if (!device) return NextResponse.json({ error: 'Invalid secret' }, { status: 403 });

  const { data: cmd } = await supabase
    .from('device_commands')
    .select('id, command_script')
    .eq('device_id', device.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  return NextResponse.json({ command: cmd || null });
}

export async function POST(req) {
  const apiSecret = req.headers.get('x-api-secret');
  if (!apiSecret) return NextResponse.json({ error: 'Missing secret' }, { status: 401 });

  const { command_id, status = 'applied', error: errMsg = null } = await req.json();
  const { data: device } = await supabase
    .from('devices')
    .select('id')
    .eq('api_secret', apiSecret)
    .single();

  if (!device) return NextResponse.json({ error: 'Invalid secret' }, { status: 403 });

  await supabase
    .from('device_commands')
    .update({
      status,
      last_error: errMsg,
      applied_at: status === 'applied' ? new Date().toISOString() : null
    })
    .eq('id', command_id)
    .eq('device_id', device.id);

  return NextResponse.json({ ok: true });
}