import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Sidebar from './Sidebar';
import Header from './Header';
import styles from '../styles/Layout.module.css';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Close sidebar when route changes
    setSidebarOpen(false);
  }, [router.pathname]);

  return (
    <div className={styles.layout}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className={`${styles.mainContent} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className={styles.pageContainer}>
          {children}
        </main>
      </div>
    </div>
  );
}