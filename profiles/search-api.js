import {projectURL, publishableKey} from '../account/config.js?v=1';
import {profileHandle} from '../account/profile-labels.js?v=1';

export const profilePageSize = 24;
export const profileQuery = value => String(value || '').trim().replace(/\s+/gu, ' ').slice(0, 80);

export async function lookupProfiles(query, {offset = 0, signal, client} = {}) {
  const args = {query_text:profileQuery(query), page_offset:offset};
  let rows;
  if (client) {
    const request = client.rpc('search_public_profiles', args);
    const {data, error} = await (signal ? request.abortSignal(signal) : request);
    if (error) throw error;
    rows = data;
  } else {
    const response = await fetch(new URL('/rest/v1/rpc/search_public_profiles', projectURL), {
      method:'POST', headers:{apikey:publishableKey, 'Content-Type':'application/json'},
      body:JSON.stringify(args), signal,
    });
    if (!response.ok) throw new Error('Profile search unavailable');
    rows = await response.json();
  }
  if (!Array.isArray(rows)) throw new Error('Invalid profile search response');
  return rows.filter(row => row?.handle && row.handle === profileHandle(row.handle) &&
    typeof row.display_name === 'string').slice(0, profilePageSize + 1);
}
