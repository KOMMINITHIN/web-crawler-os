import Link from 'next/link';
import styles from '../styles/Header.module.css';

export default function Header({ onMenuClick }) {
  return (
    <header className={styles.header}>
      <button className={styles.menuButton} onClick={onMenuClick}>
        <span></span>
        <span></span>
        <span></span>
      </button>
      <Link href="/" className={styles.headerTitle}>
        <h1>w-crawl</h1>
      </Link>
      <div className={styles.headerActions}>
        {/* Space for future actions if needed */}
      </div>
    </header>
  );
}