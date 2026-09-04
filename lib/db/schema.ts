import { boolean, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const operations = pgTable('operations', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  module: text('module').notNull(),
  action: text('action').notNull(),
  target: text('target'),
  status: text('status').notNull(),
  requestId: text('requestId').notNull(),
  result: jsonb('result'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const targets = pgTable('targets', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  value: text('value').notNull(),
  kind: text('kind').notNull(),
  authorized: boolean('authorized').notNull().default(false),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const cases = pgTable('cases', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  title: text('title').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const evidence = pgTable('evidence', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  caseId: text('caseId'),
  title: text('title').notNull(),
  kind: text('kind').notNull(),
  sha256: text('sha256').notNull(),
  sourceUrl: text('sourceUrl'),
  collectedAt: timestamp('collectedAt').notNull().defaultNow(),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})
