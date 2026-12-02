import * as account from '../account/sync.js?v=1';

const bridge = window.HASocial;
const inAndroid = /HorrorAestheticApp/.test(navigator.userAgent);
const androidRelease = 'https://github.com/horroraesthetic/horror-aesthetic/releases/download/app-latest/horror-aesthetic.apk';
let client;
let arrived = false;
let available = false;
let paired = false;
let busy = false;
let pending;
let issue = '';

const language = () => document.documentElement.lang === 'ru' ? 'ru' : 'en';
const t = (ru, en) => language() === 'ru' ? ru : en;
const post = (action, data = {}) => bridge?.postMessage(JSON.stringify({action,...data}));
const active = () => account.recovering ? '' : account.user?.id || '';

function el(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render() {
  const host = document.getElementById('app-phone-notices');
  if (!host) return;
  host.hidden = !inAndroid && !bridge;
  if (host.hidden) return;
  const heading = el('h2', t('Уведомления на телефон', 'Phone notifications'));
  const help = el('p', t('Звук для сообщений, заявок, подписок, лайков и новостей.',
    'Sound for messages, friend requests, follows, likes and news.'), 'night-muted');
  const status = el('p', '', 'night-muted');
  status.setAttribute('role','status');
  const children = [heading, help];
  const link = (href, label) => {
    const action = el('a', label, 'go');
    action.href = href;
    children.push(action);
  };
  const button = (action, label) => {
    const control = el('button', label, 'go');
    control.type = 'button';
    control.dataset.phoneNotices = action;
    control.disabled = busy;
    children.push(control);
  };
  if (!bridge) link(androidRelease, t('Обновить APK', 'Update the APK'));
  else if (arrived && !active()) link('../account/?from=app', t('Войти для уведомлений', 'Sign in for notifications'));
  else if (arrived && available) {
    button(paired ? 'disable' : 'enable', paired ? t('Выключить', 'Turn off') : t('Включить звуковые уведомления', 'Turn on sound notifications'));
    if (paired) button('test', t('Проверить звук', 'Test sound'));
  } else if (arrived) button('enable', t('Разрешить уведомления', 'Allow notifications'));
  if (bridge && (issue === 'permission' || (paired && !available))) {
    button('settings', t('Открыть настройки Android', 'Open Android settings'));
    if (paired) button('disable', t('Выключить', 'Turn off'));
  }
  if (busy) status.textContent = t('Подключаем…', 'Connecting…');
  else if (issue === 'backend') status.textContent = t('Доставка на телефон ещё подключается.', 'Phone delivery is being enabled.');
  else if (issue === 'permission' || (paired && !available)) status.textContent =
    t('Разреши уведомления для HORROR AESTHETIC в Android.', 'Allow notifications for HORROR AESTHETIC in Android.');
  else if (issue) status.textContent = t('Не удалось подключить уведомления. Попробуй ещё раз.', 'Could not enable notifications. Try again.');
  else if (paired) status.textContent = t('Звуковые уведомления включены.', 'Sound notifications are on.');
  if (status.textContent) children.push(status);
  const focus = document.activeElement?.dataset.phoneNotices;
  host.replaceChildren(...children);
  if (focus) host.querySelector('[data-phone-notices="' + focus + '"]')?.focus({preventScroll:true});
}

async function revoke(token) {
  if (token) await client?.rpc('revoke_android_notifications', {device_token:token});
}

async function enroll(owner) {
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2,'0')).join('');
  pending = secret;
  try {
    const {error} = await client.rpc('register_android_notifications', {device_token:secret});
    if (error) throw error;
    if (owner !== active() || pending !== secret) {
      await revoke(secret);
      return;
    }
    post('pair', {owner,token:secret});
  } catch (error) {
    if (pending !== secret) return;
    pending = null;
    busy = false;
    issue = error?.code === 'PGRST202' ? 'backend' : 'connect';
    render();
  }
}

if (bridge) {
  bridge.onmessage = event => {
    let state;
    try { state = JSON.parse(event.data); } catch (_) { return; }
    paired = !!state.paired;
    available = !!state.allowed;
    if (state.ready && busy && client && active()) {
      enroll(active());
      return;
    }
    if (state.error || state.action === 'pair' || state.action === 'disable') {
      if (state.error && pending) revoke(pending).catch(() => {});
      pending = null;
      busy = false;
      issue = state.error || '';
    }
    render();
    if (state.renew && paired && available && !busy && client && active() && !issue) {
      busy = true;
      post('enable');
    }
  };
  const sync = () => {
    pending = null;
    busy = false;
    issue = '';
    post('sync', {owner:active(),lang:language()});
    render();
  };
  account.startAccount().then(result => {
    client = result;
    arrived = true;
    document.addEventListener('ha-account-session', sync);
    sync();
  }).catch(() => {
    arrived = true;
    issue = 'connect';
    render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) post('status', {lang:language()});
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-phone-notices]');
    if (!button || busy) return;
    const action = button.dataset.phoneNotices;
    if (action === 'settings' || action === 'test') { post(action); return; }
    if (!active() || !client) return;
    issue = '';
    busy = true;
    render();
    post(action);
  });
}

document.addEventListener('ha-app-render', () => {
  render();
  if (bridge && arrived) post('status', {lang:language()});
});
render();
