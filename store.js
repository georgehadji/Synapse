/* ============================================
   SYNNOUS store: where every per-user setting is read and written (changes/94_accounts).
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Without an account the owner is null and a key is exactly today's `synapse_*` key. A signed-in user's keys
   carry a suffix, so two people on one browser never see each other's provider, key or models.
   Theme and language belong to the device, not the person: they go through UserStore.device.
   ============================================ */

const USER_KEY_MARK = '__u_';

// The localStorage key of `base` for `owner` (null: the key unchanged).
function storageKey(base, owner) {
    return owner ? base + USER_KEY_MARK + owner : base;
}

const UserStore = (() => {
    let owner = null;
    // Every key now in localStorage that `test` accepts. Collected first: removing while counting would skip keys.
    const keysWhere = test => {
        const found = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key !== null && test(key)) found.push(key);
        }
        return found;
    };
    const dropAll = keys => keys.forEach(key => localStorage.removeItem(key));
    return {
        setOwner(next) { owner = next || null; },
        get: base => localStorage.getItem(storageKey(base, owner)),
        set: (base, value) => localStorage.setItem(storageKey(base, owner), value),
        remove: base => localStorage.removeItem(storageKey(base, owner)),
        // Removes one user's keys; the anonymous keys, the other users' and the device's stay. A null owner would
        // mean "the anonymous keys", which no caller may wipe by mistake, so it throws.
        wipe(who) {
            if (!who) throw new Error('UserStore.wipe needs a user id');
            const tail = USER_KEY_MARK + who;
            dropAll(keysWhere(key => key.endsWith(tail)));
        },
        // Removes every signed-in user's keys (the start of a visit with no stored session).
        wipeAllUsers() { dropAll(keysWhere(key => key.includes(USER_KEY_MARK))); },
        // The keys of a visit with no account: what "Use the settings saved on this browser" copies from.
        anonymous: { get: base => localStorage.getItem(base) },
        device: {
            get: key => localStorage.getItem(key),
            set: (key, value) => localStorage.setItem(key, value),
            remove: key => localStorage.removeItem(key),
        },
    };
})();
