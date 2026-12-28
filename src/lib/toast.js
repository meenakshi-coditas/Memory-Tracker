const subs = new Set();
let id = 0;
export const toast = (msg, type = 'info') => subs.forEach(f => f({ id: ++id, msg, type }));
export const subscribeToasts = f => { subs.add(f); return () => subs.delete(f); };
