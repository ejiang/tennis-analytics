# Rankings — latest, default limit
GET http://localhost:3333/rankings
HTTP 200
[Asserts]
jsonpath "$.ranking_date" isInteger
jsonpath "$.rankings" isCollection
jsonpath "$.rankings[0].rank" == 1
jsonpath "$.limit" == 100
jsonpath "$.offset" == 0

# Rankings — custom limit and offset
GET http://localhost:3333/rankings?limit=5&offset=10
HTTP 200
[Asserts]
jsonpath "$.limit" == 5
jsonpath "$.offset" == 10
jsonpath "$.rankings" count == 5
jsonpath "$.rankings[0].rank" == 11

# Rankings — specific historical date
GET http://localhost:3333/rankings?date=20000110&limit=3
HTTP 200
[Asserts]
jsonpath "$.ranking_date" == 20000110
jsonpath "$.rankings[0].rank" == 1

# Player — Novak Djokovic
GET http://localhost:3333/players/104925
HTTP 200
[Asserts]
jsonpath "$.player_id" == 104925
jsonpath "$.name_first" == "Novak"
jsonpath "$.name_last" == "Djokovic"
jsonpath "$.ioc" == "SRB"
jsonpath "$.rank" isInteger
jsonpath "$.rank_points" isInteger
jsonpath "$.ranking_date" isInteger

# Player — not found
GET http://localhost:3333/players/999999999
HTTP 404
[Asserts]
jsonpath "$.error" == "Player not found"

# Player matches — default pagination
GET http://localhost:3333/players/104925/matches
HTTP 200
[Asserts]
jsonpath "$.player_id" == 104925
jsonpath "$.matches" isCollection
jsonpath "$.matches[0].winner_id" isInteger
jsonpath "$.matches[0].loser_id" isInteger
jsonpath "$.limit" == 20
jsonpath "$.offset" == 0

# Player matches — paginated
GET http://localhost:3333/players/104925/matches?limit=5&offset=5
HTTP 200
[Asserts]
jsonpath "$.matches" count == 5
jsonpath "$.limit" == 5
jsonpath "$.offset" == 5

# Player matches — invalid player
GET http://localhost:3333/players/999999999/matches
HTTP 404

# Matches — no filters (default)
GET http://localhost:3333/matches
HTTP 200
[Asserts]
jsonpath "$.matches" isCollection
jsonpath "$.limit" == 50
jsonpath "$.offset" == 0

# Matches — filter by surface
GET http://localhost:3333/matches?surface=Clay&limit=5
HTTP 200
[Asserts]
jsonpath "$.matches" count == 5
jsonpath "$.matches[0].surface" == "Clay"
jsonpath "$.matches[1].surface" == "Clay"

# Matches — filter by Grand Slam level
GET http://localhost:3333/matches?tourney_level=G&limit=3
HTTP 200
[Asserts]
jsonpath "$.matches[0].tourney_level" == "G"

# Matches — filter by year
GET http://localhost:3333/matches?year=2023&limit=5
HTTP 200
[Asserts]
jsonpath "$.matches[0].tourney_date" >= 20230101
jsonpath "$.matches[0].tourney_date" <= 20231231

# Matches — combined filters (Roland Garros 2023)
GET http://localhost:3333/matches?surface=Clay&tourney_level=G&year=2023&limit=5
HTTP 200
[Asserts]
jsonpath "$.matches" isCollection
jsonpath "$.matches[0].surface" == "Clay"
jsonpath "$.matches[0].tourney_level" == "G"
jsonpath "$.filters.year" == "2023"

# Matches — filter by match type
GET http://localhost:3333/matches?match_type=futures&limit=3
HTTP 200
[Asserts]
jsonpath "$.matches[0].match_type" == "futures"

# Matches — invalid surface
GET http://localhost:3333/matches?surface=Dirt
HTTP 400
[Asserts]
jsonpath "$.error" exists

# Matches — invalid tourney_level
GET http://localhost:3333/matches?tourney_level=Z
HTTP 400
[Asserts]
jsonpath "$.error" exists

# Matches — invalid match_type
GET http://localhost:3333/matches?match_type=exhibition
HTTP 400
[Asserts]
jsonpath "$.error" exists
