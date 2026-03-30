import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Database type from environment
const dbType = process.env.DB_TYPE || 'postgres';
const isSQLite = dbType === 'sqlite';

export interface ChatSession {
  id: string;
  patientId: string;
  title: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatSessionId: string;
  messageText: string;
  senderType: 'user' | 'ai';
  createdAt: string;
  metadata?: any;
}

class ChatModel {
  /**
   * Executes SQLite queries with Promise interface
   */
  private executeQuery(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      if (isSQLite) {
        // SQLite implementation
        db.all(sql, params, (err: Error | null, rows: any[]) => {
          if (err) return reject(err);
          resolve({ rows });
        });
      } else {
        // PostgreSQL implementation
        db.query(sql, params)
          .then(resolve)
          .catch(reject);
      }
    });
  }

  /**
   * Executes SQLite run command with Promise interface
   */
  private executeRun(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      if (isSQLite) {
        // SQLite implementation
        db.run(sql, params, function(this: any, err: Error | null) {
          if (err) return reject(err);
          resolve({ rows: [{ id: this.lastID }] });
        });
      } else {
        // PostgreSQL implementation
        db.query(sql, params)
          .then(resolve)
          .catch(reject);
      }
    });
  }

  /**
   * Create a new chat session
   */
  async createSession(patientId: string, title: string, customId?: string): Promise<ChatSession> {
    const id = customId || uuidv4();
    const now = new Date().toISOString();
    
    const sql = `
      INSERT INTO chat_sessions (id, patient_id, title, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    const params = [id, patientId, title, 'active', now, now];
    
    if (!isSQLite) {
      // Replace '?' with '$1', '$2', etc. for PostgreSQL
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      await db.query(pgSql, params);
      const result = await db.query('SELECT * FROM chat_sessions WHERE id = $1', [id]);
      
      return {
        id: result.rows[0].id,
        patientId: result.rows[0].patient_id,
        title: result.rows[0].title,
        status: result.rows[0].status,
        createdAt: result.rows[0].created_at,
        updatedAt: result.rows[0].updated_at
      };
    } else {
      // SQLite implementation
      await new Promise<void>((resolve, reject) => {
        db.run(sql, params, (err: Error | null) => {
          if (err) return reject(err);
          resolve();
        });
      });
      
      const result = await new Promise<any>((resolve, reject) => {
        db.get('SELECT * FROM chat_sessions WHERE id = ?', [id], (err: Error | null, row: any) => {
          if (err) return reject(err);
          resolve(row);
        });
      });
      
      return {
        id: result.id,
        patientId: result.patient_id,
        title: result.title,
        status: result.status,
        createdAt: result.created_at,
        updatedAt: result.updated_at
      };
    }
  }
  
  /**
   * Get all chat sessions for a user
   */
  async getSessionsByUserId(patientId: string): Promise<ChatSession[]> {
    const sql = `
      SELECT * FROM chat_sessions
      WHERE patient_id = ?
      ORDER BY updated_at DESC
    `;
    
    if (!isSQLite) {
      // PostgreSQL implementation
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      const result = await db.query(pgSql, [patientId]);
      
      return result.rows.map(row => ({
        id: row.id,
        patientId: row.patient_id,
        title: row.title,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    } else {
      // SQLite implementation
      const rows = await new Promise<any[]>((resolve, reject) => {
        db.all(sql, [patientId], (err: Error | null, rows: any[]) => {
          if (err) return reject(err);
          resolve(rows);
        });
      });
      
      return rows.map(row => ({
        id: row.id,
        patientId: row.patient_id,
        title: row.title,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    }
  }
  
  /**
   * Get a chat session by ID
   */
  async getSessionById(sessionId: string): Promise<ChatSession | null> {
    const sql = `
      SELECT * FROM chat_sessions
      WHERE id = ?
    `;
    
    if (!isSQLite) {
      // PostgreSQL implementation
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      const result = await db.query(pgSql, [sessionId]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return {
        id: result.rows[0].id,
        patientId: result.rows[0].patient_id,
        title: result.rows[0].title,
        status: result.rows[0].status,
        createdAt: result.rows[0].created_at,
        updatedAt: result.rows[0].updated_at
      };
    } else {
      // SQLite implementation
      const row = await new Promise<any>((resolve, reject) => {
        db.get(sql, [sessionId], (err: Error | null, row: any) => {
          if (err) return reject(err);
          resolve(row);
        });
      });
      
      if (!row) {
        return null;
      }
      
      return {
        id: row.id,
        patientId: row.patient_id,
        title: row.title,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    }
  }
  
  /**
   * Update a chat session's last update time
   */
  async updateSessionLastUpdateTime(sessionId: string): Promise<void> {
    const sql = `
      UPDATE chat_sessions
      SET updated_at = ?
      WHERE id = ?
    `;
    
    const now = new Date().toISOString();
    
    if (!isSQLite) {
      // PostgreSQL implementation
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      await db.query(pgSql, [now, sessionId]);
    } else {
      // SQLite implementation
      await new Promise<void>((resolve, reject) => {
        db.run(sql, [now, sessionId], (err: Error | null) => {
          if (err) return reject(err);
          resolve();
        });
      });
    }
  }
  
  /**
   * Save a message to the database
   */
  async saveMessage(message: {
    chatSessionId: string, 
    content: string, 
    sender: 'user' | 'ai',
    createdAt: string,
    metadata?: any
  }): Promise<ChatMessage> {
    const id = uuidv4();
    
    // Convert sender to senderType
    const senderType = message.sender;
    const messageText = message.content;
    
    const sql = `
      INSERT INTO chat_messages (id, chat_session_id, sender_type, message_text, created_at)
      VALUES (?, ?, ?, ?, ?)
    `;
    
    const params = [
      id, 
      message.chatSessionId, 
      senderType, 
      messageText, 
      message.createdAt
    ];
    
    if (!isSQLite) {
      // PostgreSQL implementation
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      await db.query(pgSql, params);
      const result = await db.query('SELECT * FROM chat_messages WHERE id = $1', [id]);
      
      // Update the session's last update time
      await this.updateSessionLastUpdateTime(message.chatSessionId);
      
      return {
        id: result.rows[0].id,
        chatSessionId: result.rows[0].chat_session_id,
        messageText: result.rows[0].message_text,
        senderType: result.rows[0].sender_type,
        createdAt: result.rows[0].created_at,
        metadata: message.metadata
      };
    } else {
      // SQLite implementation
      await new Promise<void>((resolve, reject) => {
        db.run(sql, params, (err: Error | null) => {
          if (err) return reject(err);
          resolve();
        });
      });
      
      const row = await new Promise<any>((resolve, reject) => {
        db.get('SELECT * FROM chat_messages WHERE id = ?', [id], (err: Error | null, row: any) => {
          if (err) return reject(err);
          resolve(row);
        });
      });
      
      // Update the session's last update time
      await this.updateSessionLastUpdateTime(message.chatSessionId);
      
      return {
        id: row.id,
        chatSessionId: row.chat_session_id,
        messageText: row.message_text,
        senderType: row.sender_type,
        createdAt: row.created_at,
        metadata: message.metadata
      };
    }
  }
  
  /**
   * Get messages for a chat session
   */
  async getMessagesBySessionId(sessionId: string): Promise<ChatMessage[]> {
    const sql = `
      SELECT * FROM chat_messages
      WHERE chat_session_id = ?
      ORDER BY created_at ASC
    `;
    
    if (!isSQLite) {
      // PostgreSQL implementation
      const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
      const result = await db.query(pgSql, [sessionId]);
      
      return result.rows.map(row => ({
        id: row.id,
        chatSessionId: row.chat_session_id,
        messageText: row.message_text,
        senderType: row.sender_type,
        createdAt: row.created_at
      }));
    } else {
      // SQLite implementation
      const rows = await new Promise<any[]>((resolve, reject) => {
        db.all(sql, [sessionId], (err: Error | null, rows: any[]) => {
          if (err) return reject(err);
          resolve(rows);
        });
      });
      
      return rows.map(row => ({
        id: row.id,
        chatSessionId: row.chat_session_id,
        messageText: row.message_text,
        senderType: row.sender_type,
        createdAt: row.created_at
      }));
    }
  }
}

export default new ChatModel(); 