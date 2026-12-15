import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      siteSlug,
      fullName,
      phoneWhatsapp,
      email,
      macAddress,
      ipAddress,
      consentWhatsapp,
      consentSms,
      consentEmail,
    } = body;

    if (!siteSlug || !fullName || !phoneWhatsapp) {
      return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
    }

    const db = getSupabaseAdmin();

    const { data: site, error: siteError } = await db
      .from('sites')
      .select('*, devices(hotspot_user, hotspot_pass)')
      .eq('slug', siteSlug)
      .eq('active', true)
      .single();

    if (siteError || !site) {
      return NextResponse.json({ error: 'Sede no encontrada o inactiva.' }, { status: 404 });
    }

    const cleanPhone = phoneWhatsapp.replace(/\D/g, '');
    const clientIp = request.headers.get('x-forwarded-for') || ipAddress || '0.0.0.0';

    const { data: existingLead } = await db
      .from('wifi_leads')
      .select('*')
      .eq('site_id', site.id)
      .eq('phone_whatsapp', cleanPhone)
      .single();

    const visitsCount = existingLead ? existingLead.visits_count + 1 : 1;
    const knownMacs = existingLead
      ? Array.from(new Set([...(existingLead.known_macs || []), macAddress].filter(Boolean)))
      : macAddress ? [macAddress] : [];

    const { data: lead, error: leadError } = await db
      .from('wifi_leads')
      .upsert(
        {
          site_id: site.id,
          full_name: fullName.trim(),
          phone_whatsapp: cleanPhone,
          email: email?.trim() || existingLead?.email || null,
          last_mac_address: macAddress || existingLead?.last_mac_address,
          known_macs: knownMacs,
          visits_count: visitsCount,
          consent_whatsapp: Boolean(consentWhatsapp),
          consent_sms: Boolean(consentSms),
          consent_email: Boolean(consentEmail),
          policy_version: 'v1.0-Ley1581',
          consented_at: new Date().toISOString(),
          consent_ip: clientIp,
          last_visit_at: new Date().toISOString(),
        },
        { onConflict: 'site_id,phone_whatsapp' }
      )
      .select()
      .single();

    if (leadError) throw leadError;

    let issuedCoupon = null;
    const couponCfg = site.incentives_config?.coupon;

    if (couponCfg?.enabled && (couponCfg.claimed_count || 0) < (couponCfg.total_stock || 999999)) {
      const { data: userCoupons } = await db
        .from('coupons')
        .select('id, code, status, created_at')
        .eq('site_id', site.id)
        .eq('lead_id', lead.id)
        .eq('source', 'welcome');

      const totalUserClaims = userCoupons?.length || 0;
      const canClaim =
        (couponCfg.limit_mode === 'once_ever' && totalUserClaims === 0) ||
        (couponCfg.limit_mode === 'max_n' && totalUserClaims < (couponCfg.max_claims_per_user || 1)) ||
        couponCfg.limit_mode === 'unlimited';

      if (canClaim) {
        const randomCode = `${couponCfg.prefix || 'WIFI'}-${Math.floor(1000 + Math.random() * 9000)}`;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + (couponCfg.valid_days || 7));

        const { data: newCoupon } = await db
          .from('coupons')
          .insert({
            site_id: site.id,
            lead_id: lead.id,
            code: randomCode,
            source: 'welcome',
            title: couponCfg.title,
            benefit_value: couponCfg.value,
            min_purchase_cop: couponCfg.min_purchase_cop || 0,
            expires_at: expiresAt.toISOString(),
          })
          .select()
          .single();

        issuedCoupon = newCoupon;
      }
    }

    await db.from('wifi_sessions').insert({
      site_id: site.id,
      lead_id: lead.id,
      mac_address: macAddress || '00:00:00:00:00:00',
      ip_address: clientIp,
    });

    const primaryDevice = site.devices?.[0] || {
      hotspot_user: 'invitado_wifi',
      hotspot_pass: 'Tec2026*',
    };

    return NextResponse.json({
      ok: true,
      visitsCount,
      coupon: issuedCoupon,
      hotspot: {
        username: primaryDevice.hotspot_user,
        password: primaryDevice.hotspot_pass,
        redirectUrl: site.redirect_url,
      },
    });
  } catch (err) {
    console.error('Error en /api/portal/connect:', err);
    return NextResponse.json({ error: 'Error interno al procesar conexión.' }, { status: 500 });
  }
}
