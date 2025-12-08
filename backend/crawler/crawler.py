import threading
import queue
import time
import json
import os
import sqlite3
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
import logging
from datetime import datetime
from .rate_limiter import RateLimiter
from .content_extractor import ContentExtractor
from .change_detector import ChangeDetector
from .data_analyzer import ContentAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class WebCrawler:
    def __init__(self, max_threads=5, max_urls=100, db_path="crawler.db", 
                 rate_limit=(10, 1), content_types=['text', 'metadata', 'json_ld']):
        self.max_threads = max_threads
        self.max_urls = max_urls
        self.db_path = db_path
        self.url_queue = queue.Queue()
        self.crawled_urls = set()
        self.failed_urls = set()
        self.seen_urls = set()  # Track all URLs we've seen (queued or crawled)
        self.active_threads = 0
        self.thread_lock = threading.Lock()  # For thread-safe operations
        self.url_lock = threading.Lock()  # Lock for URL set operations
        self.is_crawling = False
        self.is_paused = False  # New: Pause state
        self.pause_event = threading.Event()  # New: Thread synchronization for pause
        self.pause_event.set()  # Initially not paused (set = running)
        self.crawl_stats = {
            "total_crawled": 0,
            "total_failed": 0,
            "start_time": None,
            "end_time": None
        }
        
        # Additional settings attributes
        self.user_agent = 'w-crawl/1.0'
        self.timeout = 30000
        self.max_retries = 3
        self.crawl_delay = 1000
        self.respect_robots = True
        self.follow_redirects = True
        self.max_redirects = 5
        self.save_content = True
        self.save_metadata = True
        self.log_level = 'INFO'
        
        # Initialize components
        self.rate_limiter = RateLimiter(rate_limit[0], rate_limit[1])
        self.content_extractor = ContentExtractor()
        self.change_detector = ChangeDetector(db_path)
        self.content_analyzer = ContentAnalyzer()
        self.content_types = content_types
        
        # Initialize database
        self._init_db()
        
        # Load previous state if exists
        self._load_state()
        
    def _init_db(self):
        """Initialize SQLite database for storing URLs and state"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Create tables if they don't exist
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
        
        conn.commit()
        conn.close()
        
    def _load_state(self):
        """Load previous state from database for resume capability"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Load crawled URLs
        cursor.execute("SELECT url FROM crawled_urls")
        self.crawled_urls = {row[0] for row in cursor.fetchall()}
        
        # Load failed URLs
        cursor.execute("SELECT url FROM failed_urls")
        self.failed_urls = {row[0] for row in cursor.fetchall()}
        
        # Load pending URLs
        cursor.execute("SELECT url FROM pending_urls")
        pending_urls = [row[0] for row in cursor.fetchall()]
        
        # Add pending URLs to queue
        for url in pending_urls:
            self.url_queue.put(url)
        
        # Initialize seen_urls with all known URLs (for resume)
        self.seen_urls = self.crawled_urls | self.failed_urls | set(pending_urls)
            
        conn.close()
        logger.info(f"Loaded state: {len(self.crawled_urls)} crawled, {len(self.failed_urls)} failed, {len(pending_urls)} pending")
        
    def _save_url(self, url, title=None, status_code=None, content=None, content_hash=None, analysis=None, is_failed=False, error=None):
        """Save URL to database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        if is_failed:
            cursor.execute("INSERT OR REPLACE INTO failed_urls (url, error) VALUES (?, ?)", 
                          (url, error))
            self.failed_urls.add(url)
            # Remove from crawled_urls if it exists (since it's now failed)
            cursor.execute("DELETE FROM crawled_urls WHERE url = ?", (url,))
            if url in self.crawled_urls:
                self.crawled_urls.remove(url)
        else:
            cursor.execute("INSERT OR REPLACE INTO crawled_urls (url, title, status_code, content, content_hash, analysis) VALUES (?, ?, ?, ?, ?, ?)", 
                          (url, title, status_code, content, content_hash, analysis))
            self.crawled_urls.add(url)
            
            # Remove from failed_urls if it exists (since it's now successful)
            cursor.execute("DELETE FROM failed_urls WHERE url = ?", (url,))
            if url in self.failed_urls:
                self.failed_urls.remove(url)
            
            # Remove from pending if it was there
            cursor.execute("DELETE FROM pending_urls WHERE url = ?", (url,))
            
        conn.commit()
        conn.close()
        
    def _add_pending_url(self, url):
        """Add URL to pending URLs in database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("INSERT OR IGNORE INTO pending_urls (url) VALUES (?)", (url,))
        conn.commit()
        conn.close()
    
    def _add_url_to_queue(self, url):
        """Thread-safe method to add URL to queue if not already seen"""
        with self.url_lock:
            if url not in self.seen_urls and len(self.seen_urls) < self.max_urls:
                self.seen_urls.add(url)
                self.url_queue.put(url)
                self._add_pending_url(url)
                return True
        return False
        
    def _clear_pending_urls(self):
        """Clear all pending URLs from database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM pending_urls")
        conn.commit()
        conn.close()
        
    def _worker(self):
        """Worker thread function"""
        with self.thread_lock:
            self.active_threads += 1
        
        try:
            while self.is_crawling:
                # Wait if paused - threads will block here until resumed
                self.pause_event.wait()
                
                # Re-check after pause in case stop was called
                if not self.is_crawling:
                    break
                
                # Check if we've reached the limit
                if len(self.crawled_urls) >= self.max_urls:
                    self.is_crawling = False
                    break

                try:
                    url = self.url_queue.get(timeout=1)
                except:
                    # Queue is empty, keep waiting for new URLs
                    continue
                    
                # Note: We removed the check for existing URLs here to allow re-crawling
                # The queueing logic in start_crawling and discovery loop handles deduplication
                    
                # Apply rate limiting
                self.rate_limiter.wait_if_needed()
                
                # Fetch the URL
                try:
                    headers = {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                    }
                    response = requests.get(url, timeout=5, headers=headers)
                    
                    if response.status_code == 200:
                        # Parse HTML
                        soup = BeautifulSoup(response.text, 'html.parser')
                        title = soup.title.string if soup.title else "No Title"
                        
                        # Extract content
                        extracted_content = self.content_extractor.extract(soup, url, self.content_types)
                        content_json = json.dumps(extracted_content)
                        
                        # Calculate content hash for change detection
                        content_hash = self.change_detector._calculate_hash(response.text)
                        
                        # Detect changes
                        has_changed, diff = self.change_detector.detect_changes(url, response.text)
                        
                        # Skip slow analysis for faster crawling
                        analysis_json = None
                        
                        # Save URL with all data
                        self._save_url(
                            url, 
                            title, 
                            response.status_code, 
                            content_json,
                            content_hash,
                            analysis_json
                        )
                        self.crawl_stats["total_crawled"] += 1
                        
                        # Extract and enqueue new URLs (thread-safe)
                        for link in soup.find_all('a', href=True):
                            absolute_url = urljoin(url, link['href'])
                            parsed = urlparse(absolute_url)
                            
                            # Only add HTTP/HTTPS URLs from the same domain
                            if parsed.scheme in ('http', 'https') and parsed.netloc == urlparse(url).netloc:
                                self._add_url_to_queue(absolute_url)  # Thread-safe add
                    else:
                        self._save_url(url, status_code=response.status_code, is_failed=True, 
                                      error=f"HTTP {response.status_code}")
                        self.crawl_stats["total_failed"] += 1
                        
                except Exception as e:
                    self._save_url(url, is_failed=True, error=str(e))
                    self.crawl_stats["total_failed"] += 1
                    logger.error(f"Error crawling {url}: {str(e)}")
                
                self.url_queue.task_done()
                    
        finally:
            with self.thread_lock:
                self.active_threads -= 1
        
    def start_crawling(self, seed_urls):
        """Start the crawling process"""
        if self.is_crawling:
            return False
            
        self.is_crawling = True
        self.crawl_stats["start_time"] = time.time()
        
        # Reset pause state when starting new crawl
        self.is_paused = False
        self.pause_event.set()
        
        # Add seed URLs to queue (thread-safe)
        for url in seed_urls:
            with self.url_lock:
                self.seen_urls.add(url)
            self.url_queue.put(url)
            self._add_pending_url(url)
                
        # Start worker threads - always start max_threads, they'll wait for work
        for _ in range(self.max_threads):
            thread = threading.Thread(target=self._worker)
            thread.daemon = True
            thread.start()
            
        return True
    
    def pause_crawling(self):
        """Pause the crawling process - threads will wait"""
        if self.is_crawling and not self.is_paused:
            self.is_paused = True
            self.pause_event.clear()  # Clear = threads will wait
            return True
        return False
    
    def resume_crawling(self):
        """Resume the crawling process from pause"""
        if self.is_crawling and self.is_paused:
            self.is_paused = False
            self.pause_event.set()  # Set = threads will continue
            return True
        return False
        
    def stop_crawling(self):
        """Stop the crawling process"""
        self.is_crawling = False
        self.is_paused = False
        self.pause_event.set()  # Unblock any waiting threads so they can exit
        self.crawl_stats["end_time"] = time.time()
        
    def get_stats(self):
        """Get crawling statistics"""
        return {
            "is_crawling": self.is_crawling,
            "is_paused": self.is_paused,
            "active_threads": self.active_threads,
            "queue_size": self.url_queue.qsize(),
            "crawled_count": len(self.crawled_urls),
            "failed_count": len(self.failed_urls),
            "stats": self.crawl_stats
        }
        
    def get_analytics(self):
        """Get analytics data for dashboard"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Get basic stats
        cursor.execute("SELECT COUNT(*) FROM crawled_urls")
        total_crawled = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(DISTINCT url) FROM crawled_urls")
        unique_urls = cursor.fetchone()[0]
        
        cursor.execute("SELECT AVG(status_code) FROM crawled_urls WHERE status_code IS NOT NULL")
        avg_status = cursor.fetchone()[0] or 0
        
        cursor.execute("SELECT MIN(crawl_time) FROM crawled_urls")
        first_crawl = cursor.fetchone()[0]
        
        # Status code distribution
        cursor.execute("SELECT status_code, COUNT(*) as count FROM crawled_urls WHERE status_code IS NOT NULL GROUP BY status_code ORDER BY count DESC")
        status_distribution = [{"status_code": row[0], "count": row[1]} for row in cursor.fetchall()]
        
        # Hourly distribution
        cursor.execute("SELECT strftime('%H', crawl_time) as hour, COUNT(*) as count FROM crawled_urls GROUP BY hour ORDER BY hour")
        hourly_distribution = [{"hour": int(row[0]), "count": row[1]} for row in cursor.fetchall()]
        
        # Domain distribution
        cursor.execute("SELECT substr(url, instr(url, '://') + 3, instr(substr(url, instr(url, '://') + 3), '/') - 1) as domain, COUNT(*) as count FROM crawled_urls GROUP BY domain ORDER BY count DESC LIMIT 10")
        domain_distribution = [{"domain": row[0], "count": row[1]} for row in cursor.fetchall()]
        
        conn.close()
        
        return {
            "stats": {
                "total_crawled": total_crawled,
                "unique_urls": unique_urls,
                "avg_status_code": round(avg_status, 2) if avg_status else 0,
                "first_crawl": first_crawl or datetime.now().isoformat()
            },
            "status_distribution": status_distribution,
            "hourly_distribution": hourly_distribution,
            "domain_distribution": domain_distribution
        }
        
    def get_crawled_urls(self, limit=50, offset=0):
        """Get a list of crawled URLs"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT url, title, status_code, crawl_time, content, analysis FROM crawled_urls ORDER BY crawl_time DESC LIMIT ? OFFSET ?", 
                      (limit, offset))
        results = cursor.fetchall()
        conn.close()
        
        output = []
        for row in results:
            content = json.loads(row[4]) if row[4] else None
            # Optimize content size for list view
            if content and 'text' in content and content['text']:
                if len(content['text']) > 500:
                    content['text'] = content['text'][:500] + "..."
            
            output.append({
                "url": row[0], 
                "title": row[1], 
                "status_code": row[2], 
                "crawl_time": row[3],
                "content": content,
                "analysis": json.loads(row[5]) if row[5] else None
            })
            
        return output
        
    def get_failed_urls(self, limit=50, offset=0):
        """Get a list of failed URLs"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT url, error, attempt_time FROM failed_urls ORDER BY attempt_time DESC LIMIT ? OFFSET ?", 
                      (limit, offset))
        results = cursor.fetchall()
        conn.close()
        
        return [{"url": row[0], "error": row[1], "attempt_time": row[2]} for row in results]
        
    def reset(self):
        """Reset the crawler state"""
        self.stop_crawling()
        # Give threads a moment to stop
        time.sleep(1)
        
        self.url_queue = queue.Queue()
        self.crawled_urls = set()
        self.failed_urls = set()
        self.seen_urls = set()  # Clear seen URLs
        self.active_threads = 0
        self.crawl_stats = {
            "total_crawled": 0,
            "total_failed": 0,
            "start_time": None,
            "end_time": None
        }
        
        # Clear database
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        try:
            cursor.execute("DELETE FROM crawled_urls")
            cursor.execute("DELETE FROM failed_urls")
            cursor.execute("DELETE FROM pending_urls")
            conn.commit()
            
            # Reclaim disk space and defragment the database file
            # VACUUM cannot run inside a transaction, so we set isolation_level to None
            conn.isolation_level = None 
            cursor.execute("VACUUM")
        except Exception as e:
            logger.error(f"Error during reset: {e}")
            # Ensure we at least commit the deletes if VACUUM failed
            if conn.in_transaction:
                conn.commit()
        finally:
            conn.close()