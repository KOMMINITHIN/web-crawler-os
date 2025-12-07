import styles from '../styles/StatsCard.module.css';

export default function StatsCard({ title, value, type }) {
  const getCardClass = () => {
    switch (type) {
      case 'status':
        return value === 'Active' ? styles.statusActive : styles.statusInactive;
      case 'percentage':
        return styles.percentage;
      default:
        return styles.default;
    }
  };

  return (
    <div className={`${styles.statsCard} ${getCardClass()}`}>
      <h3 className={styles.statsTitle}>{title}</h3>
      <p className={styles.statsValue}>{value}</p>
    </div>
  );
}