import { type MongooseAdapter, mongooseAdapter } from '@payloadcms/db-mongodb'

type Adapter = ReturnType<typeof mongooseAdapter>

/**
 * MongoDB starts a transaction with its first command, and refuses others that arrive before it.
 * Payload checks all linked items of a new item at once, so a good choice was sometimes refused as
 * "invalid". One small read here makes sure the first command is alone.
 */
export const database = (url: string): Adapter => {
  // Without ensureIndexes, the first save on a new database can fail while indexes are being built.
  const adapter = mongooseAdapter({ url, ensureIndexes: true })
  return {
    ...adapter,
    init: (args) => {
      const db = adapter.init(args) as MongooseAdapter
      const begin = db.beginTransaction
      db.beginTransaction = async (options) => {
        const id = await begin.call(db, options)
        if (id) {
          const session = db.sessions[id]
          try {
            await db.connection.collection('payload-migrations').findOne({}, { session })
          } catch (error) {
            await db.rollbackTransaction(id)
            throw error
          }
        }
        return id
      }
      return db
    },
  }
}
