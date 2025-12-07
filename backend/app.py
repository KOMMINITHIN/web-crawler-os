from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import io
import json
from datetime import datetime
from crawler.crawler import WebCrawler
from crawler.scheduler import CrawlerScheduler
from api.routes import api_bp
from api.export import export_bp

app = Flask(__name__)
CORS(app)

# Register blueprints
app.register_blueprint(api_bp, url_prefix='/api')
app.register_blueprint(export_bp, url_prefix='/api')

# Initialize crawler
crawler = WebCrawler(max_threads=5, max_urls=100)

# Initialize scheduler
scheduler = CrawlerScheduler(crawler)
scheduler.start()

# Attach crawler and scheduler to app for access in blueprints
app.crawler = crawler
app.scheduler = scheduler

@app.route('/')
def index():
    return jsonify({"message": "Web Crawler API", "version": "1.0.0"})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)