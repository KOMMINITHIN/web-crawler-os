from flask import Blueprint, send_file, request, current_app
import pandas as pd
import sqlite3
from datetime import datetime
import io

export_bp = Blueprint('export', __name__)

@export_bp.route('/export/json', methods=['GET'])
def export_json():
    crawler = current_app.crawler
    limit = request.args.get('limit', type=int)
    
    conn = sqlite3.connect(crawler.db_path)
    
    if limit:
        query = f"SELECT * FROM crawled_urls ORDER BY crawl_time DESC LIMIT {limit}"
    else:
        query = "SELECT * FROM crawled_urls ORDER BY crawl_time DESC"
        
    df = pd.read_sql_query(query, conn)
    conn.close()
    
    # Convert to JSON
    json_data = df.to_json(orient='records', date_format='iso')
    
    # Generate filename with timestamp
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"crawled_data_{timestamp}.json"
    
    return send_file(
        io.BytesIO(json_data.encode()),
        mimetype='application/json',
        as_attachment=True,
        download_name=filename
    )

@export_bp.route('/export/csv', methods=['GET'])
def export_csv():
    crawler = current_app.crawler
    limit = request.args.get('limit', type=int)
    
    conn = sqlite3.connect(crawler.db_path)
    
    if limit:
        query = f"SELECT * FROM crawled_urls ORDER BY crawl_time DESC LIMIT {limit}"
    else:
        query = "SELECT * FROM crawled_urls ORDER BY crawl_time DESC"
        
    df = pd.read_sql_query(query, conn)
    conn.close()
    
    # Convert to CSV
    csv_data = df.to_csv(index=False)
    
    # Generate filename with timestamp
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"crawled_data_{timestamp}.csv"
    
    return send_file(
        io.BytesIO(csv_data.encode()),
        mimetype='text/csv',
        as_attachment=True,
        download_name=filename
    )