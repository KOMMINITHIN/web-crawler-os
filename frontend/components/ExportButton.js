import { useState } from 'react';
import styles from '../styles/ExportButton.module.css';

export default function ExportButton({ format, onExport }) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (onExport) {
      // Use custom export handler if provided
      onExport(format);
      return;
    }

    if (!format) {
      console.error('Export format not specified');
      alert('Export format not specified. Please try again.');
      return;
    }

    setIsExporting(true);
    try {
      const response = await fetch(`http://localhost:5000/api/export/${format}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `crawled_data.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error(`Error exporting ${format}:`, error);
      alert(`Failed to export ${format.toUpperCase()}. Please try again.`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      className={`${styles.exportTrigger} ${isExporting ? styles.loading : ''}`}
      onClick={handleExport}
      disabled={isExporting}
    >
      <span className={styles.exportIcon}></span>
      <span className={styles.exportLabel}>
        {isExporting ? 'Exporting...' : (format ? `Export as ${format.toUpperCase()}` : 'Export Data')}
      </span>
    </button>
  );
}