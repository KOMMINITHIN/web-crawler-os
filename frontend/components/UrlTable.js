import React, { useState } from 'react';
import styles from '../styles/UrlTable.module.css';

export default function UrlTable({ urls, type }) {
  const [expandedRows, setExpandedRows] = useState(new Set());

  const toggleRowExpansion = (index) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(index)) {
      newExpandedRows.delete(index);
    } else {
      newExpandedRows.add(index);
    }
    setExpandedRows(newExpandedRows);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className={styles.urlTableContainer}>
      <table className={styles.urlTable}>
        <thead>
          <tr>
            <th>URL</th>
            {type === 'crawled' && <th>Title</th>}
            <th>{type === 'crawled' ? 'Status' : 'Error'}</th>
            <th>{type === 'crawled' ? 'Crawl Time' : 'Attempt Time'}</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {urls.length > 0 ? (
            urls.map((url, index) => (
              <React.Fragment key={index}>
                <tr className={styles.urlRow}>
                  <td className={styles.urlCell}>
                    <a href={url.url} target="_blank" rel="noopener noreferrer">
                      {url.url}
                    </a>
                  </td>
                  {type === 'crawled' && (
                    <td>{url.title || 'No Title'}</td>
                  )}
                  <td>
                    {type === 'crawled' ? (
                      <span className={`${styles.statusBadge} ${styles[`status_${url.status_code}`]}`}>
                        {url.status_code}
                      </span>
                    ) : (
                      <span className={styles.errorMessage}>{url.error}</span>
                    )}
                  </td>
                  <td>{formatTime(type === 'crawled' ? url.crawl_time : url.attempt_time)}</td>
                  <td>
                    <button 
                      className={styles.expandButton}
                      onClick={() => toggleRowExpansion(index)}
                    >
                      {expandedRows.has(index) ? 'Hide' : 'Show'} Details
                    </button>
                  </td>
                </tr>
                {expandedRows.has(index) && type === 'crawled' && (
                  <tr className={styles.detailsRow}>
                    <td colSpan="5">
                      <div className={styles.urlDetails}>
                        {url.content && (
                          <div className={styles.contentSection}>
                            <h4>Extracted Content</h4>
                            {Object.entries(url.content).map(([key, value]) => (
                              <div key={key} className={styles.contentItem}>
                                <h5>{key.charAt(0).toUpperCase() + key.slice(1)}</h5>
                                {key === 'text' && (
                                  <p className={styles.textContent}>{value.substring(0, 200)}...</p>
                                )}
                                {key === 'images' && (
                                  <div className={styles.imageList}>
                                    {value.slice(0, 3).map((img, i) => (
                                      <div key={i} className={styles.imageItem}>
                                        <img src={img.src} alt={img.alt} />
                                        <p>{img.alt}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {key === 'links' && (
                                  <ul className={styles.linkList}>
                                    {value.slice(0, 5).map((link, i) => (
                                      <li key={i}>
                                        <a href={link.url} target="_blank" rel="noopener noreferrer">
                                          {link.text || link.url}
                                        </a>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                                {key === 'metadata' && (
                                  <div className={styles.metadataList}>
                                    {Object.entries(value).map(([k, v]) => (
                                      <div key={k} className={styles.metadataItem}>
                                        <span className={styles.metadataKey}>{k}:</span>
                                        <span className={styles.metadataValue}>{v}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {url.analysis && (
                          <div className={styles.analysisSection}>
                            <h4>Content Analysis</h4>
                            <div className={styles.analysisItem}>
                              <span className={styles.analysisLabel}>Sentiment:</span>
                              <span className={styles.analysisValue}>
                                Polarity: {url.analysis.sentiment?.polarity?.toFixed(2)}, 
                                Subjectivity: {url.analysis.sentiment?.subjectivity?.toFixed(2)}
                              </span>
                            </div>
                            <div className={styles.analysisItem}>
                              <span className={styles.analysisLabel}>Language:</span>
                              <span className={styles.analysisValue}>{url.analysis.language}</span>
                            </div>
                            <div className={styles.analysisItem}>
                              <span className={styles.analysisLabel}>Readability:</span>
                              <span className={styles.analysisValue}>{url.analysis.readability?.toFixed(2)} words/sentence</span>
                            </div>
                            <div className={styles.analysisItem}>
                              <span className={styles.analysisLabel}>Top Words:</span>
                              <div className={styles.wordFrequency}>
                                {url.analysis.word_frequency?.slice(0, 5).map(([word, count]) => (
                                  <span key={word} className={styles.wordTag}>{word} ({count})</span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))
          ) : (
            <tr>
              <td colSpan={type === 'crawled' ? 5 : 4} className={styles.noData}>
                No {type} URLs yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}