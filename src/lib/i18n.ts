import { useSearch } from "@tanstack/react-router";

export const LANGS = ["en", "sv", "et", "da"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_LABELS: Record<Lang, string> = {
  en: "EN",
  sv: "SE",
  et: "EE",
  da: "DK",
};

type Dict = {
  nav: { about: string; faq: string; contact: string; getStarted: string };
  footer: {
    tagline: string;
    platform: string;
    company: string;
    legal: string;
    simulations: string;
    compliance: string;
    faq: string;
    about: string;
    contact: string;
    privacy: string;
    terms: string;
    copyright: string;
  };
  home: {
    heroTitle: string;
    heroBody: string;
    startFree: string;
    simulatedEmail: string;
    emailSubject: string;
    engineNote: string;
    complianceLabel: string;
    howSteps: { n: string; t: string; d: string }[];
    statsTitle: string;
    statsBody: string;
    stats: { value: string; label: string }[];
    faqTitle: string;
    faqPreview: { q: string; a: string }[];
    seeAll: string;
    assessmentPill: string;
    assessmentTitle: string;
    assessmentBody: string;
    assessmentSteps: { n: string; title: string; desc: string }[];
    assessmentPlaceholder: string;
    assessmentCta: string;
    assessmentPricing: string;
  };
};

const dicts: Record<Lang, Dict> = {
  en: {
    nav: { about: "About", faq: "FAQ", contact: "Contact", getStarted: "Get Started" },
    footer: {
      tagline: "Cybersecurity training born from know-how in the Nordics.",
      platform: "Platform",
      company: "Company",
      legal: "Legal",
      simulations: "Simulations",
      compliance: "Compliance",
      faq: "FAQ",
      about: "About",
      contact: "Contact",
      privacy: "Privacy Policy",
      terms: "Terms & DPA",
      copyright: "Nordvakt Cybersecurity. Registered in the EU.",
    },

    home: {
      heroTitle: "We send your staff a fake scam email. You find out who clicks it. We make sure they don't next time.",
      heroBody: " Simulated phishing campaigns for small businesses — from 5€ per employee",
      startFree: "Get started",
      simulatedEmail: "Simulated Phishing Email",
      emailSubject: "Subject: Action required — verify your BankID by 18:00",
      engineNote:
        "Our engine generates context-aware emails that bypass generic filters but provide safe learning moments for your staff — in their local language.",
      complianceLabel: "Built for European compliance",
      howSteps: [
        {
          n: "01",
          t: "Sign up",
          d: "Tell us  the personalization info you want us to use, and who should receive the first simulated phish. Takes under five minutes.",
        },
        {
          n: "02",
          t: "We tailor & deploy",
          d: "We build localized scenarios in your team's language and send them. Staff who engage get instant, non-punitive coaching.",
        },
        {
          n: "03",
          t: "See how your team did",
          d: "You will receive a report with info about who clicked, who didn't, and your  teams overall performance.",
        },
      ],
      statsTitle: "The cost of inaction is rising in the Eurozone",
      statsBody:
        "Cyber attacks on small enterprises have increased sharply year over year. Under NIS2, liability extends to the board — and the average incident now wipes out months of margin for a small business.",
      stats: [
        { value: "91%", label: "Of breaches start with phishing" },
        { value: "€45k", label: "Average SME breach cost" },
        { value: "<5 min", label: "To set up your first campaign" },
        { value: "4 languages", label: "SE · EE · DK · EN" },
      ],
      faqTitle: "Frequently asked",
      faqPreview: [
        {
          q: "How does this impact employee privacy?",
          a: "Simulations measure aggregate behavior. We never publish individual click data, and reports default to non-punitive coaching, not naming-and-shaming.",
        },
        {
          q: "Can we customize the simulation content?",
          a: "Yes. The simulation attacks are tailored to your company — local banks, software used at your company, tax authorities — and you can add customization info to make it more realistic.",
        },
        {
          q: "Is the platform available in local languages?",
          a: "We deliver in Swedish, Estonian, Danish, and English. More Nordic and Baltic languages are added on request.",
        },
      ],
      seeAll: "See all questions →",
      assessmentPill: "PHISHING SIMULATION",
      assessmentTitle: "Find out who in your team would fall for a phish",
      assessmentBody:
        "We send a realistic simulated phishing email to your employees and report back on who clicked. Order in 5 minutes — no demo, no sales call.",
      assessmentSteps: [
        { n: "1", title: "Enter your email", desc: "Quick verify — takes 30 seconds" },
        { n: "2", title: "Set up the campaign", desc: "Tell us who to target" },
        { n: "3", title: "Pay & we handle the rest", desc: "Results within 7 days" },
      ],
      assessmentPlaceholder: "name@company.eu",
      assessmentCta: "Get started →",
      assessmentPricing: "From €5 per employee — no subscription, pay once per assessment.",
    },
  },
  sv: {
    nav: { about: "Om oss", faq: "Vanliga frågor", contact: "Kontakt", getStarted: "Kom igång" },
    footer: {
      tagline: "Cybersäkerhetsträning byggd på säkerhetsstandarder från nordisk bank- och läkemedelsindustri.",
      platform: "Plattform",
      company: "Företag",
      legal: "Juridik",
      simulations: "Simuleringar",
      compliance: "Regelefterlevnad",
      faq: "Vanliga frågor",
      about: "Om oss",
      contact: "Kontakt",
      privacy: "Integritetspolicy",
      terms: "Villkor & DPA",
      copyright: "Nordvakt Cybersecurity. Registrerat i EU.",
    },
    home: {
      heroTitle: "Din ekonom eller receptionist kommer att klicka på fel mejl. Se till att det är ett test.",
      heroBody: "Simulerade nätfiskekampanjer för småföretag — från 5 € per anställd.",
      startFree: "Starta gratis träning",
      simulatedEmail: "Simulerat nätfiskemejl",
      emailSubject: "Ämne: Åtgärd krävs — verifiera ditt BankID senast 18:00",
      engineNote:
        "Vår motor genererar kontextmedvetna mejl som passerar generiska filter men ger trygga lärtillfällen för din personal — på deras eget språk.",
      complianceLabel: "Byggt för europeisk regelefterlevnad",
      howSteps: [
        {
          n: "01",
          t: "Registrera dig",
          d: "Berätta om bransch, teamstorlek och vem som ska få det första simulerade nätfisket. Tar under fem minuter.",
        },
        {
          n: "02",
          t: "Vi anpassar & levererar",
          d: "Vi bygger lokaliserade scenarier på ditt teams språk och skickar dem varsamt. De som klickar får direkt, icke-bestraffande coachning.",
        },
        {
          n: "03",
          t: "Mät & rapportera",
          d: "Följ motståndskraften över tid med revisionsklara rapporter för NIS2, försäkringsbolag och styrelsen.",
        },
      ],
      statsTitle: "Kostnaden för passivitet ökar i eurozonen",
      statsBody:
        "Cyberattacker mot småföretag har ökat kraftigt år för år. Under NIS2 sträcker sig ansvaret till styrelsen — och en genomsnittlig incident kostar nu månader av marginal.",
      stats: [
        { value: "91%", label: "Av intrång börjar med nätfiske" },
        { value: "€45k", label: "Genomsnittlig kostnad" },
        { value: "<5 min", label: "Att starta första kampanjen" },
        { value: "4 språk", label: "SE · EE · DK · EN" },
      ],
  
      faqTitle: "Vanliga frågor",
      faqPreview: [
        {
          q: "Hur påverkar det medarbetarnas integritet?",
          a: "Simuleringar mäter aggregerat beteende. Vi publicerar aldrig individuell klickdata, och rapporter är som standard coachande, inte utpekande.",
        },
        {
          q: "Kan vi anpassa innehållet i simuleringarna?",
          a: "Ja. Mallar anpassas per bransch och region — lokala banker, posttjänster, skattemyndigheter — och egna scenarier går att beställa.",
        },
        {
          q: "Finns plattformen på lokala språk?",
          a: "Vi levererar på svenska, estniska, danska och engelska. Fler nordiska och baltiska språk läggs till på begäran.",
        },
      ],
      seeAll: "Se alla frågor →",
      assessmentPill: "NÄTFISKSIMULERING",
      assessmentTitle: "Ta reda på vem i ditt team som skulle falla för ett nätfiske",
      assessmentBody:
        "Vi skickar ett realistiskt simulerat nätfiskemejl till dina anställda och rapporterar vem som klickade. Beställ på 2 minuter — ingen demo, ingen försäljning.",
      assessmentSteps: [
        { n: "1", title: "Ange din e-post", desc: "Snabb verifiering — tar 30 sekunder" },
        { n: "2", title: "Konfigurera kampanjen", desc: "Berätta vem som ska få mejlet" },
        { n: "3", title: "Betala & vi sköter resten", desc: "Resultat inom 7 dagar" },
      ],
      assessmentPlaceholder: "namn@foretag.se",
      assessmentCta: "Kom igång →",
      assessmentPricing: "Från 5 € per anställd — ingen prenumeration, betala en gång per utvärdering.",
    },
  },
  et: {
    nav: { about: "Meist", faq: "KKK", contact: "Kontakt", getStarted: "Alusta" },
    footer: {
      tagline: "Küberturbe koolitus, mis põhineb Põhjamaade turbestandarditel.",
      platform: "Platvorm",
      company: "Ettevõte",
      legal: "Privaatsuspoliis",
      simulations: "Simulatsioonid",
      compliance: "Vastavus",
      faq: "KKK",
      about: "Meist",
      contact: "Kontakt",
      privacy: "Privaatsuspoliitika",
      terms: "Tingimused & DPA",
      copyright: "Nordvakt Cybersecurity. Registreeritud ELis.",
    },
    home: {
      heroTitle: "Saadame sinu töötajatele võlts petukirja.Anname teada, kes sellel klikkisid. Treenime, et nad seda järgmine kord ei teeks.",
      heroBody: "Simuleeritud õngitsuskampaaniad väikeettevõtetele — alates 5 € töötaja kohta.",
      startFree: "Alusta õngitsuskampaaniat",
      simulatedEmail: "Simuleeritud õngitsuskiri",
      emailSubject: "Teema: pangakaardi tehingu vaidlustamine",
      engineNote:
        "Meie süsteem loob kontekstipõhiseid kirju, mis läbivad üldfiltrid, kuid pakuvad personalile turvalisi õpikogemust — kõik eesti keeles.",
      complianceLabel: "Loodud Euroopa ettevõtete vajadusi silmas pidades",
      howSteps: [
        {
          n: "01",
          t: "Registreeru",
          d: "Ütle meile oma valdkond, meeskonna suurus ja kes peaks saama esimese simuleeritud õngitsuse. Võtab alla viie minuti.",
        },
        {
          n: "02",
          t: "Me kohandame & käivitame",
          d: "Ehitame stsenaariumid teie meeskonna keeles ja saadame need. Klikkijad saavad kohese, mittekaristava juhendamise.",
        },
        {
          n: "03",
          t: "Vaata kuias su tiimil läks",
          d: "Saadame sulle ülevaate sinu tiimi tulemustega - näed, kes klikisd kirjal ja kes mitte",
        },
      ],
      statsTitle: "Tegevusetuse hind eurotsoonis kasvab",
      statsBody:
        "Küberrünnakud väikeettevõtetele on kasvanud järsult aastast aastasse. NIS2 alusel laieneb vastutus juhatusele — ja keskmine intsident pühib nüüd minema kuude marginaali.",
      stats: [
        { value: "91%", label: "Juhtumitest algab õngitsusest" },
        { value: "€45k", label: "VKE keskmine intsidendi kulu" },
        { value: "<5 min", label: "Esimese kampaania seadistus" },
        { value: "4 keelt", label: "SE · EE · DK · EN" },
      ],
      faqTitle: "Korduma kippuvad küsimused",
      faqPreview: [
        {
          q: "Kuidas see mõjutab töötajate privaatsust?",
          a: "Meie süsteem ei salvesta kunagi isiklikke andmeid ja raportid on  juhendavad, mitte häbistavad.",
        },
        {
          q: "Kas saame simulatsiooni sisu kohandada?",
          a: "Jah. Meie õngitsuskampaaniad on kohandatud nii sektori ja regiooni järgi — kohalikud pangad, postiteenused, maksuamet — kui ka teie jagadut personisatsiooniinfot silmas pidades.",
        },
        {
          q: "Mis keeltes on platform saadaval?",
          a: "Pakume rootsi, eesti, taani ja inglise keeles. Soovi korral lisame teisi  keeli.",
        },
      ],
      seeAll: "Vaata kõiki küsimusi →",
      assessmentPill: "ÕNGITSESIMULATSIOON",
      assessmentTitle: "Vaata, kes su meeskonnast õnge langeks",
      assessmentBody:
        "Saadame teie töötajatele realistliku simuleeritud õngitsuskirja ja anname teada, kes klikkis. Telli 2 minutiga — demo ega müügikõnet pole.",
      assessmentSteps: [
        { n: "1", title: "Sisesta oma e-post", desc: "Kiire kinnitus — võtab 30 sekundit" },
        { n: "2", title: "Seadista kampaania", desc: "Ütle meile, keda sihida" },
        { n: "3", title: "Maksa & meie hoolitseme ülejäänu eest", desc: "Tulemused 7 päeva jooksul" },
      ],
      assessmentPlaceholder: "nimi@ettevotte.ee",
      assessmentCta: "Alusta →",
      assessmentPricing: "Alates 5 € töötaja kohta — ilma püsitellimuseta, maksa ühe korraga.",
    },
  },
  da: {
    nav: { about: "Om os", faq: "FAQ", contact: "Kontakt", getStarted: "Kom i gang" },
    footer: {
      tagline: "Cybersikkerhedstræning skabt ud fra nordiske bank- og medicinalbranchens sikkerhedsstandarder.",
      platform: "Platform",
      company: "Virksomhed",
      legal: "Juridisk",
      simulations: "Simuleringer",
      compliance: "Compliance",
      faq: "FAQ",
      about: "Om os",
      contact: "Kontakt",
      privacy: "Privatlivspolitik",
      terms: "Vilkår & DPA",
      copyright: "Nordvakt Cybersecurity. Registreret i EU.",
    },
    home: {
      heroTitle:
        "Din bogholder eller receptionist kommer til at klikke på den forkerte mail. Sørg for, at det er en test.",
      heroBody: "Simulerede phishing-kampagner for små virksomheder — fra 5 € pr. medarbejder.",
      startFree: "Start gratis træning",
      simulatedEmail: "Simuleret phishing-mail",
      emailSubject: "Emne: Handling påkrævet — bekræft dit MitID inden kl. 18:00",
      engineNote:
        "Vores motor genererer kontekstbevidste mails, der passerer generiske filtre, men giver trygge læringsøjeblikke for dine medarbejdere — på deres eget sprog.",
      complianceLabel: "Bygget til europæisk compliance",
      howSteps: [
        {
          n: "01",
          t: "Tilmeld dig",
          d: "Fortæl os om branche, teamstørrelse og hvem der skal modtage den første simulerede phishing. Tager under fem minutter.",
        },
        {
          n: "02",
          t: "Vi tilpasser & udruller",
          d: "Vi bygger lokaliserede scenarier på dit teams sprog og sender dem nænsomt. De der klikker, får øjeblikkelig, ikke-straffende coaching.",
        },
        {
          n: "03",
          t: "Mål & rapportér",
          d: "Følg modstandsdygtigheden over tid med revisionsklare rapporter til NIS2, forsikringsselskaber og bestyrelsen.",
        },
      ],
      statsTitle: "Prisen for passivitet stiger i eurozonen",
      statsBody:
        "Cyberangreb mod små virksomheder er steget kraftigt år for år. Under NIS2 udvides ansvaret til bestyrelsen — og en gennemsnitlig hændelse koster nu måneders margin.",
      stats: [
        { value: "91%", label: "Af brud starter med phishing" },
        { value: "€45k", label: "Gennemsnitlig SMV-omkostning" },
        { value: "<5 min", label: "At opsætte første kampagne" },
        { value: "4 sprog", label: "SE · EE · DK · EN" },
      ],
      faqTitle: "Ofte stillede spørgsmål",
      faqPreview: [
        {
          q: "Hvordan påvirker det medarbejdernes privatliv?",
          a: "Simuleringer måler samlet adfærd. Vi offentliggør aldrig individuelle klikdata, og rapporter er som standard coachende, ikke udstillende.",
        },
        {
          q: "Kan vi tilpasse indholdet?",
          a: "Ja. Skabeloner tilpasses pr. branche og region — lokale banker, posttjenester, skattemyndigheder — og egne scenarier kan bestilles.",
        },
        {
          q: "Findes platformen på lokale sprog?",
          a: "Vi leverer på svensk, estisk, dansk og engelsk. Flere nordiske og baltiske sprog tilføjes på forespørgsel.",
        },
      ],
      seeAll: "Se alle spørgsmål →",
      assessmentPill: "PHISHING-SIMULERING",
      assessmentTitle: "Find ud af, hvem i dit team der ville falde for et phishing-angreb",
      assessmentBody:
        "Vi sender en realistisk simuleret phishing-mail til dine medarbejdere og rapporterer tilbage om hvem der klikkede. Bestil på 2 minutter — ingen demo, ingen salgssnak.",
      assessmentSteps: [
        { n: "1", title: "Indtast din e-mail", desc: "Hurtig verifikation — tager 30 sekunder" },
        { n: "2", title: "Opsæt kampagnen", desc: "Fortæl os hvem der skal målrettes" },
        { n: "3", title: "Betal & vi klarer resten", desc: "Resultater inden for 7 dage" },
      ],
      assessmentPlaceholder: "navn@firma.dk",
      assessmentCta: "Kom i gang →",
      assessmentPricing: "Fra 5 € pr. medarbejder — intet abonnement, betal én gang pr. vurdering.",
    },
  },
};

export function useLang(): Lang {
  const search = useSearch({ strict: false }) as { lang?: string };
  const l = search?.lang;
  return (LANGS as readonly string[]).includes(l ?? "") ? (l as Lang) : "en";
}

export function useT(): Dict {
  return dicts[useLang()];
}
