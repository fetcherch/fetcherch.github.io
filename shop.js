'use strict';
const products = [
  { id: 'bodywash', category: 'handbody', name: 'Hand and Body Wash', scent: 'Patchouli and Amber Vanilla', volume: '490 ml', cents: 4990, photo: 1 },
  { id: 'bodywash2', category: 'handbody', name: 'Hand and Body Wash', scent: 'Ginger and Smoky Cardamom', volume: '490 ml', cents: 4990, photo: 2 },
  { id: 'bathbomb', category: 'bathbomb', name: 'Bathbomb', scent: 'Eucalyptus and Wild Mint', volume: '125 g', cents: 2990, photo: 3 },
  { id: 'bodywash3', category: 'handbody', name: 'Hand and Body Wash', scent: 'Peppermint and Dark Cedar', volume: '490 ml', cents: 4990, photo: 4 },
  { id: 'hairbodywash', category: 'hairbodywash', name: 'Hair and Body Wash', scent: '', volume: '490 ml', cents: 4990, photo: 5 },
  { id: 'deodorant', category: 'deodorant', name: 'Roll on Deodorant', scent: '', volume: '50 ml / 1.69 fl oz', cents: 3990, photo: 6 }
];
// PayPal order creation is performed by the Supabase backend.
const checkoutEndpoint = 'https://hkojajajdchbzaqnpvbi.supabase.co/functions/v1/paypal-create-order';
const shippingWeights = {bodywash:650,bodywash2:650,bodywash3:650,hairbodywash:650,bathbomb:180,deodorant:100};
function shippingFor(selection) {
  const count = Object.values(selection).reduce((a,b)=>a+b,0);
  if (!count) return 0;
  const grams = 250 + products.reduce((a,p)=>a+shippingWeights[p.id]*(selection[p.id]||0),0);
  return grams < 5000 ? 0 : null;
}
const storageKey = 'cavemen-cart';
const money = cents => 'CHF ' + (cents / 100).toFixed(2);
const grid = document.querySelector('.products');
const checkout = document.querySelector('#buy-toggle');
let cart = {};
let pending = false;
let checkoutError = '';
const message = document.querySelector('.checkout-message');
function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const clean = {};
    for (const p of products) {
      const n = stored?.[p.id];
      if (Number.isSafeInteger(n) && n > 0) clean[p.id] = Math.min(n, 99);
    }
    return clean;
  } catch { return {}; }
}
cart = readCart();
function totals() {
  return products.reduce((a, p) => ({ count: a.count + (cart[p.id] || 0), cents: a.cents + p.cents * (cart[p.id] || 0) }), { count: 0, cents: 0 });
}
function sync() {
  const {count, cents} = totals();
  const shippingCents = shippingFor(cart);
  for (const bar of document.querySelectorAll('.bottom-bar')) {
    bar.classList.toggle('is-empty', count === 0);
    bar.querySelector('.empty-selection').hidden = count > 0;
    bar.querySelector('.purchase-summary').hidden = count === 0;
    bar.querySelector('.selected-items').textContent = `${count} ${count === 1 ? 'item' : 'items'} added`;
    bar.querySelector('.bottom-total').textContent = money(cents);
    if (message) {
      message.textContent = shippingCents === null ? 'Reduce your selection to under 5 kg.' : checkoutError;
      message.hidden = !message.textContent;
    }
    checkout.hidden = count === 0;
    checkout.disabled = pending || count === 0 || shippingCents === null;
    checkout.title = 'Pay with PayPal';
    checkout.setAttribute('aria-busy', String(pending));
    if (!pending) checkout.textContent = shippingCents === null ? "Reduce selection" : "Checkout via PayPal";
  }
  for (const q of document.querySelectorAll('.shop-quantity')) {
    const n = cart[q.dataset.id] || 0;
    q.classList.toggle('has-items', n > 0);
    q.closest('.product').classList.toggle('is-selected', n > 0);
    q.querySelector('.shop-count').textContent = n;
    q.querySelector('.shop-minus').disabled = pending || n === 0;
    q.querySelector('.shop-plus').disabled = pending || n >= 99;
  }
}
function change(id, delta) {
  if (pending || !products.some(p => p.id === id)) return;
  checkoutError = '';
  const n = Math.max(0, Math.min(99, (cart[id] || 0) + delta));
  if (n) cart[id] = n; else delete cart[id];
  try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch {}
  sync();
}
function renderProducts(filter = 'all') {
  if (!grid) return;
  const visible = products.filter(p => filter === 'all' || p.category === filter);
  grid.innerHTML = visible.map((p, i) => {
    const label = [p.name, p.scent, p.volume].filter(Boolean).join(', ');
    return `<article class="product">
      <button type="button" class="product-image" aria-label="View back of ${label}" aria-pressed="false">
        <img class="product-photo" src="product${p.photo}_front.webp" alt="CAVEMEN ${label}, front" ${i < 3 ? '' : 'loading="lazy"'} decoding="async">
        <img class="product-back" src="product${p.photo}_back.webp" alt="CAVEMEN ${label}, back" decoding="async">
      </button>
      <div class="product-info">
        <h2>${p.name}</h2>
        ${p.scent ? `<p class="scent">${p.scent}</p>` : ''}
        <p class="volume">${p.volume}</p>
        <div class="purchase-row">
          <strong class="product-price">${money(p.cents)}</strong>
          <div class="shop-quantity" data-id="${p.id}">
            <button type="button" class="shop-minus" aria-label="Remove one ${label}"><span class="minus-glyph">-</span></button>
            <span class="shop-count" aria-live="polite" aria-label="Quantity">0</span>
            <button type="button" class="shop-plus" aria-label="Add one ${label}">+</button>
          </div>
        </div>
      </div>
    </article>`;
  }).join('');
  sync();
}
if (grid) {
  grid.addEventListener('click', event => {
    const quantity = event.target.closest('.shop-quantity');
    if (quantity) {
      const button = event.target.closest('button');
      if (button) {
        const remove = button.classList.contains('shop-minus');
        const id = quantity.dataset.id;
        change(id, remove ? -1 : 1);
        if (remove && !cart[id]) quantity.querySelector('.shop-plus').focus({preventScroll: true});
      }
      return;
    }
    const image = event.target.closest('.product-image');
    if (!image) return;
    // On desktop, hover is momentary; touch and keyboard can toggle the view.
    if (event.detail > 0 && matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const back = image.classList.toggle('is-back');
    image.setAttribute('aria-pressed', String(back));
  });
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.addEventListener('click', () => {
      for (const other of document.querySelectorAll('[data-filter]')) {
        other.classList.toggle('active', other === button);
        other.setAttribute('aria-pressed', String(other === button));
      }
      renderProducts(button.dataset.filter);
    });
  }
  renderProducts();
}
if (checkout) checkout.addEventListener('click', async () => {
  if (pending || !totals().count || shippingFor(cart) === null) return;
  const submittedCart = {...cart};
  const submittedTotal = totals().cents + shippingFor(submittedCart);
  pending = true;
  checkoutError = '';
  checkout.textContent = 'Opening PayPal';
  sync();
  try {
    const response = await fetch(checkoutEndpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({expectedTotalCents: submittedTotal, items: products.filter(p => submittedCart[p.id]).map(p => ({id: p.id, quantity: submittedCart[p.id]}))})});
    if (!response.ok) throw Error('Checkout failed');
    const {approvalUrl, orderId, totalCents} = await response.json();
    if (totalCents !== submittedTotal) throw Error("Checkout total mismatch");
    const url = new URL(approvalUrl);
    if (url.origin !== 'https://www.paypal.com' || typeof orderId !== 'string' || !/^[A-Z0-9]{10,40}$/.test(orderId)) throw Error('Unexpected checkout URL');
    try { localStorage.setItem('cavemen-paypal-order', JSON.stringify({orderId, cart: submittedCart})); } catch {}
    location.assign(url.href);
  } catch {
    pending = false;
    checkout.textContent = 'Checkout via PayPal';
    checkoutError = 'Checkout unavailable. Try again.';
    sync();
  }
});
window.addEventListener('pageshow', () => { pending = false; checkoutError = ''; cart = readCart(); sync(); });
window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) { cart = readCart(); sync(); } });
sync();
