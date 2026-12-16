// Mains d’Or: small progressive enhancements. The site works without JS.

// Where order enquiries are sent. Change this to the real inbox.
const ORDER_EMAIL = 'hello@mainsdor.co.uk';

document.querySelectorAll('.js-email').forEach(a => {
  a.href = 'mailto:' + ORDER_EMAIL;
  a.textContent = ORDER_EMAIL;
});
// Preloader: lift the gilded M once the page has loaded (min ~1.3s so it never just flickers, max 4s)
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('loading')) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.querySelector('.loader-mark')?.pauseAnimations?.();
  const minShow = reduce ? 400 : 1300;
  let done = false;
  const lift = () => {
    if (done) return;
    done = true;
    root.classList.replace('loading', 'loader-out');
    setTimeout(() => {
      root.classList.replace('loader-out', 'loaded');
      document.querySelector('.loader')?.remove();
    }, reduce ? 350 : 750);
  };
  const ready = () => setTimeout(lift, Math.max(0, minShow - performance.now()));
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready, { once: true });
  setTimeout(lift, 4000);
})();

document.getElementById('year').textContent = new Date().getFullYear();

// Header border once scrolled
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => {
  if (e.target.closest('a')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
});

// "Order fudge" style links pre-tick the matching product
document.querySelectorAll('[data-product]').forEach(link => {
  link.addEventListener('click', () => {
    const box = document.querySelector(`.chips input[value="${link.dataset.product}"]`);
    if (box) box.checked = true;
    const details = document.getElementById('f-details');
    if (link.dataset.custom && !details.value.trim()) details.value = 'Custom fudge flavour idea: ';
  });
});

// Reveal on scroll
const revealEls = document.querySelectorAll('.section-head, .card, .promises li, .allergy-note, .steps li, .definition, .story-copy, .flavours li, .order-form, .faq details');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = (i % 4) * 70 + 'ms';
    io.observe(el);
  });
}

// Order form: no earlier than today; compose an email
const form = document.getElementById('order-form');
const status = document.getElementById('form-status');
const dateInput = document.getElementById('f-date');
const today = new Date();
dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

form.addEventListener('submit', e => {
  e.preventDefault();
  form.querySelectorAll('.invalid').forEach(f => f.classList.remove('invalid'));

  const data = new FormData(form);
  const products = data.getAll('product');
  const freeFrom = data.getAll('freefrom');
  const bad = [];
  ['name', 'email', 'date', 'details'].forEach(n => {
    const el = form.elements[n];
    if (!el.value.trim() || !el.checkValidity()) bad.push(el.closest('.field'));
  });
  if (!products.length) bad.push(form.querySelector('fieldset'));

  if (bad.length) {
    bad.forEach(f => f.classList.add('invalid'));
    status.textContent = 'Please fill in the highlighted fields.';
    status.classList.add('error');
    (bad[0].querySelector('input, textarea') || bad[0]).focus();
    return;
  }

  const date = new Date(data.get('date') + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const lines = [
    `Name: ${data.get('name')}`,
    `Email: ${data.get('email')}`,
    data.get('phone') ? `Phone: ${data.get('phone')}` : null,
    `Date needed: ${date}`,
    `Order: ${products.join(', ')}`,
    freeFrom.length ? `Must be free from: ${freeFrom.join(', ')}` : null,
    data.get('serves') ? `Serves: ${data.get('serves')}` : null,
    `Collection / delivery: ${data.get('fulfilment')}`,
    data.get('allergies') ? `Allergies / dietary: ${data.get('allergies')}` : null,
    '',
    data.get('details'),
  ].filter(l => l !== null);

  const subject = `Order enquiry${freeFrom.length ? ` (free from: ${freeFrom.join(', ').toLowerCase()})` : ''}: ${products.join(', ')} for ${date}`;
  window.location.href = `mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;

  status.classList.remove('error');
  status.textContent = 'Your email app should open with your enquiry ready to send. Thank you!';
});
