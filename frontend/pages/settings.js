import { useState, useEffect } from 'react';
import Head from 'next/head';
import Layout from '../components/Layout';
import styles from '../styles/Settings.module.css';

export default function Settings() {
  const [settings, setSettings] = useState({
    maxThreads: 5,
    maxUrls: 100,
    rateLimitDelay: 1000,
    rateLimitRequests: 10,
    userAgent: 'w-crawl/1.0',
    timeout: 30000,
    maxRetries: 3,
    crawlDelay: 1000,
    respectRobotsTxt: true,
    followRedirects: true,
    maxRedirects: 5,
    contentTypes: ['text/html', 'text/plain'],
    saveContent: true,
    saveMetadata: true,
    databasePath: './crawler.db',
    logLevel: 'INFO'
  });

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({ ...prev, ...data }));
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveSettings = async () => {
    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error saving settings. Please try again.');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Error saving settings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearDatabase = async () => {
    if (!confirm('Are you sure you want to delete all crawled data? This action cannot be undone.')) {
      return;
    }
    
    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/reset', {
        method: 'POST',
      });

      if (response.ok) {
        setMessage('Database cleared successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error clearing database. Please try again.');
      }
    } catch (error) {
      console.error('Error clearing database:', error);
      setMessage('Error clearing database. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetSettings = () => {
    setSettings({
      maxThreads: 5,
      maxUrls: 100,
      rateLimitDelay: 1000,
      rateLimitRequests: 10,
      userAgent: 'w-crawl/1.0',
      timeout: 30000,
      maxRetries: 3,
      crawlDelay: 1000,
      respectRobotsTxt: true,
      followRedirects: true,
      maxRedirects: 5,
      contentTypes: ['text/html', 'text/plain'],
      saveContent: true,
      saveMetadata: true,
      databasePath: './crawler.db',
      logLevel: 'INFO'
    });
  };

  return (
    <>
      <Head>
        <title>Settings - w-crawl</title>
        <meta name="description" content="Configure your web crawler settings" />
      </Head>

      <Layout>
        <div className={styles.settings}>
          <div className={styles.header}>
            <h1 className={styles.title}>Settings</h1>
            <p className={styles.subtitle}>Configure your web crawler behavior and preferences</p>
          </div>

          {message && (
            <div className={`${styles.message} ${message.includes('Error') ? styles.error : styles.success}`}>
              {message}
            </div>
          )}

          <div className={styles.settingsGrid}>
            {/* Crawling Settings */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Crawling Configuration</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  Maximum Threads
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={settings.maxThreads}
                    onChange={(e) => updateSetting('maxThreads', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Maximum URLs to Crawl
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={settings.maxUrls}
                    onChange={(e) => updateSetting('maxUrls', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Crawl Delay (ms)
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    value={settings.crawlDelay}
                    onChange={(e) => updateSetting('crawlDelay', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>
              </div>
            </div>

            {/* Rate Limiting */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Rate Limiting</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  Requests per Second
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.rateLimitRequests}
                    onChange={(e) => updateSetting('rateLimitRequests', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Delay between Requests (ms)
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    value={settings.rateLimitDelay}
                    onChange={(e) => updateSetting('rateLimitDelay', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>
              </div>
            </div>

            {/* Network Settings */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Network Settings</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  User Agent
                  <input
                    type="text"
                    value={settings.userAgent}
                    onChange={(e) => updateSetting('userAgent', e.target.value)}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Timeout (ms)
                  <input
                    type="number"
                    min="1000"
                    max="120000"
                    value={settings.timeout}
                    onChange={(e) => updateSetting('timeout', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Maximum Retries
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={settings.maxRetries}
                    onChange={(e) => updateSetting('maxRetries', parseInt(e.target.value))}
                    className={styles.settingInput}
                  />
                </label>
              </div>
            </div>

            {/* Redirect Settings */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Redirect Handling</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingCheckbox}>
                  <input
                    type="checkbox"
                    checked={settings.followRedirects}
                    onChange={(e) => updateSetting('followRedirects', e.target.checked)}
                  />
                  Follow Redirects
                </label>

                <label className={styles.settingLabel}>
                  Maximum Redirects
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={settings.maxRedirects}
                    onChange={(e) => updateSetting('maxRedirects', parseInt(e.target.value))}
                    className={styles.settingInput}
                    disabled={!settings.followRedirects}
                  />
                </label>
              </div>
            </div>

            {/* Content Settings */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Content Settings</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingCheckbox}>
                  <input
                    type="checkbox"
                    checked={settings.respectRobotsTxt}
                    onChange={(e) => updateSetting('respectRobotsTxt', e.target.checked)}
                  />
                  Respect robots.txt
                </label>

                <label className={styles.settingCheckbox}>
                  <input
                    type="checkbox"
                    checked={settings.saveContent}
                    onChange={(e) => updateSetting('saveContent', e.target.checked)}
                  />
                  Save Page Content
                </label>

                <label className={styles.settingCheckbox}>
                  <input
                    type="checkbox"
                    checked={settings.saveMetadata}
                    onChange={(e) => updateSetting('saveMetadata', e.target.checked)}
                  />
                  Save Metadata
                </label>
              </div>
            </div>

            {/* Database Settings */}
            <div className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Database Settings</h2>

              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  Database Path
                  <input
                    type="text"
                    value={settings.databasePath}
                    onChange={(e) => updateSetting('databasePath', e.target.value)}
                    className={styles.settingInput}
                  />
                </label>

                <label className={styles.settingLabel}>
                  Log Level
                  <select
                    value={settings.logLevel}
                    onChange={(e) => updateSetting('logLevel', e.target.value)}
                    className={styles.settingSelect}
                  >
                    <option value="DEBUG">Debug</option>
                    <option value="INFO">Info</option>
                    <option value="WARNING">Warning</option>
                    <option value="ERROR">Error</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button
              onClick={clearDatabase}
              className={`${styles.actionButton}`}
              disabled={isLoading}
              style={{ backgroundColor: '#dc3545', color: 'white', marginRight: 'auto' }}
            >
              Clear Database
            </button>

            <button
              onClick={resetSettings}
              className={`${styles.actionButton} ${styles.secondary}`}
              disabled={isLoading}
            >
              Reset to Defaults
            </button>

            <button
              onClick={saveSettings}
              className={`${styles.actionButton} ${styles.primary}`}
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </Layout>
    </>
  );
}
