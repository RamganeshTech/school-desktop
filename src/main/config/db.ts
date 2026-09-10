

// src/main/config/db.ts
import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'
import fs  from 'fs';

// app.setPath('userData', path.join(app.getPath('appData'), 'DailyGradesOffline'))


const userDataPath = path.join(app.getPath('appData'), 'DailyGradesOffline')

// Electron only auto-creates the DEFAULT userData folder, not custom ones — so create it ourselves
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true })
}

app.setPath('userData', userDataPath)



const dbPath = path.join(app.getPath('userData'), 'dailygrades-offline.db')
export const db: Database.Database = new Database(dbPath)

// Crucial PRAGMAs for performance and data integrity

db.pragma('journal_mode = WAL')  
//  we have used "WAL" it means write ahead logging which means the write will happen in seperate file so the read wont be gettin disturbed and later the db will silently merge them without blocking
// its liek Multi-user traffic helper, People can read and write at the exact same time without blocking each other.
// Default behavior: If one query is writing data, nobody else can even read.
// WAL fix: People can read and write at the exact same time without blocking each other.
db.pragma('foreign_keys = ON') 
// it wont allow you to create the data if it rely on something liek , if the class is deleted it wont allow you to create the section  , 
// but if it not there then it will allow you to create sectin if the class is not there 
// default behavious if this is not ien not here You could create a Section attached to a deleted Class, and SQLite wouldn't care.

db.pragma('busy_timeout = 5000')   // add this — prevents "database is locked" crashes if two operations overlap
// Default behavior: If the file is busy for 1 millisecond, your app immediately crashes with an error.
// Timeout fix: If the database is busy, wait nicely in line for up to 5 seconds before throwing an error.