import styles from '../styles/CrawlProgress.module.css';

export default function CrawlProgress({ crawled, failed, total, isActive }) {
  const progress = total > 0 ? (crawled / total) * 100 : 0;
  const failedPercentage = total > 0 ? (failed / total) * 100 : 0;

  return (
    <div className={styles.progressContainer}>
      <div className={styles.progressBar}>
        <div 
          className={`${styles.progressFill} ${isActive ? styles.active : ''}`}
          style={{ width: `${progress}%` }}
        ></div>
        <div 
          className={styles.failedFill}
          style={{ width: `${failedPercentage}%` }}
        ></div>
      </div>
      <div className={styles.progressStats}>
        <div className={styles.progressStat}>
          <span className={styles.progressLabel}>Crawled:</span>
          <span className={styles.progressValue}>{crawled}</span>
        </div>
        <div className={styles.progressStat}>
          <span className={styles.progressLabel}>Failed:</span>
          <span className={styles.progressValue}>{failed}</span>
        </div>
        <div className={styles.progressStat}>
          <span className={styles.progressLabel}>Total:</span>
          <span className={styles.progressValue}>{total}</span>
        </div>
        <div className={styles.progressStat}>
          <span className={styles.progressLabel}>Progress:</span>
          <span className={styles.progressValue}>{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
}