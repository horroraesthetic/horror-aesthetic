export function initials(name) {
  return String(name || '').trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0] || '').join('').toLocaleUpperCase() || '•';
}

export function profileHandle(value) {
  const handle = (value || '').trim().toLowerCase().replace(/^@/, '');
  return /^[a-z0-9_]{3,24}$/.test(handle) ? handle : '';
}
