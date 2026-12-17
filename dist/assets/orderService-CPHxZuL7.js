import{i as a,s as o}from"./index-FGWMj40D.js";function s(){if(!a||!o)throw new Error("Checkout is not connected yet. Please connect your Supabase project in .env.local.");return o}async function i(e){const r=s(),{data:t,error:n}=await r.functions.invoke("create-checkout-order",{body:e});if(n)throw new Error(n.message||"Could not start your order. Please try again.");if(t!=null&&t.error)throw new Error(t.error);return t}async function l(e){const r=s(),{data:t,error:n}=await r.functions.invoke("verify-razorpay-payment",{body:e});if(n||!(t!=null&&t.verified))throw new Error((t==null?void 0:t.error)||"Payment could not be verified. If money was deducted, it will be refunded.");return t}function d(e){return{id:e.id,orderNumber:e.order_number,deliveryAddress:e.delivery_address_snapshot,subtotal:Number(e.subtotal),deliveryCharge:Number(e.delivery_charge),discount:Number(e.discount),totalAmount:Number(e.total_amount),paymentMethod:e.payment_method,paymentStatus:e.payment_status,orderStatus:e.order_status,createdAt:e.created_at,items:(e.order_items??[]).map(r=>({id:r.id,productId:r.product_id,productNameSnapshot:r.product_name_snapshot,productImageSnapshot:r.product_image_snapshot,selectedSize:r.selected_size,selectedColour:r.selected_colour,quantity:r.quantity,unitPrice:Number(r.unit_price),lineTotal:Number(r.line_total)}))}}const u=`
  id,
  order_number,
  delivery_address_snapshot,
  subtotal,
  delivery_charge,
  discount,
  total_amount,
  payment_method,
  payment_status,
  order_status,
  created_at,
  order_items (
    id,
    product_id,
    product_name_snapshot,
    product_image_snapshot,
    selected_size,
    selected_colour,
    quantity,
    unit_price,
    line_total
  )
`;async function _(){if(!a||!o)return[];const{data:e,error:r}=await o.from("orders").select(u).order("created_at",{ascending:!1});if(r)throw new Error("Could not load your orders right now. Please try again.");return e.map(d)}async function m(e){if(!a||!o)return null;const{data:r,error:t}=await o.from("orders").select(u).eq("order_number",e).maybeSingle();if(t)throw new Error("Could not load this order. Please try again.");return r?d(r):null}async function p(e){const r=s(),{error:t}=await r.rpc("cancel_customer_order",{p_order_id:e});if(t)throw new Error(t.message||"Could not cancel this order.")}export{i as a,m as b,p as c,_ as f,l as v};
