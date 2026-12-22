/* ============================================
   SYNNOUS user data: every place that holds one person's data (changes/94_accounts, phase C).
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   One ordered list names those places. Download my data and Delete account both walk it, so a store added
   later cannot be exported but forgotten at erase. The identity (the account itself) is last: if an earlier
   store fails to erase, the account is still there to try again.
   ============================================ */

// The settings a person saves: the provider and tier choices, and each provider's key, models and address.
function savedSettingKeys() {
    return [CONFIG.STORAGE.provider, CONFIG.STORAGE.tier, ...Object.values(CONFIG.PROVIDERS).flatMap(p => Object.values(p.storage))];
}

// The plain name of each saved setting except the keys: provider, tier, and '<provider>.model', '<provider>.criticModel'
// or '<provider>.address'. The Download file uses these instead of the storage keys.
function settingNames() {
    const names = { [CONFIG.STORAGE.provider]: 'provider', [CONFIG.STORAGE.tier]: 'tier' };
    for (const [id, p] of Object.entries(CONFIG.PROVIDERS)) {
        for (const [field, key] of Object.entries(p.storage)) if (field !== 'key') names[key] = id + '.' + field;
    }
    return names;
}

// The localStorage slots that hold a provider key. A key never leaves the device, so it is never exported.
function apiKeySlots() {
    return Object.values(CONFIG.PROVIDERS).map(p => p.storage.key).filter(Boolean);
}

// Every saved inquiry, newest first, a page at a time, each page from the last row of the one before.
async function allInquiries(repository) {
    const items = [];
    for (let after = null; ;) {
        const page = await repository.list({ after, limit: 20, full: true });
        items.push(...page);
        if (page.length < 20) return items;
        after = page[page.length - 1];
    }
}

// The balance and every purchase and refund, in credits. A site whose database has no credits yet has none to give.
async function creditsData() {
    try {
        const account = await Auth.request(db => db.from('credit_accounts').select('balance').maybeSingle());
        const moves = await Auth.request(db => db.from('credit_ledger').select('kind, amount, created_at').order('created_at'));
        return { balance: creditsFromMicro(account?.balance ?? 0), history: moves.map(m => ({ kind: m.kind, credits: creditsFromMicro(m.amount), date: m.created_at })) };
    } catch (err) {
        if (err.code === 'PGRST205' || err.code === '42P01') return null; // no such table
        throw err;
    }
}

// { name, export(owner), erase(owner) }, in the order they are erased. Both may be async.
const USER_DATA_STORES = [
    {
        name: 'settings',
        export: () => {
            const slots = apiKeySlots(), names = settingNames();
            const out = {};
            for (const key of savedSettingKeys()) {
                const value = UserStore.get(key);
                if (value !== null && !slots.includes(key)) out[names[key]] = value;
            }
            return out;
        },
        erase: owner => UserStore.wipe(owner),
    },
    {
        name: 'inquiries',
        export: async () => ({ saving: await Inquiries.saving(), items: await allInquiries(Inquiries) }),
        erase: owner => Inquiries.removeAll(owner),
    },
    {
        name: 'credits',
        export: creditsData,
        erase: () => {}, // the balance goes with the account (on delete cascade)
    },
    {
        name: 'account',
        export: () => Auth.accountInfo(),
        erase: () => Auth.deleteAccount(),
    },
];

// Everything held about `owner`, as one object a person can save: when it was made, then each store by name.
async function exportUserData(owner, stores = USER_DATA_STORES) {
    const out = { exportedAt: new Date().toISOString() };
    for (const store of stores) out[store.name] = await store.export(owner);
    return out;
}

// Erases every store in order and stops at the first failure. The error names the store (`.store`) and keeps the
// reason's tr() key (`.key`), so the page can say what failed and the person can try again.
async function eraseUserData(owner, stores = USER_DATA_STORES) {
    for (const store of stores) {
        try { await store.erase(owner); }
        catch (err) { throw Object.assign(new Error('erase failed: ' + store.name), { store: store.name, key: err && err.key }); }
    }
}
