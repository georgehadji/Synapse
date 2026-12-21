/* ============================================
   SYNNOUS inquiries: a signed-in person's saved questions and answers (changes/98_saved-inquiries).
   A classic script: it shares the global scope with the other scripts. No DOM. This is the only place
   that knows the table and column names (supabase/migrations/002_inquiries.sql).
   ============================================ */

// The database as this page uses it. `request(action)` is Auth.request: action(db) builds one query from
// db.from(table), and the promise gives its data or rejects with .key (for tr()) and .code.
function createInquiryRepository(request) {
    const inquiries = db => db.from('inquiries');
    return {
        // row: { id, user_id, mode, lang, question, version, result }
        insert: row => request(db => inquiries(db).insert(row)),
        // false when there is no such row any more: it was deleted elsewhere
        update: async (id, result) => (await request(db => inquiries(db).update({ result }).eq('id', id).select('id'))).length > 0,
        // Newest first, without the results. The id breaks ties, so pages do not overlap.
        list: (offset = 0, limit = 20) => request(db => inquiries(db).select('id, mode, lang, question, created_at')
            .order('created_at', { ascending: false }).order('id').range(offset, offset + limit - 1)),
        // the whole row, for unpackInquiry(); null when there is none
        read: id => request(db => inquiries(db).select('id, mode, lang, question, version, result, created_at').eq('id', id).maybeSingle()),
        remove: id => request(db => inquiries(db).delete().eq('id', id)),
        // Only `owner`'s rows are asked for, so a sign-in that changed meanwhile loses nothing.
        removeAll: owner => request(db => inquiries(db).delete().eq('user_id', owner)),
        saving: async () => {
            const row = await request(db => db.from('inquiry_settings').select('saving').maybeSingle());
            return row ? row.saving : true;
        },
        setSaving: (owner, saving) => request(db => db.from('inquiry_settings').upsert({ user_id: owner, saving })),
    };
}

// Saves one inquiry: one write at a time, and while one runs only the newest row waits. `owner` is fixed here, when
// the run ends, so the database refuses the row if someone else has signed in since. `stored`: the row is already in
// the database (an inquiry opened from History). onStatus(status, key): 'saving', 'saved', 'failed' (key for tr()),
// or 'gone' (deleted elsewhere; it is not created again).
function createInquirySaver({ repository, owner, id = crypto.randomUUID(), stored = false, onStatus = () => {} }) {
    let latest = null; // the row not yet written
    let stopped = false;
    let chain = Promise.resolve();

    // false when the inquiry is no longer there
    async function write(row) {
        if (!stored) {
            try {
                await repository.insert({ ...row, id, user_id: owner });
                stored = true;
                return true;
            } catch (error) {
                if (error.code !== '23505') throw error;
                stored = true; // an earlier try did arrive: go on as an update
            }
        }
        return repository.update(id, row.result);
    }

    async function writeLatest() {
        const row = latest;
        if (!row || stopped) return;
        latest = null;
        onStatus('saving');
        try {
            const there = await write(row);
            if (stopped) return;
            if (!there) stopped = true;
            onStatus(there ? 'saved' : 'gone');
        } catch (error) {
            if (stopped) return;
            latest ??= row; // kept for Try again, unless a newer row has come
            onStatus('failed', error.key);
        }
    }

    const flush = () => (chain = chain.then(writeLatest));
    return {
        id,
        save(row) { latest = row; return flush(); }, // row: packInquiry()
        retry: flush,
        // Resolves once a write already on its way has finished, so a delete can follow it.
        stop() { stopped = true; latest = null; return chain; },
    };
}
