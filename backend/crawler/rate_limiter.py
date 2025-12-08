import time
import threading
from collections import deque

class RateLimiter:
    def __init__(self, max_requests=10, time_window=1):
        """
        Initialize rate limiter
        max_requests: Maximum number of requests allowed
        time_window: Time window in seconds
        """
        self.max_requests = max_requests
        self.time_window = time_window
        self.requests = deque()
        self.lock = threading.Lock()
    
    def wait_if_needed(self):
        """Check if we need to wait before making a request"""
        sleep_time = 0
        
        with self.lock:
            now = time.time()
            
            # Remove old requests outside the time window
            while self.requests and self.requests[0] < now - self.time_window:
                self.requests.popleft()
            
            # If we've hit the limit, calculate wait time
            if len(self.requests) >= self.max_requests:
                sleep_time = self.time_window - (now - self.requests[0])
            
            # Record this request
            self.requests.append(now)
        
        # Sleep OUTSIDE the lock so other threads can proceed
        if sleep_time > 0:
            time.sleep(sleep_time)