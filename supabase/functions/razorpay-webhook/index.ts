import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function computeHmacSha256(secret: string, payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  if (!webhookSecret) {
    return new Response('Webhook secret not configured', { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const expected = await computeHmacSha256(webhookSecret, rawBody);

  if (expected !== signature) {
    return new Response('Invalid webhook signature', { status: 401 });
  }

  const event = JSON.parse(rawBody);
  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const paymentEntity = event?.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    return new Response('Ignored', { status: 200 });
  }

  const { data: paymentRow } = await adminClient
    .from('payments')
    .select('order_id, status')
    .eq('provider_order_id', paymentEntity.order_id)
    .maybeSingle();

  if (!paymentRow) {
    return new Response('Payment record not found', { status: 200 });
  }

  if (event.event === 'payment.captured' && paymentRow.status !== 'captured') {
    await adminClient
      .from('payments')
      .update({
        provider_payment_id: paymentEntity.id,
        status: 'captured',
        verified_at: new Date().toISOString(),
      })
      .eq('order_id', paymentRow.order_id);

    await adminClient
      .from('orders')
      .update({ payment_status: 'paid', order_status: 'confirmed' })
      .eq('id', paymentRow.order_id);
  } else if (event.event === 'payment.failed' && paymentRow.status !== 'failed' && paymentRow.status !== 'captured') {
    await adminClient
      .from('payments')
      .update({ status: 'failed' })
      .eq('order_id', paymentRow.order_id);

    await adminClient
      .from('orders')
      .update({ payment_status: 'failed', order_status: 'cancelled' })
      .eq('id', paymentRow.order_id);

    await adminClient.rpc('restore_order_stock', { p_order_id: paymentRow.order_id });
  }

  return new Response('OK', { status: 200 });
});
