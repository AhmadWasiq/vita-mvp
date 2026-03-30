import db from '../config/database';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Determine database type
const dbType = process.env.DB_TYPE || 'postgres';
const isSQLite = dbType === 'sqlite';

/**
 * User interface representing user data structure
 */
export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: 'patient' | 'doctor' | 'admin';
  phone_number?: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Execute database query based on database type
 */
const executeQuery = async (query: string, params: any[]): Promise<any> => {
  if (isSQLite) {
    // Convert PostgreSQL-style parameter placeholders ($1, $2) to SQLite-style (?)
    let sqliteQuery = query;
    
    // Replace $n with ? for SQLite
    for (let i = 1; i <= params.length; i++) {
      sqliteQuery = sqliteQuery.replace(new RegExp('\\$' + i + '\\b', 'g'), '?');
    }
    
    // Replace NOW() with datetime('now')
    sqliteQuery = sqliteQuery.replace(/NOW\(\)/g, "datetime('now')");
    
    // Execute SQLite query
    return new Promise((resolve, reject) => {
      if (sqliteQuery.trim().toLowerCase().startsWith('select')) {
        db.all(sqliteQuery, params, (err: Error | null, rows: any[]) => {
          if (err) reject(err);
          else resolve({ rows });
        });
      } else {
        db.run(sqliteQuery, params, function(this: { lastID: number }, err: Error | null) {
          if (err) reject(err);
          else {
            // For INSERT, get the inserted row
            if (sqliteQuery.trim().toLowerCase().startsWith('insert')) {
              const selectQuery = `SELECT * FROM users WHERE rowid = ?`;
              db.get(selectQuery, [this.lastID], (err: Error | null, row: any) => {
                if (err) reject(err);
                else resolve({ rows: [row] });
              });
            } else {
              // For UPDATE
              const id = params[params.length - 1];
              const selectQuery = `SELECT * FROM users WHERE id = ?`;
              db.get(selectQuery, [id], (err: Error | null, row: any) => {
                if (err) reject(err);
                else resolve({ rows: row ? [row] : [] });
              });
            }
          }
        });
      }
    });
  } else {
    // Execute PostgreSQL query
    return db.query(query, params);
  }
};

/**
 * User model for database operations
 */
class UserModel {
  /**
   * Create a new user
   */
  async create(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    role: 'patient' | 'doctor' | 'admin',
    phoneNumber?: string
  ): Promise<User> {
    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const query = `
      INSERT INTO users (
        email, password_hash, first_name, last_name, 
        role, phone_number, created_at, updated_at
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW()) 
      RETURNING *
    `;

    const values = [
      email,
      passwordHash,
      firstName,
      lastName,
      role,
      phoneNumber || null
    ];

    const result = await executeQuery(query, values);
    return result.rows[0];
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await executeQuery(query, [email]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await executeQuery(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  }

  /**
   * Update user
   */
  async update(id: string, userData: Partial<User>): Promise<User | null> {
    // Create SET clause dynamically based on provided fields
    const allowedFields = ['first_name', 'last_name', 'phone_number'];
    const setValues: string[] = [];
    const queryParams: any[] = [];
    let paramCount = 1;
    
    Object.keys(userData).forEach(key => {
      if (allowedFields.includes(key) && userData[key as keyof Partial<User>] !== undefined) {
        setValues.push(`${key} = $${paramCount}`);
        queryParams.push(userData[key as keyof Partial<User>]);
        paramCount++;
      }
    });
    
    // Add updated_at
    setValues.push(`updated_at = NOW()`);
    
    // If no fields to update, return user
    if (setValues.length === 1) {
      return this.findById(id);
    }
    
    const query = `
      UPDATE users 
      SET ${setValues.join(', ')} 
      WHERE id = $${paramCount} 
      RETURNING *
    `;
    
    queryParams.push(id);
    
    const result = await executeQuery(query, queryParams);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  }

  /**
   * Check if password is valid
   */
  async verifyPassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password_hash);
  }

  // Add a function to find users by role (e.g., 'doctor', 'patient')
  async findByRole(role: string): Promise<User[]> {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM users WHERE role = ?',
        [role],
        (err, rows) => {
          if (err) {
            reject(err);
            return;
          }
          
          const users = rows.map((row: any) => ({
            id: row.id,
            email: row.email,
            firstName: row.first_name,
            lastName: row.last_name,
            role: row.role,
            phoneNumber: row.phone_number,
            createdAt: row.created_at,
            updatedAt: row.updated_at
          }));
          
          resolve(users);
        }
      );
    });
  }
}

export default new UserModel(); 