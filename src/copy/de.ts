/** A string is a paragraph, a list of lines is an address. */
type LegalBlock = string | string[] | { subheading: string };
export type LegalSection = { heading: string; blocks: LegalBlock[] };

/* {name}, {address}, {email} and {phone} come from the config, **…** is strong. */
const legal: Record<'legalNotice' | 'privacy', LegalSection[]> = {
  legalNotice: [
    { heading: 'Angaben gemäß § 5 DDG', blocks: [['{name}', '{address}']] },
    { heading: 'Kontakt', blocks: [['E-Mail: {email}', 'Telefon: {phone}']] },
  ],
  privacy: [
    {
      heading: '1. Verantwortlicher',
      blocks: [['{name}', '{address}', 'E-Mail: {email}', 'Telefon: {phone}']],
    },
    {
      heading: '2. Kurz gesagt',
      blocks: [
        'Diese Website setzt keine Cookies, bindet keine Dienste von Drittanbietern ein und hat kein Kontaktformular. Schriften und Bilder werden vom eigenen Web\u00adspace geladen.',
      ],
    },
    {
      heading: '3. Hosting und Server-Logfiles',
      blocks: [
        'Die Website liegt bei der IONOS SE, Elgendorfer Str. 57, 56410 Montabaur. IONOS verarbeitet die Daten in meinem Auftrag (Art. 28 DSGVO).',
        'Beim Aufruf wird Ihre IP-Adresse technisch verarbeitet, um die Seite auszuliefern. In den Logfiles steht sie nur anonymisiert. Außerdem werden protokolliert: aufgerufene Seite oder Datei, Uhrzeit, Referrer, Browser, Betriebssystem und Gerätetyp. Zweck ist der sichere und fehlerfreie Betrieb. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Die Logdaten werden höchstens 8 Wochen aufbewahrt.',
        'IONOS erstellt aus diesen Daten außerdem eine Zugriffsstatistik ohne Cookies. Die IP-Adresse wird dafür direkt nach der Übermittlung anonymisiert und nur zur Bestimmung des ungefähren Zugriffsorts genutzt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Verbesserung der Website).',
      ],
    },
    {
      heading: '4. Kontakt per E-Mail und Telefon',
      blocks: [
        'Wenn Sie mir schreiben, mich anrufen oder auf den Anrufbeantworter sprechen, verarbeite ich Ihre Angaben (z. B. Name, E-Mail-Adresse, Telefonnummer, Inhalt der Nachricht), um Ihr Anliegen zu bearbeiten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, wenn es um einen Auftrag oder dessen Anbahnung geht, sonst Art. 6 Abs. 1 lit. f DSGVO (Beantwortung von Anfragen). E-Mails werden über IONOS empfangen und gespeichert.',
        'Ich lösche die Daten, sobald das Anliegen erledigt ist, sofern keine gesetzlichen Aufbewahrungsfristen entgegenstehen.',
      ],
    },
    {
      heading: '5. Farbschema',
      blocks: [
        'Wenn Sie zwischen hellem und dunklem Farbschema wechseln, speichert Ihr Browser die Wahl für die laufende Browser-Sitzung in diesem Tab (Session Storage). Sie wird nicht an mich übertragen und beim Schließen des Tabs gelöscht. Die Speicherung ist für die von Ihnen gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).',
      ],
    },
    {
      heading: '6. Links zu anderen Websites',
      blocks: [
        'Links zu LinkedIn und GitHub sind einfache Links. Daten werden erst übertragen, wenn Sie sie anklicken. Dann gelten die Datenschutzhinweise des jeweiligen Anbieters.',
      ],
    },
    {
      heading: '7. Ihre Rechte',
      blocks: [
        'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit (Art. 15 bis 18 und 20 DSGVO).',
        { subheading: 'Widerspruchsrecht (Art. 21 DSGVO)' },
        '**Verarbeitungen auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO können Sie jederzeit aus Gründen, die sich aus Ihrer besonderen Situation ergeben, widersprechen.** Ich verarbeite die Daten dann nicht mehr, es sei denn, es gibt zwingende schutzwürdige Gründe, die Ihre Interessen überwiegen, oder die Verarbeitung dient der Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen.',
        { subheading: 'Beschwerderecht' },
        'Sie können sich außerdem bei einer Aufsichtsbehörde beschweren, zum Beispiel beim Hessischen Beauftragten für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden, poststelle@datenschutz.hessen.de.',
        'Stand: Dezember 2026',
      ],
    },
  ],
};

export const de = {
  legal,
  pages: {
    home: {
      title: 'Alexander Summa – Webentwicklung & Design in Frankfurt',
      heading: 'Development x Design',
    },
    legalNotice: { title: 'Impressum – Alexander Summa', heading: 'Impressum' },
    privacy: { title: 'Datenschutz – Alexander Summa', heading: 'Datenschutz' },
    notFound: {
      title: '404: Seite nicht gefunden – Alexander Summa',
      heading: 'Hier gibt’s leider nix zu sehen.',
    },
  },
  social: {
    title: 'Alexander Summa – Development × Design',
    description:
      'Konzept, Design, Umsetzung und Betrieb von Websites, Webanwendungen und Apps. Gutes UI/UX inklusive.',
    imageAlt:
      'Development × Design. Web-Projekt geplant? Bin ich dabei! Alexander Summa, www.alexandersumma.de',
    locale: 'de_DE',
  },
  structuredData: {
    jobTitle: 'Webentwickler & Designer',
    knowsAbout: [
      'Webentwicklung',
      'Webdesign',
      'UI/UX-Design',
      'Webanwendungen',
      'App-Entwicklung',
      'Website-Betrieb',
    ],
  },
  tagline: ['Web-Projekt geplant?', 'Bin ich dabei!'],
  lead: 'Konzept, Design, Umsetzung und Betrieb von Websites, Webanwendungen und Apps. Gutes UI/UX inklusive. *',
  footnote: '* Ab und zu baue ich auch mal ein Logo oder ein Icon\u00a0;\u2060-\u2060)',
  moreInfo: 'Mehr Infos:',
  getInTouch: 'Kontakt aufnehmen:',
  writeEmail: 'E-Mail schreiben',
  mailSubject: 'Anfrage über alexandersumma.de',
  call: 'Anrufen',
  newTab: '(öffnet in neuem Tab)',
  notFound: { text: '404: Seite nicht gefunden', homeLink: 'Zur Startseite' },
  toggleTheme: 'Dark Mode',
  otherLanguage: 'English',
  homeLink: 'Startseite',
  languageNav: 'Sprache',
  mobileLanguageNav: 'Sprachwahl',
  legalNav: 'Rechtliches',
};

export type Copy = typeof de;
