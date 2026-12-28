/**
 * Clients shown in the "Selected clients" strip beneath the hero.
 *
 * Real clients only, each named with their permission. Set `featured: true` to
 * include a client in the compact homepage strip; Milton Keynes City Council
 * takes prominent first placement.
 *
 * A client can have an SVG logo: put the file in src/assets/clients/, import it
 * here and pass it as `logo`. Logos are shown in white to match the monochrome
 * identity. Without a logo the name is set as a restrained typographic mark.
 */
import mkccLogo from '../assets/clients/milton-keynes-city-council.svg';

export interface Client {
  name: string;
  /** Whether to show in the compact homepage "Selected clients" strip. */
  featured?: boolean;
  /** Imported SVG file: the client's own logo. Replaces the text wordmark. */
  logo?: string;
  /**
   * How the name is set while there is no logo file. These are plain type
   * treatments so the row reads as a strip of marks; they are not the clients' logos.
   */
  mark?: 'serif' | 'caps' | 'heavy' | 'mono' | 'light' | 'tight';
  /** Inline symbol drawn beside the name (see sections/ClientGlyph.tsx). */
  glyph?: ClientGlyphId;
}

export type ClientGlyphId = 'wave' | 'roof' | 'grid' | 'block' | 'pivot' | 'infinity' | 'gem' | 'crescent' | 'temptations';

// Names given by Chris Rowles on 2026-11-11 and 2026-11-16.
export const clients: Client[] = [
  // Logo file supplied by Chris Rowles. Prominent first placement.
  { name: 'Milton Keynes City Council', logo: mkccLogo, featured: true },
  { name: 'Korben', mark: 'heavy', glyph: 'block', featured: true },
  { name: 'Ganges Lounge', mark: 'serif', featured: true },
  { name: 'Amwah Property', mark: 'caps', featured: true },
  { name: 'Pivotal IQ', mark: 'mono', glyph: 'pivot', featured: false },
  { name: 'Miss Infinity Productions', mark: 'light', glyph: 'infinity', featured: false },
  { name: 'Platinum Desires', mark: 'caps', glyph: 'gem', featured: false },
  { name: 'Temptations', mark: 'serif', glyph: 'temptations', featured: false },
];

export const selectedClients: Client[] = clients.filter((client) => client.featured);
