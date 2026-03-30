import { Pool } from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { Database } from 'sqlite3';

// Load environment variables
dotenv.config();

// Database type from environment
const dbType = process.env.DB_TYPE || 'sqlite';

// Initialize database connection
let db: any;

if (dbType === 'sqlite') {
  // Updated SQLite configuration - use the db.sqlite in the root directory
  const dbPath = process.env.DB_PATH || path.join(__dirname, '../../db.sqlite');
  console.log('Using SQLite database at:', dbPath);
  
  // Create SQLite database
  db = new Database(dbPath, (err) => {
    if (err) {
      console.error('Error connecting to SQLite database', err.message);
    } else {
      console.log('Connected to SQLite database');
    }
  });
  
  // Initialize schema if needed
  const schemaPath = path.join(__dirname, 'schema.sqlite.sql');
  if (fs.existsSync(schemaPath)) {
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSQL, (err: Error | null) => {
      if (err) {
        console.error('Error initializing SQLite schema', err.message);
      } else {
        console.log('SQLite schema initialized');
      }
    });
  } else {
    console.log('SQLite schema initialization skipped - using existing database');
  }
} else {
  // PostgreSQL configuration
  db = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'healthcare_app',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  // Test PostgreSQL connection
  db.connect((err: Error, client: any, release: () => void) => {
    if (err) {
      return console.error('Error acquiring client', err.stack);
    }
    if (client) {
      client.query('SELECT NOW()', (err: Error, result: any) => {
        release();
        if (err) {
          return console.error('Error executing query', err.stack);
        }
        console.log('Connected to PostgreSQL database');
      });
    }
  });
}

export default db; 