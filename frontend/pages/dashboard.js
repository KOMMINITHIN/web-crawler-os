import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import Layout from '../components/Layout';
import StatsCard from '../components/StatsCard';
import CrawlProgress from '../components/CrawlProgress';
import UrlTable from '../components/UrlTable';
import styles from '../styles/Dashboard.module.css';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [crawledUrls, setCrawledUrls] = useState([]);
  const [failedUrls, setFailedUrls] = useState([]);
  const [seedUrls, setSeedUrls] = useState('');
  const [maxThreads, setMaxThreads] = useState(5);
  const [maxUrls, setMaxUrls] = useState(100);
  const [contentTypes, setContentTypes] = useState(['text', 'metadata', 'json_ld']);
  const [rateLimit, setRateLimit] = useState([10, 1]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('crawled');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  
  // Refs to track previous counts to avoid unnecessary fetches
  const prevCrawledCount = useRef(0);
  const prevFailedCount = useRef(0);

  // Fetch settings from backend on mount
  const fetchSettings = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:5000/api/settings');
      if (response.ok) {
        const data = await response.json();
        setMaxThreads(data.maxThreads || 5);
        setMaxUrls(data.maxUrls || 100);
        setRateLimit([data.rateLimitRequests || 10, (data.rateLimitDelay || 1000) / 1000]);
        setSettingsLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  }, []);

  // Fetch stats on component mount and set up interval
  useEffect(() => {
    fetchSettings();
    fetchStats();
    const interval = setInterval(fetchStats, 3000); // Update every 3 seconds (reduced from 2 for less lag)
    return () => clearInterval(interval);
  }, [fetchSettings]);

  // Auto-refresh lists only when counts actually change
  useEffect(() => {
    if (!stats) return;
    
    if (activeTab === 'crawled') {
      // Only fetch if count changed significantly
      if (stats.crawled_count !== prevCrawledCount.current) {
        prevCrawledCount.current = stats.crawled_count;
        fetchCrawledUrls();
      }
    } else if (activeTab === 'failed') {
      if (stats.failed_count !== prevFailedCount.current) {
        prevFailedCount.current = stats.failed_count;
        fetchFailedUrls();
      }
    }
  }, [stats?.crawled_count, stats?.failed_count, activeTab]);

  const fetchStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchCrawledUrls = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/crawled?limit=100');
      const data = await response.json();
      setCrawledUrls(data);
    } catch (error) {
      console.error('Error fetching crawled URLs:', error);
    }
  };

  const fetchFailedUrls = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/failed?limit=100');
      const data = await response.json();
      setFailedUrls(data);
    } catch (error) {
      console.error('Error fetching failed URLs:', error);
    }
  };

  const startCrawling = async () => {
    setIsLoading(true);
    try {
      const urls = seedUrls.split('\n').filter(url => url.trim());
      const response = await fetch('http://localhost:5000/api/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          urls,
          max_threads: maxThreads,
          max_urls: maxUrls,
          content_types: contentTypes,
          rate_limit: rateLimit
        }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        fetchStats();
      }
    } catch (error) {
      console.error('Error starting crawling:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const stopCrawling = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/stop', {
        method: 'POST',
      });
      const data = await response.json();
      if (data.status === 'success') {
        fetchStats();
      }
    } catch (error) {
      console.error('Error stopping crawling:', error);
    }
  };

  const pauseCrawling = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/pause', {
        method: 'POST',
      });
      const data = await response.json();
      if (data.status === 'success') {
        fetchStats();
      }
    } catch (error) {
      console.error('Error pausing crawling:', error);
    }
  };

  const resumeCrawling = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/resume', {
        method: 'POST',
      });
      const data = await response.json();
      if (data.status === 'success') {
        fetchStats();
      }
    } catch (error) {
      console.error('Error resuming crawling:', error);
    }
  };

  const resetCrawler = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/reset', {
        method: 'POST',
      });
      const data = await response.json();
      if (data.status === 'success') {
        fetchStats();
        setCrawledUrls([]);
        setFailedUrls([]);
      }
    } catch (error) {
      console.error('Error resetting crawler:', error);
    }
  };

  const handleContentTypeChange = (type) => {
    if (contentTypes.includes(type)) {
      setContentTypes(contentTypes.filter(t => t !== type));
    } else {
      setContentTypes([...contentTypes, type]);
    }
  };

  return (
    <>
      <Head>
        <title>Dashboard - w-crawl</title>
        <meta name="description" content="Control and monitor your web crawling operations" />
      </Head>

      <Layout>
        <div className={styles.dashboard}>
          <div className={styles.controls}>
            <div className={styles.inputGroup}>
              <label htmlFor="seedUrls">Seed URLs (one per line):</label>
              <textarea
                id="seedUrls"
                rows={4}
                value={seedUrls}
                onChange={(e) => setSeedUrls(e.target.value)}
                placeholder="https://example.com"
                disabled={stats?.is_crawling}
              />
            </div>

            <div className={styles.settingsRow}>
              <div className={styles.inputGroup}>
                <label htmlFor="maxThreads">Max Threads:</label>
                <input
                  id="maxThreads"
                  type="number"
                  min="1"
                  max="20"
                  value={maxThreads}
                  onChange={(e) => setMaxThreads(parseInt(e.target.value))}
                  disabled={stats?.is_crawling}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="maxUrls">Max URLs:</label>
                <input
                  id="maxUrls"
                  type="number"
                  min="1"
                  max="10000"
                  value={maxUrls}
                  onChange={(e) => setMaxUrls(parseInt(e.target.value))}
                  disabled={stats?.is_crawling}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="rateLimit">Rate Limit (req/sec):</label>
                <input
                  id="rateLimit"
                  type="number"
                  min="1"
                  max="60"
                  value={rateLimit[0]}
                  onChange={(e) => setRateLimit([parseInt(e.target.value), 1])}
                  disabled={stats?.is_crawling}
                />
              </div>
            </div>

            <div className={styles.contentTypes}>
              <label>Content Types:</label>
              <div className={styles.checkboxGroup}>
                {['text', 'images', 'links', 'metadata', 'headings', 'json_ld'].map(type => (
                  <label key={type} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={contentTypes.includes(type)}
                      onChange={() => handleContentTypeChange(type)}
                      disabled={stats?.is_crawling}
                    />
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </label>
                ))}
              </div>
            </div>

            <div className={styles.buttonGroup}>
              {!stats?.is_crawling ? (
                <button
                  className={styles.button}
                  onClick={startCrawling}
                  disabled={isLoading || !seedUrls.trim()}
                >
                  {isLoading ? 'Starting...' : 'Start Crawling'}
                </button>
              ) : (
                <>
                  {!stats?.is_paused ? (
                    <button className={styles.buttonPause} onClick={pauseCrawling}>
                      Pause
                    </button>
                  ) : (
                    <button className={styles.buttonResume} onClick={resumeCrawling}>
                      Resume
                    </button>
                  )}
                  <button className={styles.buttonStop} onClick={stopCrawling}>
                    Stop
                  </button>
                </>
              )}
              <button className={styles.buttonReset} onClick={resetCrawler}>
                Reset
              </button>
            </div>
          </div>

          {stats && (
            <>
              <div className={styles.statsGrid}>
                <StatsCard title="Status" value={stats.is_crawling ? (stats.is_paused ? 'Paused' : 'Active') : 'Inactive'} type="status" />
                <StatsCard title="Active Threads" value={stats.active_threads} type="number" />
                <StatsCard title="Queue Size" value={stats.queue_size} type="number" />
                <StatsCard title="Crawled URLs" value={stats.crawled_count} type="number" />
                <StatsCard title="Failed URLs" value={stats.failed_count} type="number" />
                <StatsCard title="Success Rate" value={stats.crawled_count > 0 ? Math.round((stats.crawled_count / (stats.crawled_count + stats.failed_count)) * 100) + '%' : '0%'} type="percentage" />
              </div>

              <div className={styles.progressSection}>
                <h3>Crawling Progress</h3>
                <CrawlProgress 
                  crawled={stats.crawled_count} 
                  failed={stats.failed_count} 
                  total={maxUrls} 
                  isActive={stats.is_crawling}
                />
              </div>

              <div className={styles.tabs}>
                <button
                  className={`${styles.tab} ${activeTab === 'crawled' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('crawled')}
                >
                  Crawled URLs ({stats.crawled_count})
                </button>
                <button
                  className={`${styles.tab} ${activeTab === 'failed' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('failed')}
                >
                  Failed URLs ({stats.failed_count})
                </button>
              </div>

              <div className={styles.urlTableContainer}>
                {activeTab === 'crawled' ? (
                  <UrlTable urls={crawledUrls} type="crawled" />
                ) : (
                  <UrlTable urls={failedUrls} type="failed" />
                )}
              </div>
            </>
          )}
        </div>
      </Layout>
    </>
  );
}