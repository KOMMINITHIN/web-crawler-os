import { useRouter } from 'next/router';
import Link from 'next/link';
import styles from '../styles/Sidebar.module.css';

export default function Sidebar({ isOpen, onClose }) {
  const router = useRouter();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: 'dashboard' },
    { name: 'Analytics', href: '/analytics', icon: 'analytics' },
    { name: 'Data Explorer', href: '/data-explorer', icon: 'explorer' },
    { name: 'Settings', href: '/settings', icon: 'settings' },
  ];

  return (
    <>
      {isOpen && <div className={styles.sidebarOverlay} onClick={onClose} />}
      <div className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.logo}>
            <div className={styles.logoIcon}></div>
            <span className={styles.logoText}>w-crawl</span>
          </div>
          <button className={styles.closeButton} onClick={onClose}>
            <span></span>
            <span></span>
          </button>
        </div>
        
        <nav className={styles.nav}>
          <ul className={styles.navList}>
            {navigation.map((item) => (
              <li key={item.name} className={styles.navItem}>
                <Link href={item.href} className={`${styles.navLink} ${router.pathname === item.href ? styles.active : ''}`}>
                  <div className={`${styles.navIcon} ${styles[item.icon]}`}></div>
                  <span>{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}