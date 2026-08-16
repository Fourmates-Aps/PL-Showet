import { PageHero, PageShell } from '@/components/landing/PageShell';
import { LegalBlock, LegalDoc } from '@/components/landing/LegalDoc';

/**
 * Public terms & conditions page (/betingelser). Text restored verbatim from
 * the previous plshowet.dk site so the links in settings, the paywall and the
 * footer resolve again after the domain moved to this web build.
 */
const BLOCKS: LegalBlock[] = [
  {
    body: [
      'PL Showet tillader ikke upassende adfærd på plshowet.dk - brug af skældsord eller andet upassende sprogbrug ifm. indtastning af navn eller ved oprettelse af venneliga, kan resultere i sletning af din bruger og/eller venneliga.',
      'Ved oprettelse af bruger på plshowet.dk, er jeg indforstået med, at mit navn vil være synligt for andre brugere, og jeg bekræfter at jeg er over 13 år.',
      'Vi forbeholder os retten til at dele billeder af de bedste FIXTURES fra vores brugere af spillet på vores sociale medie-kanaler. Det betyder at vi evt. kan dele brugernes profiler, som indeholder fornavn, billede og favorithold på en oversigt, hvis brugerne har klaret sig flot.',
      'Jeg er indforstået med, at PL Showet til hver en tid, kan slette min bruger, uden varsel, hvis der er mistanke om snyd eller ikke-accepteret adfærd.',
      'Jeg accepterer hermed, at PL Showet modtager data omkring mig, ved oprettelse af min bruger.',
    ],
  },
  {
    heading: 'Abonnementer',
    level: 3,
    body: [
      'PL Showet tilbyder forskellige månedlige abonnementspriser.',
      'Du kan selv vælge prisen på dit abonnement som kan svinge mellem 25 kroner og 100 kroner pr. måned.',
      'Når du vælger at støtte PL Showet med et månedligt beløb, er dit abonnement gældende fra den dag du betaler. Det betyder også, at dit abonnement fornyes automatisk hver måned. Du kan finde næste dato for næste fornyelse, og andre oplysninger om dit abonnement, under siden "abonnement" i menuen.',
      "Vi gemmer ikke dine betalingsoplysninger på PL Showet's egen server, det er vores betalingsudbyder, der gemmer dine oplysninger sikkert i deres system.",
    ],
  },
  {
    heading: 'Hvordan kan jeg betale/bakke op med et månedligt beløb?',
    level: 3,
    body: ['Det kan du gøre ved gå til vores støtteside og vælge det ønskede beløb.'],
  },
  {
    heading: 'Hvordan opsiger jeg mit abonnement?',
    level: 3,
    body: [
      'Det kan gøres, ved at gå til siden "Abonnement", som du finder i menuen, når du er logget ind og har et abonnement hos PL Showet.',
    ],
  },
  {
    heading: 'Er der en bindingsperiode?',
    level: 3,
    body: ['Der er ingen bindingsperiode - du kan opsige når som helst.'],
  },
  {
    heading: 'Opsigelsesfrist',
    level: 3,
    body: ['Du skal opsige dit abonnement senest dagen før fornyelse, hvis du ikke ønsker dit abonnement fornyet længere.'],
  },
  {
    heading: 'Kvittering efter køb',
    level: 3,
    body: [
      'Du modtager en e-mail på den e-mail du har oprettet dig med i vores system, når du køber et abonnement hos os, eller dit abonnement fornyes.',
    ],
  },
  {
    heading: 'Virksomhedens officielle oplysninger',
    level: 3,
    body: ['- Qvortrup Media', '- CVR: 34236887', '- Torbistvej 13', '- 2610 Rødovre'],
  },
  {
    heading: 'Betalingsoplysninger',
    level: 3,
    body: ['Du kan betale med dankort, visa, mastercard eller mobilepay.'],
  },
  {
    heading: 'Retur- & reklamationsret',
    level: 3,
    body: ['Der er ingen mulighed for refusion af abonnementet.'],
  },
  {
    heading: 'Klagemuligheder',
    level: 3,
    body: ['Vi er at træffe med henvendelser/spørgsmål på info@plshowet.dk.'],
  },
];

export default function Betingelser() {
  return (
    <PageShell
      metaTitle="Betingelser | PL Showet"
      metaDescription="Handelsbetingelser og abonnementsvilkår for PL Showet."
    >
      <PageHero eyebrow="Juridisk" title="Betingelser" hideCta />
      <LegalDoc blocks={BLOCKS} />
    </PageShell>
  );
}
