import sqlite3 from 'sqlite3';

const db = new sqlite3.Database('db.sqlite', (err) => {
  if (err) {
    console.error('Error connecting to database:', err);
    process.exit(1);
  }
  console.log('Connected to SQLite database');
});

export default db; 