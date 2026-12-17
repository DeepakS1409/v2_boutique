import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')!;
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!;

    const {
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = await req.json();

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 1. Verify HMAC-SHA256 signature on backend
    const expectedSig = await computeHmacSha256(
      razorpayKeySecret,
      `${razorpayOrderId}|${razorpayPaymentId}`
    );

    if (expectedSig !== razorpaySignature) {
      await adminClient
        .from('payments')
        .update({ status: 'failed' })
        .eq('order_id', orderId);
      await adminClient
        .from('orders')
        .update({ payment_status: 'failed', order_status: 'cancelled' })
        .eq('id', orderId);
      await adminClient.rpc('restore_order_stock', { p_order_id: orderId });

      return new Response(
        JSON.stringify({ verified: false, error: 'Payment verification failed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Verify payment status directly with Razorpay API
    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpayPaymentId}`, {
      headers: { Authorization: `Basic ${basicAuth}` },
    });
    const rzpPayment = await rzpRes.json();

    if (!rzpRes.ok || (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized')) {
      await adminClient
        .from('payments')
        .update({ status: 'failed' })
        .eq('order_id', orderId);
      await adminClient
        .from('orders')
        .update({ payment_status: 'failed', order_status: 'cancelled' })
        .eq('id', orderId);
      await adminClient.rpc('restore_order_stock', { p_order_id: orderId });

      return new Response(
        JSON.stringify({ verified: false, error: 'Payment was not completed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Idempotent order confirmation
    await adminClient
      .from('payments')
      .update({
        provider_payment_id: razorpayPaymentId,
        status: 'captured',
        verified_at: new Date().toISOString(),
      })
      .eq('order_id', orderId);

    const { data: order } = await adminClient
      .from('orders')
      .update({
        payment_status: 'paid',
        order_status: 'confirmed',
      })
      .eq('id', orderId)
      .select('order_number')
      .single();

    return new Response(
      JSON.stringify({ verified: true, orderNumber: order?.order_number }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ verified: false, error: 'Payment verification failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
