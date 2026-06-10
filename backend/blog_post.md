# Building a Tennis Data Browser: A Frontend Dev's Backend Education

I wanted to build something real to learn backend development properly. Not a todo app, not a contrived tutorial — something with enough data that decisions actually matter. I landed on the ATP tennis dataset: 50 years of rankings, nearly a million matches, 66,000 players. Here's what I learned.

## The Stack

- **Python** — CSV loading scripts into the database
- **Fastify** — REST API backend (port 3333)
- **better-sqlite3 / pg** — dual database support (more on this)
- **Next.js 16** — frontend with server components
- **shadcn/ui + Tailwind v4** — UI components

The app has four pages: Rankings (with year and country filters), Players (search), Matches (head-to-head), and Doubles.

## Starting With SQLite

The dataset is four CSV files totalling around 500MB of raw data. The first decision was the database. SQLite was the obvious starting point — no server to run, a single file, dead simple to load data into.

```python
conn = sqlite3.connect('tennis_atp.db')
conn.execute("PRAGMA journal_mode=WAL")
conn.execute("PRAGMA synchronous=NORMAL")
```

WAL mode is important. Without it, SQLite takes a write lock for every transaction, which matters even for a read-heavy app during the initial load.

Loading 3.4 million ranking rows and 986k match rows took a few minutes with Python's `executemany`. The result: a 400MB SQLite file that mostly worked fine.

## The Index Lesson

Early on, queries were slow — sometimes 5 seconds on the rankings page when filtering by country. The instinct was "SQLite must be the bottleneck." It wasn't.

`EXPLAIN QUERY PLAN` told the real story:

```
USE TEMP B-TREE FOR ORDER BY
```

The rankings table had an index on `ranking_date`, but not a composite index on `(ranking_date, rank)`. Every query for a given date was fetching the right rows, then sorting them in a temporary B-tree before returning. Adding the composite index eliminated that sort entirely.

```sql
CREATE INDEX idx_rankings_date_rank ON rankings (ranking_date, rank);
```

The lesson: **missing indexes hurt more than the wrong database engine**. Switching to Postgres with the same indexes would have been the same speed.

## The PRQL Experiment

`better-sqlite3` uses named parameters (`$id`, `$ioc`). Since SQL strings in JavaScript have no IDE support by default, I added [PRQL](https://prql-lang.org/) — a pipelined query language that compiles to SQL — with the idea of getting cleaner query syntax.

```prql
from players
filter player_id == $id
select {player_id, name_first, name_last, ioc}
```

It didn't work out. Within a few queries I hit a wall: `rank` is a reserved PRQL window function, which clashed with the actual `rank` column in the rankings table. PRQL's `take` only accepts literal integers, not variables — so pagination required appending raw `LIMIT $n` strings to compiled PRQL output. Multi-line boolean expressions caused parse errors.

I ended up adding `const sql = String.raw` as a no-op tag just to write plain SQL in the same file with syntax highlighting. Today only one query still uses PRQL. It was a productive experiment in knowing what not to use.

## Migrating to Postgres

At 500MB, queries that worked fine in SQLite started feeling slow under real use. The rankings table has 3.4 million rows. Complex joins and aggregations across that at request time add up.

The migration required solving two distinct problems.

**First: different parameter styles.** SQLite uses named params (`$ioc`), Postgres uses positional (`$1, $2, $3`). There's no abstraction that cleanly bridges this. The solution was two separate database modules — `db.js` for SQLite, `db_pg.js` for Postgres — both exporting the same async interface:

```js
// database.js — switches at startup based on env var
const { db } = process.env.DATABASE_URL
  ? await import('./db_pg.js')
  : await import('./db.js')

export { db }
```

SQLite's synchronous `better-sqlite3` API gets wrapped in `Promise.resolve()` to match. Route handlers just use `await db.getRankings(...)` and don't know which database is underneath.

**Second: the nullable filter pattern.** Both databases need to handle optional query params:

```sql
-- SQLite
AND ($ioc IS NULL OR p.ioc = $ioc)

-- Postgres (explicit cast needed for type inference)
AND ($2::text IS NULL OR p.ioc = $2)
```

Passing `null` for an unset filter works cleanly in both. No query rewriting per filter combination, no dynamic SQL construction.

Postgres is measurably faster for this dataset. The main reasons aren't magic — it's the shared buffer pool keeping hot pages in memory across requests, and better statistics for the query planner. SQLite reads from the file on every query. At a few hundred megabytes, that difference compounds.

## pg_trgm and Text Search

Player name search used `ILIKE '%federer%'` — a leading wildcard that no standard index can accelerate. In SQLite this means a full 66k-row scan every time.

Postgres has `pg_trgm`, an extension that breaks strings into trigrams and indexes them. Adding it required no query changes:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_players_name_trgm ON players
  USING GIN ((name_first || ' ' || name_last) gin_trgm_ops);
```

The same `ILIKE '%federer%'` query now hits the trigram index. Same results, 0.3ms instead of a full scan. SQLite has no equivalent.

## Window Functions: Rank Movement

The first real window function feature: showing rank movement (↑3, ↓1, —) on the rankings page. This required the current rank and the previous week's rank for each player in one query.

```sql
SELECT r.rank,
       prev.rank AS prev_rank
FROM rankings r
LEFT JOIN rankings prev
  ON prev.player_id = r.player_id
  AND prev.ranking_date = $prev_date
WHERE r.ranking_date = $current_date
```

This is a self-join, but it illustrates the pattern. `LAG(rank) OVER (PARTITION BY player_id ORDER BY ranking_date)` would express the same intent more cleanly for batch analysis — scanning the whole table once instead of joining it to itself.

The deeper insight: window functions don't change which rows are returned. They add calculations across a set of related rows. This makes them ideal for any "current vs previous" or "running total" query, which in a sports dataset is almost everything interesting — streaks, form, head-to-head tallies over time.

## Architecture Reflections

**Server components for data fetching, client components for interaction.** Next.js server components fetch data on the server at request time. Filter controls (selects, comboboxes) are client components that push URL params, triggering a new server render. This keeps client JavaScript small and avoids client-side fetch waterfalls for initial page loads.

**Downshift over cmdk for comboboxes.** The country filter needed a typeable dropdown. `cmdk` (the shadcn default) works well for static lists but doesn't handle async typeahead or custom filtering well. Downshift's `useCombobox` hook gives full control — input state, dropdown open/close, keyboard navigation, accessible ARIA attributes — without prescribing the render.

**The dual database abstraction is worth it.** Having both SQLite (zero config, fast local iteration) and Postgres (production performance) behind the same interface means development stays frictionless and production stays correct. The cost is maintaining two query files with different param styles. Worth it.

**ORMs would have hurt here.** The queries in this app are specific enough — nullable filter patterns, self-joins, window functions, multi-index OR conditions — that an ORM would have pushed me to raw SQL for most of them anyway. Plain SQL with a no-op template tag for IDE highlighting is the right level of abstraction for a read-heavy analytics app.

## What I'd Do Differently

**Skip PRQL.** The friction it added in the first week slowed everything down. For a project where you're already comfortable with SQL, a no-op template tag for IDE syntax highlighting is all you need.

**Add indexes before loading data.** Creating indexes on 3.4 million rows after load is slower than building them incrementally during insert. Define them upfront in the schema.

**Use `EXPLAIN QUERY PLAN` / `EXPLAIN ANALYZE` from the start.** Reading query plans is the single most useful habit for backend performance work. Not when things are slow — always, from the beginning, so you understand what you're building before it becomes a problem.

## Takeaways

The biggest surprise was how much the database engine matters less than what you do with it. The right indexes on SQLite outperform a poorly indexed Postgres. Understanding what `EXPLAIN` tells you is more valuable than knowing which database to pick.

The other surprise: SQL is more expressive than I expected coming from a frontend background. The nullable filter pattern handles optional query params without application-level branching. Self-joins compute deltas without extra round-trips. Window functions add analytics that would otherwise require multiple queries and client-side aggregation.

For a frontend developer learning backend, a real dataset with real performance characteristics is the fastest path. Abstract examples don't teach you when an index matters. Half a gigabyte of tennis data does.
