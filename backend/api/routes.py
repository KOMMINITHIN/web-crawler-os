from flask import Blueprint, jsonify, request, current_app
from crawler.crawler import WebCrawler
from crawler.scheduler import CrawlerScheduler
import json
from datetime import datetime

api_bp = Blueprint('api', __name__)

@api_bp.route('/start', methods=['POST'])
def start_crawling():
    crawler = current_app.crawler
    
    try:
        data = request.json
        if not data:
            return jsonify({"status": "error", "message": "No JSON data provided"}), 400
            
        seed_urls = data.get('urls', [])
        if not seed_urls or not isinstance(seed_urls, list):
            return jsonify({"status": "error", "message": "Valid 'urls' list is required"}), 400
            
        max_threads = data.get('max_threads', 5)
        max_urls = data.get('max_urls', 100)
        content_types = data.get('content_types', ['text', 'metadata', 'json_ld'])
        rate_limit = data.get('rate_limit', (10, 1))
        
        # Validate parameters
        if not isinstance(max_threads, int) or max_threads < 1 or max_threads > 20:
            return jsonify({"status": "error", "message": "max_threads must be an integer between 1 and 20"}), 400
        if not isinstance(max_urls, int) or max_urls < 1 or max_urls > 10000:
            return jsonify({"status": "error", "message": "max_urls must be an integer between 1 and 10000"}), 400
        if not isinstance(rate_limit, list) or len(rate_limit) != 2:
            return jsonify({"status": "error", "message": "rate_limit must be a list of [requests, time_window]"}), 400
            
        # Update crawler settings
        crawler.max_threads = max_threads
        crawler.max_urls = max_urls
        crawler.content_types = content_types
        crawler.rate_limiter.max_requests = rate_limit[0]
        crawler.rate_limiter.time_window = rate_limit[1]
        
        # Start crawling
        if crawler.start_crawling(seed_urls):
            return jsonify({"status": "success", "message": "Crawling started"})
        else:
            return jsonify({"status": "error", "message": "Crawling already in progress"})
            
    except Exception as e:
        return jsonify({"status": "error", "message": f"Internal server error: {str(e)}"}), 500

@api_bp.route('/stop', methods=['POST'])
def stop_crawling():
    crawler = current_app.crawler
    crawler.stop_crawling()
    return jsonify({"status": "success", "message": "Crawling stopped"})

@api_bp.route('/pause', methods=['POST'])
def pause_crawling():
    crawler = current_app.crawler
    if crawler.pause_crawling():
        return jsonify({"status": "success", "message": "Crawling paused"})
    return jsonify({"status": "error", "message": "Cannot pause - crawling not in progress or already paused"})

@api_bp.route('/resume', methods=['POST'])
def resume_crawling():
    crawler = current_app.crawler
    if crawler.resume_crawling():
        return jsonify({"status": "success", "message": "Crawling resumed"})
    return jsonify({"status": "error", "message": "Cannot resume - not currently paused"})

@api_bp.route('/stats', methods=['GET'])
def get_stats():
    crawler = current_app.crawler
    return jsonify(crawler.get_stats())

@api_bp.route('/crawled', methods=['GET'])
def get_crawled_urls():
    crawler = current_app.crawler
    limit = int(request.args.get('limit', 50))
    offset = int(request.args.get('offset', 0))
    return jsonify(crawler.get_crawled_urls(limit, offset))

@api_bp.route('/failed', methods=['GET'])
def get_failed_urls():
    crawler = current_app.crawler
    limit = int(request.args.get('limit', 50))
    offset = int(request.args.get('offset', 0))
    return jsonify(crawler.get_failed_urls(limit, offset))

@api_bp.route('/reset', methods=['POST'])
def reset_crawler():
    crawler = current_app.crawler
    crawler.reset()
    return jsonify({"status": "success", "message": "Crawler reset"})

@api_bp.route('/schedule', methods=['POST'])
def add_scheduled_job():
    crawler = current_app.crawler
    scheduler = current_app.scheduler
    data = request.json
    func_name = data.get('func')
    interval = data.get('interval')
    interval_unit = data.get('interval_unit', 'hours')
    seed_urls = data.get('urls', [])
    
    if func_name == 'start_crawling':
        job_id = scheduler.add_job(
            crawler.start_crawling,
            interval,
            interval_unit,
            [seed_urls]
        )
        return jsonify({"status": "success", "job_id": job_id})
    else:
        return jsonify({"status": "error", "message": "Unknown function"})

@api_bp.route('/schedule', methods=['GET'])
def get_scheduled_jobs():
    from app import scheduler  # Lazy import to avoid circular dependency
    return jsonify(scheduler.get_jobs())

@api_bp.route('/schedule/<job_id>', methods=['DELETE'])
def remove_scheduled_job(job_id):
    from app import scheduler  # Lazy import to avoid circular dependency
    scheduler.remove_job(job_id)
    return jsonify({"status": "success"})

@api_bp.route('/urls', methods=['GET'])
def get_urls():
    from app import crawler  # Lazy import to avoid circular dependency
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 50))
    sort_by = request.args.get('sort_by', 'crawled_at')
    sort_order = request.args.get('sort_order', 'desc')

    offset = (page - 1) * limit

    # Get URLs from database instead of in-memory sets
    crawled_urls = crawler.get_crawled_urls(limit=10000, offset=0)  # Get a large number to combine
    failed_urls = crawler.get_failed_urls(limit=10000, offset=0)

    # Combine and normalize the data structure
    all_urls = []
    
    # Add crawled URLs with normalized fields
    for url_data in crawled_urls:
        all_urls.append({
            'url': url_data['url'],
            'title': url_data.get('title', ''),
            'status_code': url_data.get('status_code', 200),
            'crawled_at': url_data.get('crawl_time', ''),
            'status': 'crawled',
            'error': None,
            'content': url_data.get('content'),
            'analysis': url_data.get('analysis')
        })
    
    # Add failed URLs with normalized fields
    for url_data in failed_urls:
        all_urls.append({
            'url': url_data['url'],
            'title': '',
            'status_code': None,
            'crawled_at': url_data.get('attempt_time', ''),
            'status': 'failed',
            'error': url_data.get('error', ''),
            'content': None,
            'analysis': None
        })

    # Apply sorting
    if sort_by == 'crawled_at':
        all_urls.sort(key=lambda x: x.get('crawled_at', ''), reverse=(sort_order == 'desc'))
    elif sort_by == 'status_code':
        all_urls.sort(key=lambda x: x.get('status_code') or 0, reverse=(sort_order == 'desc'))
    elif sort_by == 'url':
        all_urls.sort(key=lambda x: x.get('url', ''), reverse=(sort_order == 'desc'))

    # Apply pagination
    total_urls = len(all_urls)
    paginated_urls = all_urls[offset:offset + limit]
    total_pages = (total_urls + limit - 1) // limit

    return jsonify({
        'urls': paginated_urls,
        'total_urls': total_urls,
        'total_pages': total_pages,
        'current_page': page
    })

@api_bp.route('/analytics', methods=['GET'])
def get_analytics():
    from app import crawler  # Lazy import to avoid circular dependency
    try:
        # Get analytics data from crawler
        analytics_data = crawler.get_analytics()
        return jsonify(analytics_data)
    except Exception as e:
        return jsonify({
            "error": str(e),
            "stats": {"total_crawled": 0, "unique_urls": 0, "avg_status_code": 0, "first_crawl": datetime.now().isoformat()},
            "status_distribution": [],
            "hourly_distribution": [],
            "domain_distribution": []
        })

@api_bp.route('/settings', methods=['GET', 'POST'])
def settings():
    from app import crawler  # Lazy import to avoid circular dependency
    
    if request.method == 'GET':
        return jsonify({
            "maxThreads": crawler.max_threads,
            "maxUrls": crawler.max_urls,
            "rateLimitDelay": int(crawler.rate_limiter.time_window * 1000),
            "rateLimitRequests": crawler.rate_limiter.max_requests,
            "userAgent": crawler.user_agent,
            "timeout": crawler.timeout,
            "maxRetries": crawler.max_retries,
            "crawlDelay": crawler.crawl_delay,
            "respectRobotsTxt": crawler.respect_robots,
            "followRedirects": crawler.follow_redirects,
            "maxRedirects": crawler.max_redirects,
            "contentTypes": crawler.content_types,
            "saveContent": crawler.save_content,
            "saveMetadata": crawler.save_metadata,
            "databasePath": crawler.db_path,
            "logLevel": crawler.log_level
        })
    else:  # POST
        data = request.json

        # Update crawler settings
        if 'maxThreads' in data:
            crawler.max_threads = data['maxThreads']
        if 'maxUrls' in data:
            crawler.max_urls = data['maxUrls']
        if 'rateLimitDelay' in data:
            crawler.rate_limiter.time_window = data['rateLimitDelay'] / 1000
        if 'rateLimitRequests' in data:
            crawler.rate_limiter.max_requests = data['rateLimitRequests']
        if 'userAgent' in data:
            crawler.user_agent = data['userAgent']
        if 'timeout' in data:
            crawler.timeout = data['timeout']
        if 'maxRetries' in data:
            crawler.max_retries = data['maxRetries']
        if 'crawlDelay' in data:
            crawler.crawl_delay = data['crawlDelay']
        if 'respectRobotsTxt' in data:
            crawler.respect_robots = data['respectRobotsTxt']
        if 'followRedirects' in data:
            crawler.follow_redirects = data['followRedirects']
        if 'maxRedirects' in data:
            crawler.max_redirects = data['maxRedirects']
        if 'contentTypes' in data:
            crawler.content_types = data['contentTypes']
        if 'saveContent' in data:
            crawler.save_content = data['saveContent']
        if 'saveMetadata' in data:
            crawler.save_metadata = data['saveMetadata']
        if 'databasePath' in data:
            crawler.db_path = data['databasePath']
        if 'logLevel' in data:
            crawler.log_level = data['logLevel']

        return jsonify({"status": "success", "message": "Settings updated"})