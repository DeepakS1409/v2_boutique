import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Please log in to place an order.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify user JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Please log in to continue.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { address, items, paymentMethod, idempotencyKey } = body;

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 1. Atomic server-side stock reservation & price calculation
    const { data: orderResult, error: rpcError } = await adminClient.rpc(
      'reserve_and_create_order',
      {
        p_customer_id: user.id,
        p_address: address,
        p_items: items,
        p_payment_method: paymentMethod,
        p_idempotency_key: idempotencyKey ?? null,
      }
    );

    if (rpcError) {
      return new Response(JSON.stringify({ error: rpcError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (paymentMethod === 'cod') {
      return new Response(
        JSON.stringify({
          orderId: orderResult.order_id,
          orderNumber: orderResult.order_number,
          totalAmount: orderResult.total_amount,
          paymentMethod: 'cod',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Create Razorpay Order on the backend
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      // Roll back reserved stock since online payment provider is not configured
      await adminClient.rpc('restore_order_stock', { p_order_id: orderResult.order_id });
      await adminClient
        .from('orders')
        .update({ payment_status: 'failed', order_status: 'cancelled' })
        .eq('id', orderResult.order_id);

      return new Response(
        JSON.stringify({
          error:
            'Online payment is not configured yet. Please choose Cash on Delivery or add Razorpay credentials.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const amountInPaise = Math.round(Number(orderResult.total_amount) * 100);
    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: orderResult.order_number,
        notes: {
          order_id: orderResult.order_id,
          customer_id: user.id,
        },
      }),
    });

    const rzpOrder = await rzpRes.json();
    if (!rzpRes.ok || !rzpOrder.id) {
      await adminClient.rpc('restore_order_stock', { p_order_id: orderResult.order_id });
      await adminClient
        .from('orders')
        .update({ payment_status: 'failed', order_status: 'cancelled' })
        .eq('id', orderResult.order_id);

      return new Response(
        JSON.stringify({ error: 'Could not start online payment. Please try again.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    await adminClient
      .from('payments')
      .update({ provider_order_id: rzpOrder.id })
      .eq('order_id', orderResult.order_id);

    return new Response(
      JSON.stringify({
        orderId: orderResult.order_id,
        orderNumber: orderResult.order_number,
        totalAmount: orderResult.total_amount,
        paymentMethod: 'razorpay',
        razorpayOrderId: rzpOrder.id,
        razorpayKeyId,
        amountInPaise,
        currency: 'INR',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'Something went wrong. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
