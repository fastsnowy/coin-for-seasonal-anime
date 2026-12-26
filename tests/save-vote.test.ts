import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const directory = new URL("../supabase/migrations/", import.meta.url);
const db = new PGlite();
const season = "2027-winter";

before(async () => {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
  `);
  for (const file of (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, directory), "utf8"));
  }
});

after(() => db.close());

async function createUser() {
  const id = crypto.randomUUID();
  await db.exec(`RESET ROLE; INSERT INTO auth.users VALUES ('${id}');`);
  return id;
}

const actAs = (userId: string) =>
  db.exec(`RESET ROLE; SELECT set_config('request.jwt.claim.sub', '${userId}', false); SET ROLE authenticated;`);

for (const env of ["prod", "dev"]) {
  const save = async (items: [number, number][], voteId: string | null = null, target = season) => {
    const payload = items.map(([annict_id, coin_value]) => ({ annict_id, coin_value }));
    const { rows } = await db.query<{ id: string }>(`SELECT public.save_vote_${env}($1, $2::jsonb, $3) AS id`, [
      target, JSON.stringify(payload), voteId,
    ]);
    return rows[0].id;
  };
  const publicVote = async (id: string) =>
    (await db.query<{ annict_id: number; coin_value: number }>(
      `SELECT annict_id, coin_value FROM public_coins_${env} WHERE created_id = $1 ORDER BY annict_id`, [id],
    )).rows.map((row) => [row.annict_id, row.coin_value]);
  const castOldVote = async (userId: string, items: [number, number][], createdAt: string) => {
    const id = crypto.randomUUID();
    await db.exec("RESET ROLE");
    for (const [annictId, coins] of items) {
      await db.exec(`INSERT INTO coins_${env} (annict_id, coin_value, season, created_id, delete_id, user_id, created_at)
        VALUES (${annictId}, ${coins}, '${season}', '${id}', 'x', '${userId}', '${createdAt}')`);
    }
    return id;
  };

  test(`${env}: updating a vote keeps its result ID and replaces its contents`, async () => {
    await actAs(await createUser());
    const id = await save([[1, 10], [2, 20]]);
    assert.equal(await save([[2, 50], [3, 30]], id), id);
    assert.deepEqual(await publicVote(id), [[2, 50], [3, 30]]);
  });

  test(`${env}: a second vote in the season is rejected unless it updates the current one`, async () => {
    await actAs(await createUser());
    const id = await save([[1, 10]]);
    await assert.rejects(save([[1, 100]]), { code: "PT409" });
    await assert.rejects(save([[1, 100]], crypto.randomUUID()), { code: "PT409" });
    assert.deepEqual(await publicVote(id), [[1, 10]]);
    assert.notEqual(await save([[1, 10]], null, "2027-spring"), id);
  });

  test(`${env}: a deleted vote allows a new one in the same season`, async () => {
    await actAs(await createUser());
    const id = await save([[1, 10]]);
    await db.exec(`UPDATE coins_${env} SET deleted_at = now() WHERE created_id = '${id}'`);
    await assert.rejects(save([[1, 20]], id), { code: "PT409" });
    const next = await save([[1, 20]]);
    assert.notEqual(next, id);
    assert.deepEqual(await publicVote(id), []);
    assert.deepEqual(await publicVote(next), [[1, 20]]);
  });

  test(`${env}: votes cast before the rule stay until the voter saves again`, async () => {
    const user = await createUser();
    const other = await createUser();
    const oldest = await castOldVote(user, [[1, 10], [2, 20]], "2026-12-01");
    const latest = await castOldVote(user, [[1, 40]], "2026-12-02");
    const othersVote = await castOldVote(other, [[1, 70]], "2026-12-03");
    assert.deepEqual(await publicVote(oldest), [[1, 10], [2, 20]]);

    await actAs(user);
    assert.equal(await save([[1, 40], [2, 20]], latest), latest);
    assert.deepEqual(await publicVote(oldest), []);
    assert.deepEqual(await publicVote(latest), [[1, 40], [2, 20]]);
    assert.deepEqual(await publicVote(othersVote), [[1, 70]]);
  });

  test(`${env}: invalid input or callers leave the existing vote unchanged`, async () => {
    const owner = await createUser();
    await actAs(owner);
    const id = await save([[1, 10]]);
    for (const items of [[], [[1, 0]], [[1, 101]], [[1, 10], [1, 20]], Array.from({ length: 501 }, (_, i) => [i + 1, 1])]) {
      await assert.rejects(save(items as [number, number][], id));
    }
    await assert.rejects(save([[1, 10]], null, "2027-fall"));
    await actAs(await createUser());
    await assert.rejects(save([[1, 99]], id), { code: "PT409" });
    await db.exec("SELECT set_config('request.jwt.claim.sub', '', false)");
    await assert.rejects(save([[1, 10]]), /Authentication required/);
    await db.exec("RESET ROLE; SET ROLE anon");
    await assert.rejects(save([[1, 10]]), /permission denied/);
    assert.deepEqual(await publicVote(id), [[1, 10]]);
  });
}
