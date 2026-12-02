import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyState, reconcile, transferGuest} from '../account/sync-state.js';

const state = (diary = {}, lists = []) => ({diary, lists});

test('different films and separate fields of the same film reconcile', () => {
  const base = state({ringu:{w:'2024-01-03', r:6}});
  const local = state({ringu:{w:'2024-01-03', r:8}, kairo:{wl:1}});
  const remote = state({ringu:{w:'2024-01-03', r:6, note:'First viewing'}, noroi:{l:1}});
  assert.deepEqual(reconcile(base, local, remote), state({
    ringu:{w:'2024-01-03', r:8, note:'First viewing'}, kairo:{wl:1}, noroi:{l:1},
  }));
});

test('concurrent rewatches keep both dates and use the latest date', () => {
  const base = state({ringu:{w:'2024-01-03', viewings:['2024-01-03']}});
  const local = state({ringu:{w:'2024-01-06', viewings:['2024-01-03','2024-01-06']}});
  const remote = state({ringu:{w:'2024-01-09', viewings:['2024-01-03','2024-01-09']}});
  assert.deepEqual(reconcile(base, local, remote).diary.ringu,
    {w:'2024-01-09', viewings:['2024-01-03','2024-01-06','2024-01-09']});
});

test('a concurrent list reorder keeps remote additions and honors removals', () => {
  const list = films => ({id:'list', name:'Night films', description:'', films});
  const base = state({}, [list(['ringu','kairo','noroi'])]);
  const local = state({}, [list(['kairo','ringu','noroi'])]);
  const remote = state({}, [list(['ringu','kairo','darkwater'])]);
  assert.deepEqual(reconcile(base, local, remote).lists, [list(['kairo','ringu','darkwater'])]);
});

test('deleting a record wins over editing it concurrently', () => {
  assert.deepEqual(reconcile(state({ringu:{note:'Yesterday'}}), emptyState(),
    state({ringu:{note:'Today'}})), emptyState());
});

test('transferring device data preserves both private notes and is idempotent', () => {
  const device = state({ringu:{note:'Account note'}});
  const guest = state({ringu:{note:'Device note'}});
  const result = transferGuest(device, guest);
  assert.equal(result.diary.ringu.note, 'Account note\n\nDevice note');
  assert.deepEqual(transferGuest(result, guest), result);
});
