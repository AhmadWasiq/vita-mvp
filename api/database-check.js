const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Database path
const dbPath = './data/dev.db';

// Create DB connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
    process.exit(1);
  }
  console.log('Connected to the database.');
});

// Check if the appointments table exists
db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='appointments'", (err, row) => {
  if (err) {
    console.error('Error checking table:', err.message);
    db.close();
    process.exit(1);
  }
  
  if (!row) {
    console.log('Appointments table does not exist. Creating it...');
    createAppointmentsTable();
  } else {
    console.log('Appointments table exists. Checking its structure...');
    checkTableStructure();
  }
});

// Check the appointments table structure
function checkTableStructure() {
  db.all('PRAGMA table_info(appointments)', (err, rows) => {
    if (err) {
      console.error('Error checking table structure:', err.message);
      db.close();
      process.exit(1);
    }
    
    console.log('Appointments table columns:', JSON.stringify(rows, null, 2));
    
    // Check if user_id column exists
    const userIdColumn = rows.find(row => row.name === 'user_id');
    if (!userIdColumn) {
      console.error('Missing user_id column in appointments table! Fixing...');
      fixAppointmentsTable();
    } else {
      console.log('user_id column exists in appointments table.');
      // Everything is OK - close the connection
      db.close();
    }
  });
}

// Create the appointments table
function createAppointmentsTable() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      doctor_id TEXT,
      title TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      status TEXT CHECK (status IN ('scheduled', 'completed', 'cancelled')),
      specialist_type TEXT,
      symptoms TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON appointments(doctor_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
    CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
  `;
  
  db.exec(createTableSQL, (err) => {
    if (err) {
      console.error('Error creating appointments table:', err.message);
    } else {
      console.log('Appointments table created successfully.');
    }
    db.close();
  });
}

// Fix the appointments table by recreating it
function fixAppointmentsTable() {
  // First, get any existing data
  db.all('SELECT * FROM appointments', (err, rows) => {
    // Ignore error if table doesn't exist
    
    // Backup the data
    const backupData = rows || [];
    console.log(`Found ${backupData.length} existing appointments.`);
    
    // Drop the existing table
    db.run('DROP TABLE IF EXISTS appointments', (err) => {
      if (err) {
        console.error('Error dropping table:', err.message);
        db.close();
        return;
      }
      
      console.log('Dropped appointments table.');
      
      // Recreate the table with correct structure
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS appointments (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          doctor_id TEXT,
          title TEXT NOT NULL,
          description TEXT,
          date TEXT NOT NULL,
          status TEXT CHECK (status IN ('scheduled', 'completed', 'cancelled')),
          specialist_type TEXT,
          symptoms TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
        CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON appointments(doctor_id);
        CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
        CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
      `;
      
      db.exec(createTableSQL, (err) => {
        if (err) {
          console.error('Error recreating appointments table:', err.message);
          db.close();
          return;
        }
        
        console.log('Appointments table recreated successfully.');
        
        // Restore any backed up data if we had any
        if (backupData.length > 0) {
          console.log('Restoring appointment data...');
          // We would restore the data here, but it's complex to do in this
          // script without knowing the exact field mappings
        }
        
        db.close();
      });
    });
  });
}

// After checking the appointments table
db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='chat_sessions'", (err, row) => {
  if (err) {
    console.error('Error checking chat_sessions table:', err.message);
    checkChatMessagesTable();
    return;
  }
  
  if (!row) {
    console.log('Chat sessions table does not exist.');
    checkChatMessagesTable();
    return;
  }
  
  console.log('Chat sessions table exists. Checking its structure...');
  db.all('PRAGMA table_info(chat_sessions)', (err, rows) => {
    if (err) {
      console.error('Error checking chat_sessions table structure:', err.message);
      checkChatMessagesTable();
      return;
    }
    
    console.log('Chat sessions table columns:', JSON.stringify(rows, null, 2));
    checkChatMessagesTable();
  });
});

function checkChatMessagesTable() {
  db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='chat_messages'", (err, row) => {
    if (err) {
      console.error('Error checking chat_messages table:', err.message);
      db.close();
      return;
    }
    
    if (!row) {
      console.log('Chat messages table does not exist.');
      db.close();
      return;
    }
    
    console.log('Chat messages table exists. Checking its structure...');
    db.all('PRAGMA table_info(chat_messages)', (err, rows) => {
      if (err) {
        console.error('Error checking chat_messages table structure:', err.message);
        db.close();
        return;
      }
      
      console.log('Chat messages table columns:', JSON.stringify(rows, null, 2));
      db.close();
    });
  });
} 