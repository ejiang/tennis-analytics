# Tennis ATP Backend

Fastify API serving historical ATP tennis data from SQLite. Data sourced from [JeffSackmann/tennis_atp](https://github.com/JeffSackmann/tennis_atp).

## Data

The database covers ATP professional tennis from 1968 to present across four tables:

| Table | Contents |
|---|---|
| `players` | 66,870 players — name, nationality, hand, date of birth, height |
| `rankings` | 3.4M weekly ranking snapshots from 1973 to present |
| `matches` | 986,677 singles matches — main tour, futures, qualifiers/challengers, amateur era |
| `matches_doubles` | 26,399 doubles matches (2000–2020) |

### Match types (`match_type`)

| Value | Description |
|---|---|
| `main` | ATP main tour events (1968–present) |
| `futures` | ITF Futures circuit (1991–present) |
| `qual_chall` | Qualifying draws and Challenger events (1978–present) |
| `amateur` | Amateur/pre-open era events (1877–1967) |

### Tournament levels (`tourney_level`)

| Code | Description |
|---|---|
| `G` | Grand Slams |
| `M` | Masters 1000s |
| `A` | Other tour-level events |
| `C` | Challengers |
| `S` | Satellites / ITFs |
| `F` | Tour Finals and season-ending events |
| `D` | Davis Cup |
| `E` | Exhibitions |

## Running

```bash
pnpm install
node index.js
# Server starts on http://localhost:3333
```

## Endpoints

### `GET /players/:id`

Returns a player's profile and their most recent ATP ranking.

**Example:** `GET /players/104925`

```json
{
  "player_id": 104925,
  "name_first": "Novak",
  "name_last": "Djokovic",
  "hand": "R",
  "dob": 19870522,
  "ioc": "SRB",
  "height": 188,
  "wikidata_id": "Q5812",
  "rank": 4,
  "rank_points": 4460,
  "ranking_date": 20260525
}
```

**Fields:**
- `hand` — `R` right, `L` left, `U` unknown
- `dob` — date of birth as `YYYYMMDD`
- `ioc` — 3-character country code
- `rank` / `rank_points` / `ranking_date` — most recent ranking entry, `null` if never ranked

---

### `GET /players/:id/matches`

Returns a player's match history, most recent first.

**Query params:**

| Param | Default | Max | Description |
|---|---|---|---|
| `limit` | `20` | `100` | Results per page |
| `offset` | `0` | — | Pagination offset |

**Example:** `GET /players/104925/matches?limit=2`

```json
{
  "player_id": 104925,
  "limit": 2,
  "offset": 0,
  "matches": [
    {
      "tourney_id": "2026-0416",
      "tourney_name": "Rome Masters",
      "surface": "Clay",
      "tourney_level": "M",
      "tourney_date": 20260506,
      "round": "R64",
      "score": "2-6 6-2 6-4",
      "minutes": 135,
      "best_of": 3,
      "match_type": "main",
      "winner_id": 209976,
      "winner_name": "Dino Prizmic",
      "winner_rank": 79,
      "loser_id": 104925,
      "loser_name": "Novak Djokovic",
      "loser_rank": 4
    }
  ]
}
```

---

### `GET /rankings`

Returns the ATP rankings for a given week, ordered by rank ascending.

**Query params:**

| Param | Default | Max | Description |
|---|---|---|---|
| `limit` | `100` | `500` | Results per page |
| `offset` | `0` | — | Pagination offset |
| `date` | latest | — | Ranking week as `YYYYMMDD` (must be an exact weekly date in the data) |

**Example:** `GET /rankings?limit=2`

```json
{
  "ranking_date": 20260525,
  "limit": 2,
  "offset": 0,
  "rankings": [
    { "ranking_date": 20260525, "rank": 1, "player_id": 206173, "points": 14750 },
    { "ranking_date": 20260525, "rank": 2, "player_id": 207989, "points": 11960 }
  ]
}
```

---

### `GET /matches`

Search matches with optional filters. Results ordered by `tourney_date` descending.

**Query params:**

| Param | Default | Max | Description |
|---|---|---|---|
| `limit` | `50` | `200` | Results per page |
| `offset` | `0` | — | Pagination offset |
| `surface` | — | — | `Hard`, `Clay`, `Grass`, `Carpet` |
| `tourney_level` | — | — | `G`, `M`, `A`, `C`, `S`, `F`, `D`, `E` |
| `match_type` | — | — | `main`, `futures`, `qual_chall`, `amateur` |
| `year` | — | — | 4-digit year, e.g. `2023` |

All filters are optional and combinable. Invalid values return `400`.

**Example:** `GET /matches?surface=Clay&tourney_level=G&year=2023&limit=2`

```json
{
  "limit": 2,
  "offset": 0,
  "filters": { "surface": "Clay", "tourney_level": "G", "year": "2023" },
  "matches": [
    {
      "tourney_id": "2023-520",
      "tourney_name": "Roland Garros",
      "surface": "Clay",
      "tourney_level": "G",
      "tourney_date": 20230529,
      "round": "R128",
      "score": "6-0 6-2 7-5",
      "minutes": 118,
      "best_of": 5,
      "match_type": "main",
      "winner_id": 207989,
      "winner_name": "Carlos Alcaraz",
      "winner_rank": 1,
      "loser_id": 207925,
      "loser_name": "Flavio Cobolli",
      "loser_rank": 159
    }
  ]
}
```

## Testing

Tests are written in [Hurl](https://hurl.dev). With the server running:

```bash
hurl --test api.hurl
```
