const KEY = 'karaoke-profiles-v1';

export function validateRange({ low, high, falsettoHigh }) {
  if (!(low < high)) return '最低音は最高音より低くしてください';
  if (falsettoHigh != null && falsettoHigh < high) return '裏声の最高音は地声の最高音以上にしてください';
  return null;
}

// Keeps people's ranges in localStorage when it works, and in memory when
// it does not (private browsing, blocked storage).
export function createProfileStore(storage) {
  let persistent = !!storage;
  let items = [];
  if (storage) {
    try { items = JSON.parse(storage.getItem(KEY) || '[]'); }
    catch { persistent = false; items = []; }
  }
  const write = () => {
    if (!persistent) return;
    try { storage.setItem(KEY, JSON.stringify(items)); }
    catch { persistent = false; }
  };
  return {
    get persistent() { return persistent; },
    list: () => items.map(p => ({ name: p.name, range: { ...p.range } })),
    save(name, range) {
      items = items.filter(p => p.name !== name).concat({ name, range: { ...range } });
      write();
    },
    remove(name) { items = items.filter(p => p.name !== name); write(); },
  };
}
