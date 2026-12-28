import { isPending, services } from '../content';
import styles from './Services.module.css';

export function Services() {
  return (
    <section id="services" className={styles.section} aria-labelledby="services-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.lead}>
          <p className="eyebrow">Services</p>
          <h2 id="services-title" className={styles.heading}>
            How we can help.
          </h2>
        </div>

        <ul className={styles.list}>
          {services.map((service) => (
            <li key={service.id} className={styles.row}>
              <div className={styles.rowHeader}>
                <h3 className={styles.rowTitle}>{service.heading}</h3>
                <span className={`mono ${styles.rowCategory}`}>{service.name}</span>
              </div>
              {!isPending(service.summary) && <p className={styles.rowBody}>{service.summary}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
