import { useState } from 'react';
import { VersyxMark } from '../components/VersyxMark';
import { profile } from '../content';
import styles from './Contact.module.css';

const emailAddress = `${profile.contact.email.user}@${profile.contact.email.domain}`;
const copyrightYear = 2026;

export function Contact() {
  const [copied, setCopied] = useState(false);

  const phoneLink = profile.contact.links.find((link) => link.href.startsWith('tel:'));
  const githubLink = profile.contact.links.find((link) => link.href.includes('github.com'));

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <section id="contact" className={styles.section} aria-labelledby="contact-title">
        <div className="container">
          <div className={styles.inner}>
            <p className="eyebrow">Start a project</p>
            <h2 id="contact-title" className={styles.heading}>
              What are you working on?
            </h2>
            <p className={styles.lede}>{profile.availability}</p>

            <div className={styles.actions}>
              <a className="btn-primary" href={`mailto:${emailAddress}`}>
                <span>
                  {profile.contact.email.user}@{profile.contact.email.domain}
                </span>
              </a>

              <button type="button" className="btn-secondary" onClick={handleCopy} aria-live="polite">
                {copied ? 'Address copied' : 'Copy address'}
              </button>
            </div>

            {phoneLink && (
              <p className={styles.phoneWrap}>
                <a className={`mono ${styles.phone}`} href={phoneLink.href}>
                  {phoneLink.display}
                </a>
              </p>
            )}
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={`container ${styles.footerInner}`}>
          <a href="#top" className={styles.footerBrand} aria-label={`${profile.name}, back to top`}>
            <VersyxMark size={22} />
            <span>{profile.name}</span>
          </a>

          <div className={styles.footerLinks}>
            <span className={styles.footerMeta}>© {copyrightYear}</span>
            {githubLink && (
              <a href={githubLink.href} target="_blank" rel="noreferrer noopener me" className={styles.footerLink}>
                GitHub
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            )}
            <a href="./branding.html" className={styles.footerLink}>
              Brand guide
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
