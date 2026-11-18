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
  if (motionPreference.matches || root.classList.contains('keyboard-input') || !element.animate) return;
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
}
document.fonts.ready.then(() => { if (window.scrollY < 20) introduce(); });

// Native disclosures are the no-script fallback; selection adds a stable work canvas.
const evidence = [...document.querySelectorAll('.evidence-list details')];
const workButtons = [...document.querySelectorAll('[data-work]')];
evidence.forEach((detail, index) => { detail.open = true; detail.hidden = index !== 0; });
document.querySelector('.evidence-list').classList.add('is-explorable');
document.querySelector('.work-choices').hidden = false;
workButtons.forEach(button => button.addEventListener('click', event => {
  if (button.getAttribute('aria-pressed') === 'true') return;
  workButtons.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
  evidence.forEach(detail => { detail.hidden = detail.id !== button.dataset.work; });
  if (event.detail !== 0) play(document.getElementById(button.dataset.work).querySelector('.evidence-body'), [{ opacity: .4, transform: 'translateX(12px)' }, { opacity: 1, transform: 'translateX(0)' }]);
}));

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
  dialogImage.src = button.dataset.image;
  dialogImage.alt = button.querySelector('img').alt;
  document.querySelector('#image-dialog-title').textContent = button.dataset.title;
  imageDialog.showModal();
  document.querySelector('.dialog-close').focus();
  if (event.detail !== 0) play(imageDialog, [{ opacity: .6, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 200 });
}));
document.querySelector('.dialog-close').addEventListener('click', () => imageDialog.close());
imageDialog.addEventListener('click', event => {
  if (event.target !== imageDialog) return;
  const rect = imageDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) imageDialog.close();
});
imageDialog.addEventListener('close', () => screenshotTrigger?.focus());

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
