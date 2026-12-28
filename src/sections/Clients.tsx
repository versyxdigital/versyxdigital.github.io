import { selectedClients } from '../content';
import { ClientGlyph } from './ClientGlyph';
import styles from './Clients.module.css';

/**
 * Compact monochrome credibility strip positioned directly beneath the hero,
 * giving Milton Keynes City Council prominent first placement.
 */
export function Clients() {
  if (selectedClients.length === 0) return null;

  return (
    <section id="clients" className={styles.section} aria-labelledby="clients-title">
      <div className="container">
        <div className={styles.bar}>
          <h2 id="clients-title" className={`mono ${styles.label}`}>
            Selected clients
          </h2>

          <ul className={styles.list}>
            {selectedClients.map((client, index) => (
              <li key={client.name} className={`${styles.item} ${index === 0 ? styles.itemPrimary : ''}`}>
                {client.logo ? (
                  <img
                    className={styles.logo}
                    src={client.logo}
                    alt={client.name}
                    width="180"
                    height="45"
                    decoding="async"
                  />
                ) : (
                  <span className={styles.wordmark}>
                    {client.glyph && <ClientGlyph id={client.glyph} />}
                    <span data-mark={client.mark}>{client.name}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
