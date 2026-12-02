import {profileHandle} from './profile-labels.js?v=1';

// The caller passes the account profile read under the current user's session.
export async function confirmedCreator(client, profile) {
  const handle = profileHandle(profile?.handle);
  if (!profile?.is_public || !handle) return null;
  const {data, error} = await client.rpc('read_public_profile', {profile_handle:handle});
  return !error && data?.is_creator === true && data.handle === handle ? data : null;
}
