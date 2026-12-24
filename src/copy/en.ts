import type { Copy } from './de';

const legal: Copy['legal'] = {
  legalNotice: [
    {
      heading: 'Information pursuant to Section 5 DDG (German Digital Services Act)',
      blocks: [['{name}', '{address}', 'Germany']],
    },
    { heading: 'Contact', blocks: [['Email: {email}', 'Phone: {phone}']] },
  ],
  privacy: [
    {
      heading: '1. Controller',
      blocks: [['{name}', '{address}', 'Germany', 'Email: {email}', 'Phone: {phone}']],
    },
    {
      heading: '2. In short',
      blocks: [
        'This website sets no cookies, embeds no third-party services and has no contact form. Fonts and images are loaded from its own web space.',
      ],
    },
    {
      heading: '3. Hosting and server log files',
      blocks: [
        'The website is hosted by IONOS SE, Elgendorfer Str. 57, 56410 Montabaur, Germany. IONOS processes the data on my behalf (Art. 28 GDPR).',
        'When you visit, your IP address is processed technically in order to deliver the page. In the log files it appears only in anonymised form. The following is also logged: requested page or file, time, referrer, browser, operating system and device type. The purpose is secure and error-free operation. The legal basis is Art. 6(1)(f) GDPR. Log data is kept for no longer than 8 weeks.',
        'IONOS also uses this data to produce access statistics without cookies. For this purpose, the IP address is anonymised immediately after transmission and used only to determine the approximate location of access. The legal basis is Art. 6(1)(f) GDPR (improving the website).',
      ],
    },
    {
      heading: '4. Contact by email and phone',
      blocks: [
        'If you email me, call me or leave a message on the answering machine, I process your details (e.g. name, email address, phone number, content of the message) to handle your enquiry. The legal basis is Art. 6(1)(b) GDPR if it concerns a contract or steps prior to one, otherwise Art. 6(1)(f) GDPR (answering enquiries). Emails are received and stored via IONOS.',
        'I delete the data once the matter is settled, unless statutory retention periods require otherwise.',
      ],
    },
    {
      heading: '5. Colour scheme',
      blocks: [
        'If you switch between the light and dark colour scheme, your browser stores the choice for the current browser session in this tab (session storage). It is not sent to me and is deleted when you close the tab. Storing it is strictly necessary for the function you requested (Section 25(2) no. 2 TDDDG).',
      ],
    },
    {
      heading: '6. Links to other websites',
      blocks: [
        "Links to LinkedIn and GitHub are plain links. No data is transferred until you click them. The respective provider's privacy policy then applies.",
      ],
    },
    {
      heading: '7. Your rights',
      blocks: [
        'You have the right of access, rectification, erasure, restriction of processing and data portability (Art. 15 to 18 and 20 GDPR).',
        { subheading: 'Right to object (Art. 21 GDPR)' },
        '**You may object at any time, on grounds relating to your particular situation, to processing based on Art. 6(1)(f) GDPR.** I will then stop processing the data unless there are compelling legitimate grounds that override your interests, or the processing serves to establish, exercise or defend legal claims.',
        { subheading: 'Right to lodge a complaint' },
        'You also have the right to lodge a complaint with a supervisory authority, for example the Hessian Commissioner for Data Protection and Freedom of Information, Postfach 3163, 65021 Wiesbaden, Germany, poststelle@datenschutz.hessen.de.',
        'Last updated: December 2026',
      ],
    },
  ],
};

export const en: Copy = {
  legal,
  pages: {
    home: {
      title: 'Alexander Summa – Web Development & Design in Frankfurt',
      heading: 'Development x Design',
    },
    legalNotice: { title: 'Imprint – Alexander Summa', heading: 'Imprint' },
    privacy: { title: 'Privacy Policy – Alexander Summa', heading: 'Privacy Policy' },
    notFound: {
      title: '404: Page not found – Alexander Summa',
      heading: 'Sorry, nothing to see here.',
    },
  },
  social: {
    title: 'Alexander Summa – Development × Design',
    description:
      'Concept, design, development and hosting for websites, web applications and apps. Good UI/UX included.',
    imageAlt:
      'Development × Design. Planning a web project? Count me in! Alexander Summa, www.alexandersumma.de',
    locale: 'en_US',
  },
  structuredData: {
    jobTitle: 'Web Developer & Designer',
    knowsAbout: [
      'Web development',
      'Web design',
      'UI/UX design',
      'Web applications',
      'App development',
      'Website operations',
    ],
  },
  tagline: ['Planning a web project?', 'Count me in!'],
  lead: 'Concept, design, development and hosting for websites, web applications and apps. Good UI/UX included. *',
  footnote: '* Now and then I also make a logo or an icon\u00a0;\u2060-\u2060)',
  moreInfo: 'More about me:',
  getInTouch: 'Get in touch:',
  writeEmail: 'Write an email',
  mailSubject: 'Enquiry via alexandersumma.de',
  call: 'Call',
  newTab: '(opens in a new tab)',
  notFound: { text: '404: Page not found', homeLink: 'Back to home' },
  toggleTheme: 'Dark Mode',
  otherLanguage: 'Deutsch',
  homeLink: 'Home',
  languageNav: 'Language',
  mobileLanguageNav: 'Language selection',
  legalNav: 'Legal',
};
