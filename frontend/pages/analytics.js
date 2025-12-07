import { useState, useEffect } from 'react';
import Head from 'next/head';
import Layout from '../components/Layout';
import Chart from '../components/Chart';
import ExportButton from '../components/ExportButton';
import styles from '../styles/Analytics.module.css';

export default function Analytics() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/analytics');
      const data = await response.json();
      setAnalyticsData(data);
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className={styles.loading}>Loading analytics...</div>
      </Layout>
    );
  }

  if (!analyticsData) {
    return (
      <Layout>
        <div className={styles.error}>No analytics data available</div>
      </Layout>
    );
  }

  return (
    <>
      <Head>
        <title>Analytics - w-crawl</title>
        <meta name="description" content="Analyze your crawled data with advanced visualizations" />
      </Head>

      <Layout>
        <div className={styles.analytics}>
          <div className={styles.header}>
            <h1 className={styles.title}>Analytics Dashboard</h1>
            <div className={styles.exportButtons}>
              <ExportButton format="json" />
              <ExportButton format="csv" />
            </div>
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <h3>Total Crawled</h3>
              <p className={styles.statValue}>{analyticsData.stats.total_crawled}</p>
            </div>
            <div className={styles.statCard}>
              <h3>Unique URLs</h3>
              <p className={styles.statValue}>{analyticsData.stats.unique_urls}</p>
            </div>
            <div className={styles.statCard}>
              <h3>Avg Status Code</h3>
              <p className={styles.statValue}>{Math.round(analyticsData.stats.avg_status_code)}</p>
            </div>
            <div className={styles.statCard}>
              <h3>First Crawl</h3>
              <p className={styles.statValue}>
                {new Date(analyticsData.stats.first_crawl).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className={styles.chartsContainer}>
            <Chart
              type="pie"
              data={analyticsData.status_distribution}
              dataKey="count"
              nameKey="status_code"
              title="Status Code Distribution"
              height={350}
            />

            <Chart
              type="line"
              data={analyticsData.hourly_distribution}
              dataKey="count"
              nameKey="hour"
              title="Hourly Crawl Distribution"
              height={350}
            />

            <Chart
              type="bar"
              data={analyticsData.domain_distribution}
              dataKey="count"
              nameKey="domain"
              title="Top Domains Crawled"
              height={350}
            />
          </div>
        </div>
      </Layout>
    </>
  );
}