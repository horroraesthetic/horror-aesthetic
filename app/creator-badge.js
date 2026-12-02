import * as account from '../account/sync.js?v=1';
import {sessionKey} from '../account/sync-state.js?v=1';
import {confirmedCreator} from '../account/profile-verification.js?v=1';

let lookup;

function render() {
  const link = document.getElementById('app-verified-profile');
  if (!link) return;
  const profile = lookup?.owner === account.user?.id && !account.recovering ? lookup?.profile : null;
  link.hidden = !profile;
  if (!profile) return;
  const label = document.documentElement.lang === 'ru' ? 'Верифицированный пользователь' : 'Verified user';
  link.querySelector('strong').textContent = profile.display_name || '@' + profile.handle;
  const badge = link.querySelector('.ha-verified-badge');
  badge.title = label;
  badge.setAttribute('aria-label', label);
}

async function refresh() {
  render();
  if (!document.getElementById('app-verified-profile')) return;
  try {
    if (!account.user && !localStorage.getItem(sessionKey)) return;
    const client = await account.startAccount();
    const owner = account.user?.id;
    if (!client || !owner || account.recovering || lookup?.owner === owner) return;
    const request = {owner};
    lookup = request;
    try {
      const {data, error} = await client.from('account_profiles').select('handle,is_public').eq('user_id', owner).maybeSingle();
      if (error) throw error;
      if (lookup !== request || account.user?.id !== owner) return;
      request.profile = await confirmedCreator(client, data);
      if (lookup === request) render();
    } catch (_) {
      if (lookup === request) lookup = null;
    }
  } catch (_) { }
}

function refreshAccount() {
  lookup = null;
  refresh();
}

document.addEventListener('ha-app-render', refresh);
document.addEventListener('ha-account-session', refreshAccount);
window.addEventListener('pageshow', event => { if (event.persisted) refreshAccount(); });
refresh();
