const { db } = await import('./db_pg.js') /*process.env.DATABASE_URL
  ? await import('./db_pg.js')
  : await import('./db.js')*/

export { db }
