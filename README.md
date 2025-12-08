# Web Crawler - Complete Documentation

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Installation](#installation)
4. [How It Works](#how-it-works)
5. [Pages & Features](#pages--features)
6. [Dashboard Controls](#dashboard-controls)
7. [Settings Explained](#settings-explained)
8. [API Reference](#api-reference)
9. [Technical Details](#technical-details)

---

## Overview

**w-crawl** is a multi-threaded web crawler built as an Operating Systems project. It demonstrates key OS concepts:
- **Multi-threading**: Uses Python's `threading` module with configurable thread pools (1-20 threads)
- **Thread Synchronization**: Uses `threading.Lock` for thread-safe operations and `threading.Event` for pause/resume
- **Producer-Consumer Pattern**: Uses `queue.Queue` for thread-safe URL queue management
- **Persistence**: Uses SQLite database to store crawled data and enable resume capability

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Next.js)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Landing    │  │  Dashboard  │  │  Settings   │              │
│  │  (index.js) │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP API (REST)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND (Flask)                          │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      API Routes                              ││
│  │  /start, /stop, /pause, /resume, /stats, /reset, /settings  ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     WebCrawler Class                         ││
│  │  ┌─────────┐  ┌─────────────┐  ┌──────────────┐             ││
│  │  │ Thread  │  │ URL Queue   │  │ Thread Lock  │             ││
│  │  │  Pool   │  │ (Producer/  │  │ & Pause      │             ││
│  │  │(1-20)   │  │  Consumer)  │  │   Event      │             ││
│  │  └─────────┘  └─────────────┘  └──────────────┘             ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│  ┌──────────────┬──────────────┬──────────────┬────────────────┐│
│  │ Rate Limiter │ Content      │ Change       │ Content        ││
│  │              │ Extractor    │ Detector     │ Analyzer       ││
│  └──────────────┴──────────────┴──────────────┴────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     SQLite Database                          ││
│  │  • crawled_urls (successful crawls)                         ││
│  │  • failed_urls (failed attempts)                            ││
│  │  • pending_urls (queue for resume capability)               ││
│  │  • page_snapshots (change detection)                        ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## Installation

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate # Mac/Linux
pip install -r requirements.txt
python app.py
```
Backend runs on: `http://localhost:5000`

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on: `http://localhost:3000`

---

## How It Works

### Crawling Flow (Step by Step)

1. **User enters seed URLs** in the Dashboard textarea
2. **User clicks "Start Crawling"**
3. **Frontend sends POST to `/api/start`** with:
   - `urls`: Array of seed URLs
   - `max_threads`: Number of worker threads
   - `max_urls`: Maximum URLs to crawl
   - `content_types`: What to extract
   - `rate_limit`: Requests per second limit

4. **Backend starts crawling**:
   - Adds seed URLs to `url_queue`
   - Spawns worker threads (up to `max_threads`)
   - Each thread:
     1. Checks if paused (waits if yes)
     2. Gets URL from queue
     3. Respects rate limit
     4. Fetches URL with HTTP GET
     5. Parses HTML with BeautifulSoup
     6. Extracts content based on settings
     7. Saves to SQLite database
     8. Discovers new URLs from `<a>` tags
     9. Adds new URLs to queue

5. **Frontend polls `/api/stats`** every 3 seconds to update dashboard

6. **Crawling stops when**:
   - User clicks "Stop"
   - `max_urls` limit reached
   - Queue is empty (no more URLs)

### Resume Capability

The crawler can resume from where it left off:
- **Pending URLs** are stored in `pending_urls` table
- On restart, `_load_state()` loads:
  - Previously crawled URLs
  - Failed URLs
  - Pending URLs back into the queue

---

## Pages & Features

### 1. Landing Page (`/`)
The welcome page with:
- Hero section explaining the project
- Feature highlights:
  - Multi-threaded crawling
  - Smart rate limiting
  - Resume capability
  - Content extraction
- "Get Started" button → Dashboard

### 2. Dashboard (`/dashboard`)
The main control panel with:
- URL input area
- Crawling configuration
- Start/Pause/Resume/Stop controls
- Real-time statistics
- Crawled/Failed URLs table

### 3. Settings (`/settings`)
Advanced configuration:
- User agent string
- Request timeout
- Retry settings
- Crawl delay
- Content options
- Database path

---

## Dashboard Controls

### Input Fields

| Field | Description | Range | Default |
|-------|-------------|-------|---------|
| **Seed URLs** | Starting URLs (one per line) | Any valid URL | - |
| **Max Threads** | Number of concurrent workers | 1-20 | 5 |
| **Max URLs** | Maximum URLs to crawl | 1-10000 | 100 |
| **Rate Limit** | Requests per second | 1-60 | 10 |
| **Content Types** | What to extract from pages | Checkboxes | text, metadata, json_ld |

### Content Types Explained

| Type | What It Extracts |
|------|------------------|
| **text** | Main readable text content (removes scripts, styles, nav) |
| **images** | All `<img>` tags with src, alt, title |
| **links** | All `<a>` tags with href and text |
| **metadata** | Meta tags (description, keywords, og tags) |
| **headings** | All h1-h6 tags with hierarchy |
| **json_ld** | Structured data from `<script type="application/ld+json">` |

### Buttons

| Button | Action | When Available |
|--------|--------|----------------|
| **Start Crawling** | Begins crawling with current settings | When not crawling |
| **Pause** | Temporarily stops all threads (they wait) | When actively crawling |
| **Resume** | Continues from pause state | When paused |
| **Stop** | Permanently stops crawling | When crawling or paused |
| **Reset** | Clears all data and resets crawler | Always |

### Status Indicators

| Indicator | Description |
|-----------|-------------|
| **Status** | Active / Paused / Inactive |
| **Active Threads** | Currently running worker threads |
| **Queue Size** | URLs waiting to be crawled |
| **Crawled URLs** | Successfully crawled count |
| **Failed URLs** | Failed attempts count |
| **Success Rate** | Percentage of successful crawls |

### Progress Bar
- **Green section**: Successfully crawled URLs
- **Red section**: Failed URLs
- Shows progress toward `max_urls` limit

### URL Table
- **Crawled Tab**: Shows successfully crawled URLs with title, status code, time
- **Failed Tab**: Shows failed URLs with error message

---

## Settings Explained

### Request Settings

| Setting | Description | Default |
|---------|-------------|---------|
| **User Agent** | HTTP User-Agent header for requests | w-crawl/1.0 |
| **Timeout** | Request timeout in milliseconds | 30000 (30s) |
| **Max Retries** | Retry attempts for failed requests | 3 |
| **Crawl Delay** | Delay between requests in ms | 1000 (1s) |

### Behavior Settings

| Setting | Description | Default |
|---------|-------------|---------|
| **Respect robots.txt** | Follow robots.txt rules | Yes |
| **Follow Redirects** | Follow HTTP redirects | Yes |
| **Max Redirects** | Maximum redirect hops | 5 |

### Content Settings

| Setting | Description | Default |
|---------|-------------|---------|
| **Save Content** | Store extracted content in DB | Yes |
| **Save Metadata** | Store page metadata in DB | Yes |

### Storage Settings

| Setting | Description | Default |
|---------|-------------|---------|
| **Database Path** | SQLite database file location | crawler.db |
| **Log Level** | Logging verbosity (DEBUG/INFO/WARN/ERROR) | INFO |

---

## API Reference

### Start Crawling
```http
POST /api/start
Content-Type: application/json

{
  "urls": ["https://example.com"],
  "max_threads": 5,
  "max_urls": 100,
  "content_types": ["text", "metadata"],
  "rate_limit": [10, 1]
}
```

### Stop Crawling
```http
POST /api/stop
```

### Pause Crawling
```http
POST /api/pause
```
Pauses all worker threads - they will wait until resumed.

### Resume Crawling
```http
POST /api/resume
```
Resumes paused threads to continue crawling.

### Get Statistics
```http
GET /api/stats
```
Returns:
```json
{
  "is_crawling": true,
  "is_paused": false,
  "active_threads": 5,
  "queue_size": 42,
  "crawled_count": 58,
  "failed_count": 3,
  "stats": {
    "total_crawled": 58,
    "total_failed": 3,
    "start_time": 1733600000.0,
    "end_time": null
  }
}
```

### Get Crawled URLs
```http
GET /api/crawled?limit=50&offset=0
```

### Get Failed URLs
```http
GET /api/failed?limit=50&offset=0
```

### Reset Crawler
```http
POST /api/reset
```
Clears database and resets all state.

### Get/Update Settings
```http
GET /api/settings
POST /api/settings
Content-Type: application/json

{
  "maxThreads": 10,
  "maxUrls": 500,
  "rateLimitRequests": 20,
  "rateLimitDelay": 500
}
```

### Export Data
```http
GET /api/export/json
GET /api/export/csv
```
Downloads crawled data as JSON or CSV file.

---

## Technical Details

### Multi-Threading Implementation

```python
# Thread pool creation
for _ in range(min(self.max_threads, self.url_queue.qsize())):
    thread = threading.Thread(target=self._worker)
    thread.daemon = True  # Threads die when main thread exits
    thread.start()
```

### Thread-Safe Queue (Producer-Consumer)

```python
# Producer: Adding URLs to queue
self.url_queue.put(url)

# Consumer: Getting URLs from queue
url = self.url_queue.get(timeout=1)
self.url_queue.task_done()
```

### Thread Synchronization

```python
# Lock for thread-safe counter updates
self.thread_lock = threading.Lock()
with self.thread_lock:
    self.active_threads += 1

# Event for pause/resume
self.pause_event = threading.Event()
self.pause_event.set()   # Running
self.pause_event.clear() # Paused
self.pause_event.wait()  # Block until set
```

### Rate Limiting

```python
class RateLimiter:
    def wait_if_needed(self):
        with self.lock:
            now = time.time()
            # Remove old requests outside time window
            while self.requests and self.requests[0] < now - self.time_window:
                self.requests.popleft()
            # Wait if at limit
            if len(self.requests) >= self.max_requests:
                sleep_time = self.time_window - (now - self.requests[0])
                if sleep_time > 0:
                    time.sleep(sleep_time)
            self.requests.append(now)
```

### Database Schema

```sql
-- Successfully crawled URLs
CREATE TABLE crawled_urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE,
    title TEXT,
    status_code INTEGER,
    crawl_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    content TEXT,
    content_hash TEXT,
    analysis TEXT
);

-- Failed URLs
CREATE TABLE failed_urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE,
    error TEXT,
    attempt_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pending URLs (for resume capability)
CREATE TABLE pending_urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE,
    added_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Page snapshots (for change detection)
CREATE TABLE page_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT,
    content_hash TEXT,
    snapshot TEXT,
    snapshot_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(url, content_hash)
);
```

---

## File Structure

```
web-crawler/
├── backend/
│   ├── app.py                 # Flask application entry point
│   ├── requirements.txt       # Python dependencies
│   ├── crawler.db             # SQLite database (created at runtime)
│   ├── api/
│   │   ├── routes.py          # API endpoint handlers
│   │   └── export.py          # Data export endpoints
│   ├── crawler/
│   │   ├── crawler.py         # Main WebCrawler class
│   │   ├── rate_limiter.py    # Rate limiting implementation
│   │   ├── content_extractor.py # HTML content extraction
│   │   ├── change_detector.py # Content change detection
│   │   ├── data_analyzer.py   # Text analysis (sentiment, readability)
│   │   └── scheduler.py       # Scheduled crawling jobs
│   └── models/
│       └── database.py        # Database utilities
│
├── frontend/
│   ├── pages/
│   │   ├── index.js           # Landing page
│   │   ├── dashboard.js       # Main control dashboard
│   │   ├── settings.js        # Settings page
│   │   └── _app.js            # Next.js app wrapper
│   ├── components/
│   │   ├── Layout.js          # Page layout wrapper
│   │   ├── Header.js          # Top navigation bar
│   │   ├── Sidebar.js         # Side navigation
│   │   ├── StatsCard.js       # Statistics display cards
│   │   ├── CrawlProgress.js   # Progress bar component
│   │   └── UrlTable.js        # URL listing table
│   └── styles/
│       ├── globals.css        # Global styles
│       └── *.module.css       # Component-specific styles
│
└── README.md                  # This documentation
```

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| Backend not starting | Check if port 5000 is in use |
| Frontend can't connect | Ensure backend is running on localhost:5000 |
| Crawling stops immediately | Check seed URLs are valid and accessible |
| High memory usage | Reduce max_urls or max_threads |
| Rate limit errors | Reduce requests per second |

### Reset Everything

```bash
# Backend: Delete database and restart
cd backend
del crawler.db
python app.py

# Frontend: Clear cache and restart
cd frontend
rmdir /s /q .next
npm run dev
```

---

## OS Project Concepts Demonstrated

1. **Process/Thread Management**: Multiple worker threads managed by main thread
2. **Synchronization**: Locks, Events, and thread-safe queues
3. **Producer-Consumer**: URL queue with multiple consumers
4. **Resource Management**: Rate limiting to prevent resource exhaustion
5. **Persistence**: Database for state preservation and recovery
6. **Inter-Process Communication**: REST API between frontend and backend

---

*Built for Operating Systems coursework - December 2025*
