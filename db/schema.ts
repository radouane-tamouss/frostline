import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const results = sqliteTable('results',{
 course:text('course').notNull(),
 nickname:text('nickname').notNull(),
 time:integer('time').notNull(),
 run:text('run').notNull()
}, table=>[primaryKey({columns:[table.course,table.nickname]})])
