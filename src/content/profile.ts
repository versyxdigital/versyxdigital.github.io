import type { Profile } from './types';

/**
 * Sources: the founder's description of the studio, the Versyx Digital entry on
 * https://sentrychris.github.io/, the Versyx Digital GitHub organisation, and
 * the contact details published on the studio's MKEditor site.
 */
export const profile: Profile = {
  name: 'Versyx Digital',
  descriptor: 'UK design & development studio',
  established: 2019,
  location: 'United Kingdom',
  intro:
    'We help teams launch new products, connect the tools they already use and fix problems in existing software.',
  about: [
    'Versyx Digital is an independent UK software studio founded in 2019 by Chris Rowles. With more than twelve years of hands-on experience across frontend, backend and infrastructure, you work directly with the engineer designing and writing your software — no account managers or hand-offs.',
    'Alongside client work, we design, ship and maintain our own open-source and native applications. Working across the full stack every day keeps our architecture practical and our code easy to live with.',
  ],
  specs: [
    { label: 'Established', value: '2019' },
    { label: 'Location', value: 'United Kingdom' },
    { label: 'Experience', value: '12+ years full-stack' },
    { label: 'Model', value: 'Founder-led · Direct access' },
  ],
  founder: {
    name: 'Chris Rowles',
    note: 'Founded and run by Chris Rowles, a software engineer with twelve-plus years across frontend, backend and infrastructure.',
    links: [
      { label: 'GitHub', href: 'https://github.com/sentrychris' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/chris-rowles' },
    ],
  },
  availability: 'Tell us what you’d like to build or what’s getting in the way. A few lines are enough to start.',
  contact: {
    email: { user: 'hello', domain: 'versyx.digital' },
    note: 'Quickest replies are by email.',
    links: [
      { label: 'GitHub', display: 'github.com/versyxdigital', href: 'https://github.com/versyxdigital' },
      { label: 'Telephone', display: '+44 7522 267 722', href: 'tel:+447522267722' },
    ],
  },
  catalogueNote: 'We also make our own open-source software. Explore the interfaces and the code behind them.',
};
