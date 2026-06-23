import pkg from 'node-sql-parser'
const { Parser } = pkg

const ALLOWED_TABLES = new Set(['players', 'rankings', 'matches', 'matches_doubles'])
const MAX_LIMIT = 200
const DIALECT = 'postgresql'

export class SqlGuardError extends Error {}

const parser = new Parser()

// node-sql-parser's TS types don't expose `_next`/`parentheses_symbol` (used
// for UNION/INTERSECT/EXCEPT chains) or a narrowed `limit` shape — this is a
// minimal structural type for the fields guardSql actually reads/writes.
interface SelectNode {
  type: string
  limit?: { seperator?: string; value: { type: string; value: unknown }[] } | null
  _next?: SelectNode | null
  parentheses_symbol?: boolean
}

/** Walks the `_next` linked list node-sql-parser uses for UNION/INTERSECT/EXCEPT chains. */
function branchChain(stmt: SelectNode): SelectNode[] {
  const chain: SelectNode[] = []
  let node: SelectNode | null | undefined = stmt
  while (node) {
    chain.push(node)
    node = node._next
  }
  return chain
}

/**
 * Validates LLM-generated SQL is a single, schema-scoped SELECT (optionally a
 * UNION/INTERSECT/EXCEPT of several) and returns it with LIMIT
 * injected/capped per branch. Throws SqlGuardError on anything else
 * (multiple statements, non-SELECT, unknown tables, oversized LIMIT).
 */
export function guardSql(sql: string): string {
  let ast: ReturnType<InstanceType<typeof Parser>['astify']>
  try {
    ast = parser.astify(sql, { database: DIALECT })
  } catch (err) {
    throw new SqlGuardError(`SQL failed to parse: ${(err as Error).message}`)
  }

  const statements = Array.isArray(ast) ? ast : [ast]
  if (statements.length !== 1) {
    throw new SqlGuardError('Only a single SQL statement is allowed')
  }

  const stmt = statements[0] as SelectNode
  if (stmt.type !== 'select') {
    throw new SqlGuardError(`Only SELECT statements are allowed, got: ${stmt.type}`)
  }

  let tables: string[]
  try {
    tables = parser.tableList(sql, { database: DIALECT })
  } catch (err) {
    throw new SqlGuardError(`Could not determine referenced tables: ${(err as Error).message}`)
  }
  for (const ref of tables) {
    const tableName = ref.split('::').pop()
    if (!tableName || !ALLOWED_TABLES.has(tableName)) {
      throw new SqlGuardError(`Query references a table outside the allowed set: ${tableName}`)
    }
  }

  const chain = branchChain(stmt)
  for (const branch of chain) {
    if (branch.type !== 'select') {
      throw new SqlGuardError(`Only SELECT statements are allowed, got: ${branch.type}`)
    }

    const limitValues = branch.limit?.value ?? []
    if (limitValues.length > 0) {
      const declared = limitValues[0]?.value
      if (typeof declared === 'number' && declared > MAX_LIMIT) {
        throw new SqlGuardError(`LIMIT ${declared} exceeds the max of ${MAX_LIMIT}`)
      }
    } else {
      branch.limit = { seperator: '', value: [{ type: 'number', value: MAX_LIMIT }] }
    }
  }

  // Postgres requires each UNION/INTERSECT/EXCEPT branch to be parenthesized
  // if it has its own ORDER BY/LIMIT — LLMs frequently omit this and produce
  // "syntax error at or near UNION". Force it rather than relying on the
  // model to get it right.
  if (chain.length > 1) {
    for (const branch of chain) branch.parentheses_symbol = true
  }

  return parser.sqlify(ast, { database: DIALECT })
}
