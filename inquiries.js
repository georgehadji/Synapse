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
        // row: { id, user_id, mode, lang, question, version, result, revision }
        insert: row => request(db => inquiries(db).insert(row)),
        // Writes only over the revision `seen`, and leaves `next` in its place. false when the row is not at `seen`: it
        // was changed or deleted.
        update: async (id, result, seen, next) => (await request(db => inquiries(db).update({ result, revision: next })
            .eq('id', id).eq('revision', seen).select('id'))).length > 0,
        // the row's revision now; null when there is no such row
        revision: async id => (await request(db => inquiries(db).select('revision').eq('id', id).maybeSingle()))?.revision ?? null,
        // Newest first, without the results. `after` is the last row already listed ({ id, created_at }, as it came), not a
        // count, so a row saved or deleted meanwhile does not shift the next page.
        // With `full`, the rows come with their results (Download my data). `mode` and `text` narrow the list; `text` is
        // looked for as typed, anywhere in the question, whatever its capitals and accents (003_inquiry_search.sql).
        list: ({ after = null, limit = 20, full = false, mode = null, text = '' } = {}) => request(db => {
            let rows = inquiries(db).select('id, mode, lang, question, created_at' + (full ? ', version, result' : ''));
            if (mode) rows = rows.eq('mode', mode);
            // The service reads * as % and has no way to escape it, so a typed * stands for any one character.
            if (text) rows = rows.like('search_text', `%${SynnousEngine.foldText(text).replace(/[\\%_]/g, '\\$&').replace(/\*/g, '_')}%`);
            return (after ? rows.or(`created_at.lt."${after.created_at}",and(created_at.eq."${after.created_at}",id.gt.${after.id})`) : rows)
                .order('created_at', { ascending: false }).order('id').limit(limit);
        }),
        // the whole row, for unpackInquiry(); null when there is none
        read: id => request(db => inquiries(db).select('id, mode, lang, question, version, result, revision, created_at').eq('id', id).maybeSingle()),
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
// the run ends, so the database refuses the row if someone else has signed in since. `revision`: the one read with an
// inquiry opened from History; null when it is not in the database yet. onStatus(status, key): 'saving', 'saved',
// 'failed' (key for tr()), or an end after which nothing more is written: 'gone' (deleted elsewhere; it is not created
// again) or 'changed' (another page saved it since; its newer text is kept).
function createInquirySaver({ repository, owner, id = crypto.randomUUID(), revision = null, onStatus = () => {} }) {
    let latest = null; // the row not yet written
    let next = null; // the revision of an update that has no answer yet; kept until one comes
    let stopped = false;
    let chain = Promise.resolve();

    // 'saved', 'gone' or 'changed'
    async function write(row) {
        if (!revision) {
            try {
                await repository.insert({ ...row, id, user_id: owner, revision: id }); // the first revision is the id
                revision = id;
                return 'saved';
            } catch (error) {
                if (error.code !== '23505') throw error;
                revision = id; // an earlier try did arrive: go on as an update
            }
        }
        for (;;) {
            next ??= crypto.randomUUID();
            const written = await repository.update(id, row.result, revision, next);
            const current = written ? next : await repository.revision(id);
            if (current !== next) return current ? 'changed' : 'gone';
            revision = next;
            next = null;
            if (written) return 'saved';
            // An earlier update did arrive although its answer was lost: write over our own.
        }
    }

    async function writeLatest() {
        const row = latest;
        if (!row || stopped) return;
        latest = null;
        onStatus('saving');
        try {
            const outcome = await write(row);
            if (stopped) return;
            if (outcome !== 'saved') stopped = true;
            onStatus(outcome);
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

// The page's repository. MockInquiries exists only where tests/mock-fetch.js was loaded (tests/ is not deployed).
const Inquiries = typeof MockInquiries !== 'undefined' ? MockInquiries : typeof Auth !== 'undefined' ? createInquiryRepository(Auth.request) : null;
