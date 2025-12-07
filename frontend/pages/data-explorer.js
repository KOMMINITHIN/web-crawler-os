import { useState, useEffect } from 'react';
import Head from 'next/head';
import Layout from '../components/Layout';
import UrlTable from '../components/UrlTable';
import ExportButton from '../components/ExportButton';
import styles from '../styles/DataExplorer.module.css';

export default function DataExplorer() {
  const [urls, setUrls] = useState([]);
  const [filteredUrls, setFilteredUrls] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('crawled_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUrls, setTotalUrls] = useState(0);

  useEffect(() => {
    fetchUrls();
  }, [currentPage, sortBy, sortOrder]);

  useEffect(() => {
    filterUrls();
  }, [urls, searchTerm, statusFilter]);

  const fetchUrls = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: 50,
        sort_by: sortBy,
        sort_order: sortOrder
      });

      const response = await fetch(`http://localhost:5000/api/urls?${params}`);
      const data = await response.json();

      setUrls(data.urls || []);
      setTotalPages(data.total_pages || 1);
      setTotalUrls(data.total_urls || 0);
    } catch (error) {
      console.error('Error fetching URLs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterUrls = () => {
    let filtered = urls;

    if (searchTerm) {
      filtered = filtered.filter(url =>
        url.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (url.title && url.title.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(url => url.status_code === parseInt(statusFilter));
    }

    setFilteredUrls(filtered);
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const exportData = async (format) => {
    try {
      const response = await fetch(`http://localhost:5000/api/export?format=${format}&search=${searchTerm}&status=${statusFilter}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crawled-data.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  return (
    <>
      <Head>
        <title>Data Explorer - w-crawl</title>
        <meta name="description" content="Explore and analyze your crawled web data" />
      </Head>

      <Layout>
        <div className={styles.dataExplorer}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <h1 className={styles.title}>Data Explorer</h1>
              <p className={styles.description}>
                Explore, filter, and analyze your crawled web data with advanced search and sorting capabilities.
              </p>
              <div className={styles.stats}>
                <div className={styles.stat}>
                  <span className={styles.statValue}>{totalUrls}</span>
                  <span className={styles.statLabel}>Total URLs</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statValue}>{filteredUrls.length}</span>
                  <span className={styles.statLabel}>Filtered</span>
                </div>
              </div>
            </div>
            <div className={styles.actions}>
              <ExportButton onExport={exportData} />
            </div>
          </div>

          <div className={styles.filters}>
            <div className={styles.searchContainer}>
              <input
                type="text"
                placeholder="Search URLs or titles..."
                value={searchTerm}
                onChange={handleSearch}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.filterContainer}>
              <select
                value={statusFilter}
                onChange={handleStatusFilter}
                className={styles.filterSelect}
              >
                <option value="all">All Status Codes</option>
                <option value="200">200 - OK</option>
                <option value="404">404 - Not Found</option>
                <option value="500">500 - Server Error</option>
                <option value="301">301 - Moved Permanently</option>
                <option value="302">302 - Found</option>
              </select>
            </div>

            <div className={styles.sortContainer}>
              <span className={styles.sortLabel}>Sort by:</span>
              <button
                onClick={() => handleSort('crawled_at')}
                className={`${styles.sortButton} ${sortBy === 'crawled_at' ? styles.active : ''}`}
              >
                Date {sortBy === 'crawled_at' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => handleSort('status_code')}
                className={`${styles.sortButton} ${sortBy === 'status_code' ? styles.active : ''}`}
              >
                Status {sortBy === 'status_code' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => handleSort('url')}
                className={`${styles.sortButton} ${sortBy === 'url' ? styles.active : ''}`}
              >
                URL {sortBy === 'url' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
            </div>
          </div>

          <div className={styles.resultsInfo}>
            <p className={styles.resultsText}>
              Showing {filteredUrls.length} of {totalUrls} URLs
              {searchTerm && ` matching "${searchTerm}"`}
              {statusFilter !== 'all' && ` with status ${statusFilter}`}
            </p>
          </div>

          <div className={styles.tableContainer}>
            {isLoading ? (
              <div className={styles.loading}>
                <div className={styles.spinner}></div>
                <p>Loading data...</p>
              </div>
            ) : (
              <UrlTable
                urls={filteredUrls}
                onSort={handleSort}
                sortBy={sortBy}
                sortOrder={sortOrder}
              />
            )}
          </div>

          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={styles.pageButton}
              >
                Previous
              </button>

              <span className={styles.pageInfo}>
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={styles.pageButton}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}
