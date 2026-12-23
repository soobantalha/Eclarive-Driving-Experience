export type LanguageCode = 'en' | 'fr' | 'hi';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  fr: 'Français',
  hi: 'हिन्दी',
};

export interface TranslationTree {
  brand: {
    name: string;
    tagline: string;
    version: string;
    byDev: string;
    devName: string;
  };
  nav: {
    home: string;
    experience: string;
    game: string;
    features: string;
    about: string;
    contact: string;
    playNow: string;
    language: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subcopy: string;
    primaryCta: string;
    secondaryCta: string;
    scrollHint: string;
  };
  landing: {
    discoverEyebrow: string;
    discoverTitle: string;
    discoverBody: string;
    freedomEyebrow: string;
    freedomTitle: string;
    freedomBody: string;
    envEyebrow: string;
    envTitle: string;
    envBody: string;
    vehiclesEyebrow: string;
    vehiclesTitle: string;
    vehiclesBody: string;
    vehiclesCta: string;
    techEyebrow: string;
    techTitle: string;
    techBody: string;
    adventureEyebrow: string;
    adventureTitle: string;
    adventureBody: string;
    glimpseEyebrow: string;
    glimpseTitle: string;
    glimpseBody: string;
    finalEyebrow: string;
    finalTitle: string;
    finalBody: string;
  };
  about: {
    eyebrow: string;
    title: string;
    body1: string;
    body2: string;
    visionLabel: string;
    visionText: string;
    developerLabel: string;
    founderEyebrow: string;
    founderTitle: string;
    founderQuote1: string;
    founderQuote2: string;
    founderQuote3: string;
    founderQuote4: string;
    founderQuote5: string;
    signatureRole: string;
    signatureCompany: string;
  };
  contact: {
    eyebrow: string;
    headline: string;
    subcopy: string;
    nameLabel: string;
    emailLabel: string;
    subjectLabel: string;
    messageLabel: string;
    sendMailto: string;
    mailtoNotice: string;
    directTitle: string;
    validationRequired: string;
    validationEmail: string;
    openedMailClient: string;
  };
  legal: {
    privacyTitle: string;
    termsTitle: string;
    accessibilityTitle: string;
    backHome: string;
  };
  footer: {
    privacy: string;
    terms: string;
    accessibility: string;
    rights: string;
  };
  game: {
    loadingStatus: string;
    playNow: string;
    garage: string;
    gameModes: string;
    leaderboard: string;
    settings: string;
    howToPlay: string;
    credits: string;
    backToWebsite: string;
    muted: string;
    audio: string;
    readyOnGrid: string;
    modeLabel: string;
    bestLabel: string;
    scoreLabel: string;
    distLabel: string;
    hullLabel: string;
    nitroLabel: string;
    gearLabel: string;
    missionLabel: string;
    discoveryLabel: string;
    paused: string;
    resume: string;
    restart: string;
    mainMenu: string;
    driveAgain: string;
    back: string;
    driveNow: string;
    selectCar: string;
    equipped: string;
    unlock: string;
    specsTab: string;
    upgradesTab: string;
    localRecordsNote: string;
    languageLabel: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationTree> = {
  en: {
    brand: {
      name: 'ÉCLARIVE',
      tagline: 'BEYOND EVERY HORIZON.',
      version: 'VERSION 1.1',
      byDev: 'A GAME BY SOOBAN TALHA TECHNOLOGIES',
      devName: 'SOOBAN TALHA TECHNOLOGIES',
    },
    nav: {
      home: 'Home',
      experience: 'Experience',
      game: 'Game',
      features: 'Features',
      about: 'About',
      contact: 'Contact',
      playNow: 'Play Now',
      language: 'Language',
    },
    hero: {
      eyebrow: 'ÉCLARIVE VERSION 1.1 • SOOBAN TALHA TECHNOLOGIES',
      headline: 'BEYOND EVERY HORIZON.',
      subcopy:
        'Discover the freedom of endless driving. Explore extraordinary landscapes, experience the open road, and create your own journey.',
      primaryCta: 'START YOUR JOURNEY',
      secondaryCta: 'EXPLORE ÉCLARIVE',
      scrollHint: 'Scroll to explore the experience',
    },
    landing: {
      discoverEyebrow: '01 • THE EXPERIENCE',
      discoverTitle: 'Crafted for pure uninterrupted motion.',
      discoverBody:
        'Built on a real-time Three.js WebGL architecture, ÉCLARIVE strips away loading walls, logins, and track boundaries—placing you directly behind the wheel on an infinite open highway.',
      freedomEyebrow: '02 • INFINITE GENERATION',
      freedomTitle: 'The freedom of endless driving.',
      freedomBody:
        'Object-pooled road segments, bridges, gantries, and intelligent multi-lane traffic stream seamlessly ahead of your headlights while old miles recycle silently behind you.',
      envEyebrow: '03 • SEVEN INTERCONNECTED REGIONS',
      envTitle: 'An explorable open world.',
      envBody:
        'Cruise curved boulevards, climb real 3D Alpine switchbacks, hug Azure Coast viaducts, weave through Silverstone roundabouts, and traverse Desert canyons, Greenwild forests, and the Industrial Harbor.',
      vehiclesEyebrow: '04 • BESPOKE ENGINEERING',
      vehiclesTitle: 'Meet the vehicles.',
      vehiclesBody:
        'Eight distinct automotive silhouettes—from agile hot hatches and electric torque coupes to 400+ KM/H ground-effect hypercars—customizable in paint and five mechanical tuning tracks.',
      vehiclesCta: 'OPEN IN-GAME GARAGE',
      techEyebrow: '05 • DRIVING TECHNOLOGY',
      techTitle: 'Precision physics meets atmospheric audio.',
      techBody:
        'Speed-sensitive steering, suspension pitch and roll, handbrake drift slip, nitro propulsion, and a procedural Web Audio synthesizer that reacts dynamically to every gear shift.',
      adventureEyebrow: '06 • DISCOVERY & WEATHER',
      adventureTitle: 'Adventures and exploration.',
      adventureBody:
        'Dynamic sunrise-to-midnight skies, rainstorms that alter road grip, coastal fog, active exploration missions, and procedural scenic landmarks reward curious drivers.',
      glimpseEyebrow: '07 • COCKPIT & MODES',
      glimpseTitle: 'A glimpse of gameplay.',
      glimpseBody:
        'Switch between Dynamic Chase, Low Hood, and Far Cinematic cameras across five distinct driving modes—from relaxed Zen cruises to relentless High Speed Challenges.',
      finalEyebrow: 'VERSION 1.1 IS LIVE',
      finalTitle: 'The open road awaits.',
      finalBody:
        'No account required. No downloads. Launch directly in your browser on desktop or mobile and drive beyond every horizon.',
    },
    about: {
      eyebrow: 'OUR STORY • ÉCLARIVE',
      title: 'Designed for the open horizon.',
      body1:
        'ÉCLARIVE is an automotive driving experience built around vehicles, exploration, engineering and interactive entertainment.',
      body2:
        'Through luxury architectural visual direction, multi-vehicle physics, and evolving open roads, every journey becomes its own statement.',
      visionLabel: 'OUR VISION',
      visionText:
        'To bring technology, creativity and the excitement of driving together in one accessible, thoughtfully engineered digital experience.',
      developerLabel: 'DEVELOPER',
      founderEyebrow: 'A MESSAGE FROM THE FOUNDER',
      founderTitle: 'Version 1.1',
      founderQuote1: 'Every great experience begins with an idea.',
      founderQuote2:
        'ÉCLARIVE represents our ambition to bring technology, creativity and the excitement of driving together in one accessible digital experience.',
      founderQuote3:
        'We believe that great products are built through attention to detail, thoughtful engineering and continuous improvement.',
      founderQuote4: 'Version 1.1 is the beginning of this journey.',
      founderQuote5: 'Thank you for being part of it.',
      signatureRole: 'Founder',
      signatureCompany: 'Sooban Talha Technologies',
    },
    contact: {
      eyebrow: 'OFFICIAL ENQUIRIES',
      headline: "LET'S CONNECT.",
      subcopy: "Have a question, suggestion, or partnership enquiry? We'd love to hear from you.",
      nameLabel: 'Your Name',
      emailLabel: 'Email Address',
      subjectLabel: 'Subject',
      messageLabel: 'Message',
      sendMailto: 'COMPOSE IN EMAIL APP',
      mailtoNotice:
        'Submitting opens your default email client addressed directly to soobantalhatechnologies@gmail.com (no unconfigured backend spoofing).',
      directTitle: 'DIRECT CHANNELS',
      validationRequired: 'Please complete all fields before composing your message.',
      validationEmail: 'Please enter a valid email address.',
      openedMailClient:
        'Your email client has been opened with a pre-filled draft to soobantalhatechnologies@gmail.com.',
    },
    legal: {
      privacyTitle: 'Privacy Policy',
      termsTitle: 'Terms of Use',
      accessibilityTitle: 'Accessibility Statement',
      backHome: 'Back to Home',
    },
    footer: {
      privacy: 'Privacy',
      terms: 'Terms',
      accessibility: 'Accessibility',
      rights: '© 2026 Sooban Talha Technologies. All rights reserved.',
    },
    game: {
      loadingStatus: 'INITIALIZING PROCEDURAL WORLD & VEHICLE PHYSICS',
      playNow: 'PLAY NOW',
      garage: 'GARAGE',
      gameModes: 'GAME MODES',
      leaderboard: 'RECORDS',
      settings: 'SETTINGS',
      howToPlay: 'HOW TO PLAY',
      credits: 'CREDITS',
      backToWebsite: 'WEBSITE',
      muted: 'MUTED',
      audio: 'AUDIO',
      readyOnGrid: 'READY ON GRID',
      modeLabel: 'MODE',
      bestLabel: 'BEST',
      scoreLabel: 'SCORE',
      distLabel: 'DIST',
      hullLabel: 'HULL',
      nitroLabel: 'NITRO',
      gearLabel: 'GEAR',
      missionLabel: 'ACTIVE MISSION',
      discoveryLabel: 'SCENIC DISCOVERY',
      paused: 'PAUSED',
      resume: 'RESUME DRIVE',
      restart: 'RESTART RUN',
      mainMenu: 'MAIN MENU',
      driveAgain: 'DRIVE AGAIN',
      back: 'BACK',
      driveNow: 'DRIVE NOW',
      selectCar: 'SELECT CAR',
      equipped: 'EQUIPPED',
      unlock: 'UNLOCK',
      specsTab: 'PERFORMANCE SPECS',
      upgradesTab: 'TUNING UPGRADES',
      localRecordsNote: 'LOCAL BROWSER STORAGE TELEMETRY (OFFLINE PERSONAL BESTS)',
      languageLabel: 'Interface Language',
    },
  },
  fr: {
    brand: {
      name: 'ÉCLARIVE',
      tagline: 'AU-DELÀ DE CHAQUE HORIZON.',
      version: 'VERSION 1.1',
      byDev: 'UN JEU DE SOOBAN TALHA TECHNOLOGIES',
      devName: 'SOOBAN TALHA TECHNOLOGIES',
    },
    nav: {
      home: 'Accueil',
      experience: 'Expérience',
      game: 'Jeu',
      features: 'Atouts',
      about: 'À propos',
      contact: 'Contact',
      playNow: 'Jouer',
      language: 'Langue',
    },
    hero: {
      eyebrow: 'ÉCLARIVE VERSION 1.1 • SOOBAN TALHA TECHNOLOGIES',
      headline: 'BEYOND EVERY HORIZON.',
      subcopy:
        'Découvrez la liberté de la conduite infinie. Explorez des paysages extraordinaires, ressentez la route ouverte et créez votre propre voyage.',
      primaryCta: 'COMMENCER LE VOYAGE',
      secondaryCta: 'DÉCOUVRIR ÉCLARIVE',
      scrollHint: 'Faites défiler pour explorer',
    },
    landing: {
      discoverEyebrow: '01 • EXPÉRIENCE',
      discoverTitle: 'Conçu pour le mouvement pur et continu.',
      discoverBody:
        'Propulsé par un moteur Three.js WebGL en temps réel, ÉCLARIVE supprime les temps de chargement et les limites de circuit pour vous placer directement au volant.',
      freedomEyebrow: '02 • GÉNÉRATION INFINIE',
      freedomTitle: 'La liberté de la conduite sans fin.',
      freedomBody:
        'Segments routiers, ponts, portiques et trafic intelligent multi-voies se génèrent en continu devant vos phares sans aucune couture visible.',
      envEyebrow: '03 • CINQ BIOMES VIVANTS',
      envTitle: 'Des environnements extraordinaires.',
      envBody:
        'Passez naturellement des autoroutes urbaines aux cols alpins enneigés, des canyons désertiques aux viaducs côtiers et corridors néon futuristes.',
      vehiclesEyebrow: '04 • INGÉNIERIE SUR MESURE',
      vehiclesTitle: 'Découvrez les véhicules.',
      vehiclesBody:
        'Huit silhouettes automobiles originales, des coupés agiles aux hypercars dépassant 400 km/h, entièrement personnalisables dans le garage 3D.',
      vehiclesCta: 'OUVRIR LE GARAGE',
      techEyebrow: '05 • TECHNOLOGIE DE CONDUITE',
      techTitle: 'Physique précise et audio procédural.',
      techBody:
        'Direction adaptative, suspension dynamique, dérapage au frein à main, propulsion nitro et synthétiseur audio Web réactif aux rapports.',
      adventureEyebrow: '06 • DÉCOUVERTE & MÉTÉO',
      adventureTitle: 'Aventures et exploration.',
      adventureBody:
        'Cycles jour-nuit fluides, pluie modifiant l’adhérence, brouillard, missions d’exploration et panoramas procéduraux récompensent chaque trajet.',
      glimpseEyebrow: '07 • COCKPIT & MODES',
      glimpseTitle: 'Un aperçu du jeu.',
      glimpseBody:
        'Basculez entre trois caméras et cinq modes de jeu : Route Infinie, Contre-la-Montre, Haute Vitesse, Conduite Zen et Nuit.',
      finalEyebrow: 'VERSION 1.1 DISPONIBLE',
      finalTitle: 'La route ouverte vous attend.',
      finalBody:
        'Aucun compte requis. Lancez immédiatement dans votre navigateur sur ordinateur ou mobile.',
    },
    about: {
      eyebrow: 'À PROPOS D’ÉCLARIVE',
      title: 'Pensé pour la route ouverte.',
      body1:
        'ÉCLARIVE est une expérience de conduite infinie centrée sur la liberté, l’exploration et le plaisir de la route ouverte.',
      body2:
        'Créé pour unir des paysages remarquables et un divertissement interactif accessible, ÉCLARIVE invite chaque joueur à dépasser chaque horizon.',
      visionLabel: 'NOTRE VISION',
      visionText:
        'Créer des expériences numériques accessibles qui inspirent l’exploration, procurent du plaisir et unissent technologie et créativité.',
      developerLabel: 'DÉVELOPPEUR',
      founderEyebrow: 'MESSAGE DU FONDATEUR',
      founderTitle: 'À propos de la Version 1.1',
      founderQuote1: 'Chaque grande expérience commence par une idée.',
      founderQuote2:
        'ÉCLARIVE est né d’une vision simple : créer une expérience de conduite captivante où chacun peut explorer de superbes environnements, profiter de la liberté de la route ouverte et dépasser les frontières habituelles.',
      founderQuote3:
        'Nous croyons que la technologie doit rendre les expériences plus accessibles, plus immersives et plus agréables.',
      founderQuote4:
        'Cette version marque une étape importante de ce voyage, et nous avons hâte d’enrichir encore l’expérience.',
      founderQuote5: 'Merci de faire partie d’ÉCLARIVE.',
      signatureRole: 'Fondateur',
      signatureCompany: 'Sooban Talha Technologies',
    },
    contact: {
      eyebrow: 'CONTACTS OFFICIELS',
      headline: "LET'S CONNECT.",
      subcopy: 'Une question, une suggestion ou un partenariat ? Écrivez-nous directement.',
      nameLabel: 'Votre nom',
      emailLabel: 'Adresse e-mail',
      subjectLabel: 'Objet',
      messageLabel: 'Message',
      sendMailto: 'OUVRIR DANS LA MESSAGERIE',
      mailtoNotice:
        'L’envoi ouvre votre client e-mail vers soobantalhatechnologies@gmail.com (aucune fausse confirmation serveur).',
      directTitle: 'CANAUX DIRECTS',
      validationRequired: 'Veuillez remplir tous les champs.',
      validationEmail: 'Veuillez saisir une adresse e-mail valide.',
      openedMailClient:
        'Votre application e-mail a été ouverte avec un brouillon vers soobantalhatechnologies@gmail.com.',
    },
    legal: {
      privacyTitle: 'Politique de confidentialité',
      termsTitle: "Conditions d'utilisation",
      accessibilityTitle: "Déclaration d'accessibilité",
      backHome: "Retour à l'accueil",
    },
    footer: {
      privacy: 'Confidentialité',
      terms: 'Conditions',
      accessibility: 'Accessibilité',
      rights: '© 2026 Sooban Talha Technologies. Tous droits réservés.',
    },
    game: {
      loadingStatus: 'INITIALISATION DU MONDE PROCÉDURAL & PHYSIQUE',
      playNow: 'JOUER',
      garage: 'GARAGE',
      gameModes: 'MODES DE JEU',
      leaderboard: 'RECORDS',
      settings: 'PARAMÈTRES',
      howToPlay: 'AIDE',
      credits: 'CRÉDITS',
      backToWebsite: 'SITE WEB',
      muted: 'MUET',
      audio: 'AUDIO',
      readyOnGrid: 'PRÊT AU DÉPART',
      modeLabel: 'MODE',
      bestLabel: 'RECORD',
      scoreLabel: 'SCORE',
      distLabel: 'DIST',
      hullLabel: 'COQUE',
      nitroLabel: 'NITRO',
      gearLabel: 'RAPP.',
      missionLabel: 'MISSION ACTIVE',
      discoveryLabel: 'DÉCOUVERTE',
      paused: 'PAUSE',
      resume: 'REPRENDRE',
      restart: 'RECOMMENCER',
      mainMenu: 'MENU PRINCIPAL',
      driveAgain: 'REJOUER',
      back: 'RETOUR',
      driveNow: 'CONDUIRE',
      selectCar: 'CHOISIR',
      equipped: 'ÉQUIPÉE',
      unlock: 'DÉBLOQUER',
      specsTab: 'PERFORMANCES',
      upgradesTab: 'AMÉLIORATIONS',
      localRecordsNote: 'TÉLÉMÉTRIE LOCALE DU NAVIGATEUR (RECORDS PERSONNELS)',
      languageLabel: "Langue de l'interface",
    },
  },
  hi: {
    brand: {
      name: 'ÉCLARIVE',
      tagline: 'हर क्षितिज के पार।',
      version: 'VERSION 1.1',
      byDev: 'SOOBAN TALHA TECHNOLOGIES द्वारा निर्मित गेम',
      devName: 'SOOBAN TALHA TECHNOLOGIES',
    },
    nav: {
      home: 'होम',
      experience: 'अनुभव',
      game: 'गेम',
      features: 'विशेषताएँ',
      about: 'हमारे बारे में',
      contact: 'संपर्क',
      playNow: 'अभी खेलें',
      language: 'भाषा',
    },
    hero: {
      eyebrow: 'ÉCLARIVE VERSION 1.1 • SOOBAN TALHA TECHNOLOGIES',
      headline: 'BEYOND EVERY HORIZON.',
      subcopy:
        'अंतहीन ड्राइविंग की आज़ादी का अनुभव करें। अद्भुत परिदृश्यों की सैर करें, खुली सड़क महसूस करें और अपनी यात्रा खुद रचें।',
      primaryCta: 'यात्रा शुरू करें',
      secondaryCta: 'ÉCLARIVE देखें',
      scrollHint: 'अनुभव देखने के लिए स्क्रॉल करें',
    },
    landing: {
      discoverEyebrow: '01 • अनुभव',
      discoverTitle: 'निर्बाध गति के लिए निर्मित।',
      discoverBody:
        'रियल-टाइम Three.js WebGL तकनीक पर आधारित ÉCLARIVE बिना किसी लॉगिन या लोडिंग बाधा के आपको सीधे अनंत हाईवे पर पहुँचाता है।',
      freedomEyebrow: '02 • अनंत जनरेशन',
      freedomTitle: 'अंतहीन ड्राइविंग की स्वतंत्रता।',
      freedomBody:
        'ऑब्जेक्ट-पूल्ड सड़कें, पुल, साइनबोर्ड और स्मार्ट ट्रैफ़िक आपकी कार के आगे लगातार बनते हैं और पीछे रिसाइकल होते हैं।',
      envEyebrow: '03 • पाँच जीवंत संसार',
      envTitle: 'असाधारण वातावरण।',
      envBody:
        'आधुनिक शहर, बर्फीले पर्वतीय दर्रे, रेगिस्तानी कैन्यन, तटीय समुद्र मार्ग और भविष्यवादी नियॉन हाईवे के बीच सहज बदलाव।',
      vehiclesEyebrow: '04 • उत्कृष्ट इंजीनियरिंग',
      vehiclesTitle: 'वाहनों से मिलें।',
      vehiclesBody:
        'आठ अनोखी स्पोर्ट्स कारें, इलेक्ट्रिक कूपे और 400+ KM/H हाइपरकार्स—3D गैराज में रंग और पांच अपग्रेड के साथ।',
      vehiclesCta: '3D गैराज खोलें',
      techEyebrow: '05 • ड्राइविंग तकनीक',
      techTitle: 'सटीक फ़िज़िक्स और रिएक्टिव ऑडियो।',
      techBody:
        'स्पीड-आधारित स्टीयरिंग, सस्पेंशन मूवमेंट, हैंडब्रेक ड्रिफ्ट, नाइट्रो बूस्ट और प्रोसीजरल वेब ऑडियो इंजन साउंड।',
      adventureEyebrow: '06 • खोज और मौसम',
      adventureTitle: 'रोमांच और अन्वेषण।',
      adventureBody:
        'बदलता दिन-रात चक्र, बारिश और कोहरे के प्रभाव, सक्रिय मिशन और दर्शनीय लैंडमार्क्स हर ड्राइव को खास बनाते हैं।',
      glimpseEyebrow: '07 • कॉकपिट और मोड',
      glimpseTitle: 'गेमप्ले की झलक।',
      glimpseBody:
        'तीन कैमरा व्यू और पाँच अलग गेम मोड—एंडलेस ड्राइव, टाइम अटैक, हाई स्पीड चैलेंज, ज़ेन ड्राइव और नाइट ड्राइव।',
      finalEyebrow: 'VERSION 1.1 लाइव है',
      finalTitle: 'खुली सड़क आपका इंतज़ार कर रही है।',
      finalBody: 'बिना अकाउंट और बिना डाउनलोड के सीधे अपने ब्राउज़र में खेलना शुरू करें।',
    },
    about: {
      eyebrow: 'ÉCLARIVE के बारे में',
      title: 'खुली सड़क के लिए बनाया गया।',
      body1:
        'ÉCLARIVE स्वतंत्रता, अन्वेषण और खुली सड़क के रोमांच पर आधारित एक अंतहीन ड्राइविंग अनुभव है।',
      body2:
        'सुंदर ड्राइविंग वातावरण और सुलभ इंटरैक्टिव मनोरंजन को एक साथ लाने के लिए निर्मित, ÉCLARIVE खिलाड़ियों को हर क्षितिज से आगे बढ़ने के लिए आमंत्रित करता है।',
      visionLabel: 'हमारा विज़न',
      visionText:
        'ऐसे सुलभ डिजिटल अनुभव बनाना जो अन्वेषण को प्रेरित करें, आनंद दें और तकनीक व रचनात्मकता को साथ लाएँ।',
      developerLabel: 'डेवलपर',
      founderEyebrow: 'संस्थापक का संदेश',
      founderTitle: 'Version 1.1 पर एक संदेश',
      founderQuote1: 'हर महान अनुभव एक विचार से शुरू होता है।',
      founderQuote2:
        'ÉCLARIVE की शुरुआत एक सरल दृष्टिकोण से हुई: एक ऐसा रोमांचक ड्राइविंग अनुभव बनाना जहाँ खिलाड़ी सुंदर वातावरण देख सकें, खुली सड़क की आज़ादी का आनंद ले सकें और परिचित सीमाओं से आगे बढ़ सकें।',
      founderQuote3:
        'हम मानते हैं कि तकनीक को अनुभवों को अधिक सुलभ, आकर्षक और आनंददायक बनाना चाहिए।',
      founderQuote4:
        'यह रिलीज़ उस यात्रा का एक महत्वपूर्ण कदम है, और हम इस अनुभव को और बेहतर व विस्तृत करने के लिए उत्साहित हैं।',
      founderQuote5: 'ÉCLARIVE का हिस्सा बनने के लिए धन्यवाद।',
      signatureRole: 'संस्थापक',
      signatureCompany: 'Sooban Talha Technologies',
    },
    contact: {
      eyebrow: 'आधिकारिक संपर्क',
      headline: "LET'S CONNECT.",
      subcopy: 'कोई प्रश्न, सुझाव या साझेदारी पूछताछ है? हमें आपसे सुनकर खुशी होगी।',
      nameLabel: 'आपका नाम',
      emailLabel: 'ईमेल पता',
      subjectLabel: 'विषय',
      messageLabel: 'संदेश',
      sendMailto: 'ईमेल ऐप में भेजें',
      mailtoNotice:
        'यह बटन आपका ईमेल ऐप soobantalhatechnologies@gmail.com के पते के साथ खोलता है।',
      directTitle: 'सीधे संपर्क माध्यम',
      validationRequired: 'कृपया सभी फ़ील्ड भरें।',
      validationEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      openedMailClient:
        'soobantalhatechnologies@gmail.com के लिए आपका ईमेल ऐप खोल दिया गया है।',
    },
    legal: {
      privacyTitle: 'गोपनीयता नीति',
      termsTitle: 'उपयोग की शर्तें',
      accessibilityTitle: 'सुगम्यता विवरण',
      backHome: 'होम पर वापस जाएँ',
    },
    footer: {
      privacy: 'गोपनीयता',
      terms: 'शर्तें',
      accessibility: 'सुगम्यता',
      rights: '© 2026 Sooban Talha Technologies. सर्वाधिकार सुरक्षित।',
    },
    game: {
      loadingStatus: 'प्रोसीजरल 3D दुनिया और वाहन फ़िज़िक्स लोड हो रही है',
      playNow: 'अभी खेलें',
      garage: 'गैराज',
      gameModes: 'गेम मोड',
      leaderboard: 'रिकॉर्ड्स',
      settings: 'सेटिंग्स',
      howToPlay: 'कैसे खेलें',
      credits: 'क्रेडिट्स',
      backToWebsite: 'वेबसाइट',
      muted: 'म्यूट',
      audio: 'ऑडियो',
      readyOnGrid: 'स्टार्ट के लिए तैयार',
      modeLabel: 'मोड',
      bestLabel: 'सर्वश्रेष्ठ',
      scoreLabel: 'स्कोर',
      distLabel: 'दूरी',
      hullLabel: 'स्थिति',
      nitroLabel: 'नाइट्रो',
      gearLabel: 'गियर',
      missionLabel: 'सक्रिय मिशन',
      discoveryLabel: 'नई खोज',
      paused: 'रुका हुआ',
      resume: 'जारी रखें',
      restart: 'फिर से शुरू',
      mainMenu: 'मुख्य मेनू',
      driveAgain: 'फिर खेलें',
      back: 'वापस',
      driveNow: 'ड्राइव करें',
      selectCar: 'कार चुनें',
      equipped: 'चयनित',
      unlock: 'अनलॉक',
      specsTab: 'प्रदर्शन स्पेक्स',
      upgradesTab: 'अपग्रेड्स',
      localRecordsNote: 'लोकल ब्राउज़र रिकॉर्ड्स (ऑफ़लाइन व्यक्तिगत डेटा)',
      languageLabel: 'भाषा चुनें',
    },
  },
};
