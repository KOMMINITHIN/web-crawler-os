import os
import sqlite3
import time

DB_PATH = 'crawler.db'

def reset_db():
    print(f"Resetting database at {DB_PATH}...")
    
    # Try to remove the file first
    if os.path.exists(DB_PATH):
        try:
            os.remove(DB_PATH)
            print("Database file deleted.")
        except PermissionError:
            print("Error: Cannot delete database file. It is being used by another process.")
            print("Attempting to clear tables instead...")
            try:
                conn = sqlite3.connect(DB_PATH)
                cursor = conn.cursor()
                cursor.execute("DELETE FROM crawled_urls")
                cursor.execute("DELETE FROM failed_urls")
                cursor.execute("DELETE FROM pending_urls")
                # Check if page_snapshots exists before deleting
                cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='page_snapshots'")
                if cursor.fetchone():
                    cursor.execute("DELETE FROM page_snapshots")
                
                cursor.execute("VACUUM")
                conn.commit()
                conn.close()
                print("Tables cleared and database vacuumed.")
            except Exception as e:
                print(f"Failed to clear tables: {e}")
                return

    # Re-initialize
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create tables
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS crawled_urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT UNIQUE,
        title TEXT,
        status_code INTEGER,
        crawl_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        content TEXT,
        content_hash TEXT,
        analysis TEXT
    )
    ''')
    
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS failed_urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT UNIQUE,
        error TEXT,
        attempt_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    ''')
    
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS pending_urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT UNIQUE,
        added_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS page_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT,
        content_hash TEXT,
        snapshot TEXT,
        snapshot_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(url, content_hash)
    )
    ''')
    
    conn.commit()
    conn.close()
    print("Database re-initialized successfully.")

if __name__ == "__main__":
    reset_db()
