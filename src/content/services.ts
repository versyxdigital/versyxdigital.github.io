import type { Service } from './types';

/**
 * The five services offered by Versyx Digital, ordered for prospective client
 * scanning with plain-language headings and concise explanations.
 * Which projects exemplify a service is set on each project in projects.ts
 * and derived in graph.ts.
 */
export const services: Service[] = [
  {
    id: 'webapps',
    name: 'Web development',
    heading: 'Build a web app',
    short: 'Web apps',
    tag: '01',
    summary:
      'From the first screen to the database behind it, we design and build customer portals, dashboards and internal tools.',
    record: [
      'Assisting clients in modernising their web applications, improving performance and scalability.',
      'Hands-on across the full stack: frontend, backend and infrastructure.',
    ],
  },
  {
    id: 'apis',
    name: 'API development',
    heading: 'Connect your systems',
    short: 'APIs',
    tag: '02',
    summary:
      'We build APIs and integrations so information moves between your tools without anyone having to enter it twice.',
    record: [],
  },
  {
    id: 'bugfixing',
    name: 'Bug fixing',
    heading: 'Fix an existing application',
    short: 'Bug fixing',
    tag: '03',
    summary:
      'We reproduce hard-to-pin-down bugs, trace slow requests and make targeted changes to the code you already have.',
    record: [
      'A track record of inheriting complex legacy systems, bringing them back up to standard, and shipping clean, well-tested code on top.',
    ],
  },
  {
    id: 'consulting',
    name: 'Consulting',
    heading: 'Get a second opinion',
    short: 'Consulting',
    tag: '04',
    summary:
      'We review your architecture and help you decide what to keep, what to change and where to start.',
    record: ['Provided strategic consulting on web architecture and development best practices.'],
  },
  {
    id: 'ai',
    name: 'AI integration',
    heading: 'Automate repetitive work',
    short: 'AI workflows',
    tag: '05',
    summary:
      'We help you decide where AI fits into a process, such as sorting support requests or drafting replies for a person to review.',
    record: [],
  },
];
