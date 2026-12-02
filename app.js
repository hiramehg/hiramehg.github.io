'use strict';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const replaySpread = document.querySelector('.replay-spread');
const activeAnimations = new Set();

function stopAnimations() {
  activeAnimations.forEach(animation => animation.cancel());
  activeAnimations.clear();
}

function syncMotion() {
  const reduced = motionPreference.matches;
  root.classList.toggle('reduced-motion', reduced);
  if (reduced) stopAnimations();
  replaySpread.disabled = reduced;
}
syncMotion();
motionPreference.addEventListener('change', syncMotion);

// Keyboard state changes are immediate. Pointer movement alone never starts motion.
document.addEventListener('keydown', () => {
  root.classList.add('keyboard-input');
  stopAnimations();
});
document.addEventListener('pointerdown', () => root.classList.remove('keyboard-input'));
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAnimations(); });

const easing = getComputedStyle(root).getPropertyValue('--ease-out').trim();
const quickDuration = parseFloat(getComputedStyle(root).getPropertyValue('--quick'));
const introDuration = parseFloat(getComputedStyle(root).getPropertyValue('--intro'));
function play(element, keyframes, options = {}) {
  if (document.hidden || motionPreference.matches || root.classList.contains('keyboard-input') || !element.animate) return;
  element.getAnimations().forEach(animation => animation.cancel());
  const animation = element.animate(keyframes, { duration: quickDuration, easing, ...options });
  activeAnimations.add(animation);
  animation.addEventListener('finish', () => activeAnimations.delete(animation), { once: true });
  animation.addEventListener('cancel', () => activeAnimations.delete(animation), { once: true });
}

function introduce() {
  stopAnimations();
  document.querySelectorAll('.name-letter').forEach((letter, index) => {
    play(letter, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: introDuration, delay: index * 40, fill: 'backwards' });
  });
  play(document.querySelector('.surname-text'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: introDuration, delay: 120, fill: 'backwards' });
  play(document.querySelector('.proof-device'), [
    { transform: 'translate(8%, 24%) rotate(13deg)' },
    { transform: 'translate(0, 0) rotate(5deg)' }
  ], { duration: introDuration, delay: 70, fill: 'backwards' });
}
document.fonts.ready.then(() => { if (window.scrollY < 20) introduce(); });

// Two real catalog layouts in the same frame; nothing advances on a timer.
const device = document.querySelector('.proof-device');
const proofToggle = document.querySelector('.proof-toggle');
const productImage = device.querySelector('.proof-grid');
const categoryImage = device.querySelector('.proof-categories');
function enableProofSwitch() {
  if (!productImage.naturalWidth) return;
  productImage.setAttribute('aria-hidden', 'true');
  productImage.hidden = false;
  proofToggle.hidden = false;
}
productImage.addEventListener('load', enableProofSwitch, { once: true });
if (productImage.complete) enableProofSwitch();
proofToggle.addEventListener('click', () => {
  const products = device.dataset.view === 'categories';
  device.dataset.view = products ? 'grid' : 'categories';
  categoryImage.setAttribute('aria-hidden', String(products));
  productImage.setAttribute('aria-hidden', String(!products));
  document.querySelector('.proof-label').textContent = products ? 'Product grid' : 'Categories';
  proofToggle.querySelector('span').textContent = products ? 'See categories' : 'See products';
  proofToggle.toggleAttribute('data-back', products);
});

const stage = document.querySelector('.product-stage');
const screenButtons = [...document.querySelectorAll('[data-screen]')];
const screenShots = [...document.querySelectorAll('[data-screen-id]')];
const screenNote = document.querySelector('.screen-note');
const screenDescriptions = {
  menu: 'Menu view: categories and product cards in the current app.',
  item: 'Product view: item details and customization choices in the current app.',
  grid: 'Product grid: a more visual way to browse the same catalog.',
  categories: 'Category view: larger photography gives each part of the menu its own entrance.'
};
stage.classList.add('is-switchable');
document.querySelector('.screen-choices').hidden = false;
document.querySelector('.stage-tools').hidden = false;
screenNote.hidden = false;
function selectScreen(id) {
  const selectedIndex = screenShots.findIndex(shot => shot.dataset.screenId === id);
  screenShots.forEach((shot, index) => {
    const offset = (index - selectedIndex + screenShots.length) % screenShots.length;
    shot.dataset.position = ['center', 'right', 'back', 'left'][offset];
    // Side images are a visual preview, not duplicate keyboard stops.
    shot.disabled = offset !== 0;
    shot.setAttribute('aria-hidden', String(offset !== 0));
  });
  screenButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.screen === id)));
  screenNote.textContent = screenDescriptions[id];
  document.querySelector('.screen-count').textContent = `${selectedIndex + 1} / ${screenShots.length}`;
}
selectScreen('menu');

function spreadScreens() {
  stopAnimations();
  screenShots.filter(shot => shot.dataset.position !== 'back').forEach((shot, index) => {
    play(shot, [
      { transform: 'translate(0, 24px) rotate(0deg) scale(.82)', opacity: .25 },
      { transform: getComputedStyle(shot).transform, opacity: 1 }
    ], { duration: introDuration, delay: index * 40, fill: 'backwards' });
  });
}
replaySpread.addEventListener('click', () => {
  root.classList.remove('keyboard-input');
  spreadScreens();
});
if ('IntersectionObserver' in window) {
  const galleryObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    galleryObserver.disconnect();
    spreadScreens();
  }, { threshold: .35 });
  galleryObserver.observe(stage);
  // The final yellow full stop lands once, leaving links and lettering still.
  const fullStop = document.querySelector('#contact-heading .yellow');
  const contactObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    contactObserver.disconnect();
    play(fullStop, [
      { transform: 'translate(.78em, -.38em) rotate(-32deg)', opacity: .45 },
      { transform: 'translate(0, 0) rotate(0)', opacity: 1 }
    ], { duration: 520 });
  }, { threshold: .65 });
  contactObserver.observe(document.querySelector('#contact-heading'));
}
screenButtons.forEach(button => button.addEventListener('click', event => {
  if (button.getAttribute('aria-pressed') === 'true') return;
  if (event.detail === 0) root.classList.add('keyboard-input');
  stopAnimations();
  selectScreen(button.dataset.screen);
}));

const imageDialog = document.querySelector('.image-dialog');
const dialogImage = imageDialog.querySelector('img');
let screenshotTrigger;
document.querySelectorAll('[data-image]').forEach(button => button.addEventListener('click', event => {
  screenshotTrigger = button;
  const from = button.querySelector('img').getBoundingClientRect();
  dialogImage.src = button.dataset.image;
  dialogImage.alt = button.querySelector('img').alt;
  document.querySelector('#image-dialog-title').textContent = button.dataset.title;
  imageDialog.showModal();
  imageDialog.scrollTop = 0;
  document.querySelector('.dialog-close').focus({ preventScroll: true });
  if (event.detail !== 0) {
    const shell = imageDialog.getBoundingClientRect();
    const to = dialogImage.getBoundingClientRect();
    const scale = to.width ? from.width / to.width : 1;
    const dx = from.left - shell.left - (to.left - shell.left) * scale;
    const dy = from.top - shell.top - (to.top - shell.top) * scale;
    play(imageDialog, [
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: .75 },
      { transformOrigin: '0 0', transform: 'none', opacity: 1 }
    ], { duration: 320 });
  }
}));
document.querySelector('.dialog-close').addEventListener('click', () => imageDialog.close());
imageDialog.addEventListener('click', event => {
  if (event.target !== imageDialog) return;
  const rect = imageDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) imageDialog.close();
});
imageDialog.addEventListener('close', () => {
  imageDialog.getAnimations().forEach(animation => animation.cancel());
  screenshotTrigger?.focus({ preventScroll: true });
});

const copyButton = document.querySelector('.copy-email');
const copyResult = document.querySelector('.copy-result');
copyButton.addEventListener('click', async () => {
  const email = document.querySelector('.email-link').getAttribute('href').replace(/^mailto:/, '');
  try {
    await navigator.clipboard.writeText(email);
    copyButton.textContent = 'Email copied';
    copyResult.textContent = 'Email address copied to your clipboard.';
  } catch {
    copyResult.classList.remove('sr-only');
    copyResult.textContent = `Copy is unavailable here. Use the email link above, or select ${email}.`;
  }
});
