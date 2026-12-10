'use strict';
const endpoint = 'https://hkojajajdchbzaqnpvbi.supabase.co/functions/v1/paypal-capture-order';
const heading = document.getElementById('payment-heading');
const message = document.getElementById('payment-message');
const reference = document.getElementById('payment-reference');
const retry = document.getElementById('retry-payment');
const orderId = new URLSearchParams(location.search).get('token');
let busy = false;
function removePurchasedItems() {
  try {
    const test = JSON.parse(localStorage.getItem('cavemen-test-paypal-order') || 'null');
    const isTest = test?.orderId === orderId;
    const orderKey = isTest ? 'cavemen-test-paypal-order' : 'cavemen-paypal-order';
    const cartKey = isTest ? 'cavemen-test-cart' : 'cavemen-cart';
    const saved = JSON.parse(localStorage.getItem(orderKey) || 'null');
    if (!saved || saved.orderId !== orderId) return;
    const cart = JSON.parse(localStorage.getItem(cartKey) || '{}');
    // Only clear an unchanged basket; preserve any later edits.
    const keys = [...new Set([...Object.keys(cart), ...Object.keys(saved.cart)])];
    if (keys.every(k => (cart[k] || 0) === (saved.cart[k] || 0))) localStorage.removeItem(cartKey);
    localStorage.removeItem(orderKey);
  } catch {}
}
async function confirmPayment() {
  if (busy) return;
  if (!orderId || !/^[A-Z0-9]{10,40}$/.test(orderId)) {
    heading.textContent = 'Payment reference missing';
    message.textContent = 'Check your PayPal account or contact us before placing another order.';
    return;
  }
  busy = true;
  retry.hidden = true;
  heading.textContent = 'Confirming your payment';
  message.textContent = 'Please do not close this page.';
  reference.hidden = false;
  reference.textContent = 'Order reference: ' + orderId;
  try {
    const response = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({orderId})});
    const result = await response.json();
    if (response.ok && result.success === true && result.status === 'paid' && result.orderId === orderId) {
      heading.textContent = 'Thank you for your order';
      message.textContent = 'Your payment has been confirmed.';
      removePurchasedItems();
    } else if (result.status === 'shipping_unsupported') {
      heading.textContent = 'Shipping address not supported';
      message.textContent = 'This delivery destination is not supported. No payment was captured. Return to the shop and use an eligible delivery address.';
    } else {
      heading.textContent = 'Payment not yet confirmed';
      message.textContent = 'Your payment may still be processing. Check again or contact us with your order reference. Please do not pay again.';
      retry.hidden = false;
    }
  } catch {
    heading.textContent = 'Unable to confirm payment';
    message.textContent = 'Check your connection and try again. Please do not pay again until your payment status is confirmed.';
    retry.hidden = false;
  } finally { busy = false; }
}
retry.addEventListener('click', confirmPayment);
confirmPayment();
