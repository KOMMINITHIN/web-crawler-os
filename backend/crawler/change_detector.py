import difflib
import hashlib
import sqlite3

class ChangeDetector:
    def __init__(self, db_path="crawler.db"):
        self.db_path = db_path
        self._init_db()
    
    def _init_db(self):
        """Initialize database for change tracking"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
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
    
    def _calculate_hash(self, content):
        """Calculate content hash"""
        return hashlib.md5(content.encode()).hexdigest()
    
    def detect_changes(self, url, content):
        """Detect if content has changed since last crawl"""
        # Calculate content hash
        content_hash = self._calculate_hash(content)
        
        # Check if this hash exists
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT content_hash FROM page_snapshots WHERE url = ? ORDER BY snapshot_time DESC LIMIT 1", 
                      (url,))
        result = cursor.fetchone()
        
        if result and result[0] == content_hash:
            # No change
            conn.close()
            return False, None
        else:
            # Content has changed or first time
            cursor.execute("INSERT INTO page_snapshots (url, content_hash, snapshot) VALUES (?, ?, ?)",
                          (url, content_hash, content))
            conn.commit()
            
            # Get previous snapshot for diff
            cursor.execute("SELECT snapshot FROM page_snapshots WHERE url = ? AND content_hash != ? ORDER BY snapshot_time DESC LIMIT 1",
                          (url, content_hash))
            prev_snapshot = cursor.fetchone()
            
            conn.close()
            
            if prev_snapshot:
                # Generate diff
                diff = list(difflib.unified_diff(
                    prev_snapshot[0].splitlines(keepends=True),
                    content.splitlines(keepends=True),
                    fromfile='previous',
                    tofile='current'
                ))
                return True, ''.join(diff)
            else:
                # First time crawling
                return True, "First time crawling this page"