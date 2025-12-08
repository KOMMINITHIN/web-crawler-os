import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import styles from '../styles/Landing.module.css';

export default function Landing() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <>
      <Head>
        <title>w-crawl - Advanced Multi-Threaded Web Crawling</title>
        <meta name="description" content="Professional web crawler with multi-threading, content extraction, and advanced analytics" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className={styles.container}>
        <header className={`${styles.header} ${isLoaded ? styles.loaded : ''}`}>
          <div className={styles.logo}>
            <div className={styles.logoIcon}></div>
            <span className={styles.logoText}>w-crawl</span>
          </div>
          <nav className={styles.nav}>
            <Link href="/dashboard" className={styles.navLink}>
              Dashboard
            </Link>
            <Link href="/settings" className={styles.navLink}>
              Settings
            </Link>
          </nav>
        </header>

        <main className={styles.main}>
          <section className={styles.hero}>
            <div className={styles.heroContent}>
              <h1 className={styles.heroTitle}>
                <span className={styles.highlight}>Multi-Threaded</span> Web Crawler
              </h1>
              <p className={styles.heroDescription}>
                A powerful OS project implementing concurrent web crawling with thread pools, 
                automatic state persistence, and resume capability. Built with Python threading 
                and SQLite for reliable data storage.
              </p>
              <div className={styles.heroButtons}>
                <Link href="/dashboard" className={`${styles.button} ${styles.primary}`}>
                  Get Started
                </Link>
                <a href="#features" className={`${styles.button} ${styles.secondary}`}>Learn More</a>
              </div>
            </div>
            <div className={styles.heroVisual}>
              <div className={styles.crawlerAnimation}>
                <div className={styles.node}></div>
                <div className={styles.node}></div>
                <div className={styles.node}></div>
                <div className={styles.node}></div>
                <div className={styles.node}></div>
                <div className={styles.connections}></div>
              </div>
            </div>
          </section>

          <section id="features" className={styles.features}>
            <div className={styles.container}>
              <h2 className={styles.sectionTitle}>Powerful Features</h2>
              <div className={styles.featureGrid}>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>Multi-Threading</h3>
                  <p className={styles.featureDescription}>
                    Uses Python threading module with configurable thread pools (1-20 threads). 
                    Each thread independently fetches URLs from a shared queue, maximizing crawl speed.
                  </p>
                </div>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>Resume Capability</h3>
                  <p className={styles.featureDescription}>
                    Automatically saves crawl state to SQLite database. Pending URLs are preserved 
                    and loaded on restart, allowing crawling to continue from where it stopped.
                  </p>
                </div>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>Thread-Safe Queue</h3>
                  <p className={styles.featureDescription}>
                    Built with Python's queue.Queue for thread-safe URL management. Thread locks 
                    protect shared resources to prevent race conditions.
                  </p>
                </div>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>SQLite Persistence</h3>
                  <p className={styles.featureDescription}>
                    All crawled URLs, failed attempts, and pending queue stored in SQLite. 
                    Data persists across sessions for complete crawl history.
                  </p>
                </div>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>Rate Limiting</h3>
                  <p className={styles.featureDescription}>
                    Configurable request limits prevent server overload. Set max requests per 
                    second and delay between requests for respectful crawling.
                  </p>
                </div>
                <div className={styles.featureCard}>
                  <div className={styles.featureIcon}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill="white"/>
                    </svg>
                  </div>
                  <h3 className={styles.featureTitle}>Content Extraction</h3>
                  <p className={styles.featureDescription}>
                    Extract text, images, links, metadata using BeautifulSoup. Content analysis 
                    includes word count, readability scores, and keyword extraction.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.cta}>
            <div className={styles.container}>
              <h2 className={styles.ctaTitle}>Ready to start crawling?</h2>
              <p className={styles.ctaDescription}>
                Get started with our powerful web crawler and unlock the potential of web data.
              </p>
              <Link href="/dashboard" className={`${styles.button} ${styles.primary} ${styles.large}`}>
                Launch Dashboard
              </Link>
            </div>
          </section>
        </main>

        <footer className={styles.footer}>
          <div className={styles.footerContainer}>
            <div className={styles.footerTop}>
              <div className={styles.footerBrand}>
                <div className={styles.footerLogo}>
                  <svg className={styles.footerLogoIcon} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
                  </svg>
                  <span className={styles.footerLogoText}>w-crawl</span>
                </div>
                <p className={styles.footerTagline}>Professional multi-threaded web crawling solution</p>
              </div>
              
              <div className={styles.footerLinksSection}>
                <div className={styles.footerLinkGroup}>
                  <h4 className={styles.footerLinkTitle}>Product</h4>
                  <Link href="/dashboard" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" fill="currentColor"/>
                    </svg>
                    Dashboard
                  </Link>
                  <Link href="/settings" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" fill="currentColor"/>
                    </svg>
                    Settings
                  </Link>
                </div>
                
                <div className={styles.footerLinkGroup}>
                  <h4 className={styles.footerLinkTitle}>Resources</h4>
                  <a href="#" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="currentColor"/>
                    </svg>
                    Documentation
                  </a>
                  <a href="#" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" fill="currentColor"/>
                    </svg>
                    API Reference
                  </a>
                  <Link href="/settings" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" fill="currentColor"/>
                    </svg>
                    Settings
                  </Link>
                </div>
                
                <div className={styles.footerLinkGroup}>
                  <h4 className={styles.footerLinkTitle}>Connect</h4>
                  <a href="https://github.com" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" fill="currentColor"/>
                    </svg>
                    GitHub
                  </a>
                  <a href="mailto:support@w-crawl.com" className={styles.footerLink}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" fill="currentColor"/>
                    </svg>
                    Support
                  </a>
                </div>
              </div>
            </div>
            
            <div className={styles.footerDivider}></div>
            
            <div className={styles.footerBottom}>
              <p className={styles.copyright}>&copy; {new Date().getFullYear()} w-crawl. All rights reserved.</p>
              <div className={styles.footerSocials}>
                <a href="#" className={styles.socialLink} aria-label="Twitter">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>
                <a href="#" className={styles.socialLink} aria-label="LinkedIn">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}