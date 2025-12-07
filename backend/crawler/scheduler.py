import schedule
import time
import threading
import json
import os

class CrawlerScheduler:
    def __init__(self, crawler):
        self.crawler = crawler
        self.schedule_file = "schedule.json"
        self.is_running = False
        self.scheduler_thread = None
        
        # Load existing schedule
        self.load_schedule()
    
    def load_schedule(self):
        """Load schedule from file"""
        if os.path.exists(self.schedule_file):
            try:
                with open(self.schedule_file, 'r') as f:
                    schedule_data = json.load(f)
                    for job in schedule_data:
                        self.add_job(
                            job['func'],
                            job['interval'],
                            job['interval_unit'],
                            job['args'],
                            job.get('id')
                        )
            except Exception as e:
                print(f"Error loading schedule: {e}")
    
    def save_schedule(self):
        """Save current schedule to file"""
        jobs = []
        for job in schedule.jobs:
            jobs.append({
                'id': job.tags[0] if job.tags else None,
                'func': job.job_func.__name__,
                'interval': job.interval,
                'interval_unit': job.unit,
                'args': list(job.args)
            })
        
        with open(self.schedule_file, 'w') as f:
            json.dump(jobs, f)
    
    def add_job(self, func, interval, interval_unit, args=None, job_id=None):
        """Add a scheduled job"""
        if args is None:
            args = []
        
        if job_id is None:
            job_id = f"{func.__name__}_{int(time.time())}"
        
        if interval_unit == 'minutes':
            job = schedule.every(interval).minutes.do(func, *args)
        elif interval_unit == 'hours':
            job = schedule.every(interval).hours.do(func, *args)
        elif interval_unit == 'days':
            job = schedule.every(interval).days.do(func, *args)
        elif interval_unit == 'weeks':
            job = schedule.every(interval).weeks.do(func, *args)
        else:
            raise ValueError(f"Invalid interval unit: {interval_unit}")
        
        job.tag(job_id)
        self.save_schedule()
        return job_id
    
    def remove_job(self, job_id):
        """Remove a scheduled job"""
        schedule.clear(job_id)
        self.save_schedule()
    
    def start(self):
        """Start the scheduler"""
        if not self.is_running:
            self.is_running = True
            self.scheduler_thread = threading.Thread(target=self._run_scheduler)
            self.scheduler_thread.daemon = True
            self.scheduler_thread.start()
    
    def stop(self):
        """Stop the scheduler"""
        self.is_running = False
        if self.scheduler_thread:
            self.scheduler_thread.join()
    
    def _run_scheduler(self):
        """Run the scheduler loop"""
        while self.is_running:
            try:
                schedule.run_pending()
            except Exception as e:
                print(f"Scheduler error: {e}")
            time.sleep(1)
    
    def get_jobs(self):
        """Get all scheduled jobs"""
        jobs = []
        for job in schedule.jobs:
            jobs.append({
                'id': job.tags[0] if job.tags else None,
                'next_run': job.next_run.strftime('%Y-%m-%d %H:%M:%S'),
                'interval': job.interval,
                'interval_unit': job.unit,
                'func': job.job_func.__name__
            })
        return jobs