// Dessins des articles. Pour en ajouter un : une entrée ici, format 64 x 64.
// mots = mots du nom qui choisissent ce dessin tout seuls à l'ajout.
const pins = (x, y, n, pas = 4, c = '#E8C15A') =>
  Array.from({ length: n }, (_, i) => `<rect x="${x + i * pas}" y="${y}" width="2" height="2" fill="${c}"/>`).join('');
const pinsV = (x, y, n, pas = 4, c = '#E8C15A') =>
  Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * pas}" width="2" height="2" fill="${c}"/>`).join('');

const DESSINS = {
  uno: { nom: 'Carte Uno', mots: /\buno\b|arduino|leonardo/i, svg:
    `<path d="M6 12h46l6 6v34H6z" fill="#0F8288"/><rect x="2" y="17" width="13" height="11" fill="#C9D1D8"/><rect x="2" y="40" width="11" height="8" fill="#1B2430"/>
     <rect x="26" y="37" width="26" height="8" fill="#1B2430"/><rect x="22" y="22" width="8" height="8" fill="#1B2430"/><rect x="20" y="13" width="34" height="4" fill="#1B2430"/><rect x="24" y="47" width="30" height="4" fill="#1B2430"/><circle cx="40" cy="26" r="2.5" fill="#F4F7FA"/>` },
  mega: { nom: 'Carte Mega', mots: /mega/i, svg:
    `<path d="M2 16h56l4 4v28H2z" fill="#0F8288"/><rect x="0" y="20" width="10" height="9" fill="#C9D1D8"/><rect x="0" y="37" width="9" height="7" fill="#1B2430"/>
     <rect x="28" y="25" width="14" height="14" fill="#1B2430" transform="rotate(45 35 32)"/><rect x="12" y="17" width="40" height="4" fill="#1B2430"/><rect x="14" y="43" width="38" height="4" fill="#1B2430"/><rect x="54" y="22" width="5" height="22" fill="#1B2430"/>` },
  nano: { nom: 'Petite carte', mots: /nano|mkr|pro mini|pico|xiao|teensy|d1 mini/i, svg:
    `<rect x="4" y="21" width="56" height="23" rx="1.5" fill="#17669C"/><rect x="1" y="27" width="11" height="11" fill="#C9D1D8"/>
     <rect x="30" y="27" width="11" height="11" fill="#1B2430" transform="rotate(45 35.5 32.5)"/><rect x="49" y="29" width="5" height="7" fill="#F4F7FA"/>${pins(14, 22.5, 11)}${pins(14, 40.5, 11)}` },
  esp32: { nom: 'ESP32', mots: /esp|wemos|wi-?fi|nodemcu/i, svg:
    `<rect x="3" y="17" width="58" height="30" rx="1.5" fill="#262F3B"/><rect x="33" y="21" width="21" height="22" fill="#B9C3CC"/><path d="M56 22v5h3v-5zm0 7v5h3v-5zm0 7v6h3v-6z" fill="#E8C15A"/>
     <rect x="1" y="28" width="8" height="8" rx="2" fill="#C9D1D8"/><rect x="16" y="27" width="9" height="10" fill="#0E141B"/>${pins(8, 18.5, 12)}${pins(8, 43.5, 12)}` },
  raspberry: { nom: 'Raspberry Pi', mots: /raspberry|\brpi\b/i, svg:
    `<rect x="3" y="12" width="56" height="40" rx="3" fill="#2C8A50"/><rect x="50" y="15" width="12" height="9" fill="#C9D1D8"/><rect x="50" y="27" width="12" height="9" fill="#C9D1D8"/><rect x="50" y="39" width="12" height="10" fill="#AEB9C3"/>
     <rect x="8" y="14" width="34" height="5" fill="#1B2430"/>${pins(9, 14.5, 8)}<rect x="19" y="24" width="13" height="13" fill="#1B2430"/><rect x="36" y="25" width="9" height="11" fill="#3A4653"/><rect x="9" y="47" width="7" height="6" fill="#C9D1D8"/><rect x="22" y="46" width="12" height="7" fill="#C9D1D8"/><circle cx="41" cy="49" r="3" fill="#1B2430"/>` },
  shield: { nom: 'Shield', mots: /shield/i, svg:
    `<rect x="8" y="7" width="48" height="50" rx="2" fill="#1F5FAE"/><rect x="24" y="12" width="5" height="40" fill="#1B2430"/><rect x="36" y="12" width="5" height="40" fill="#1B2430"/>
     ${pinsV(12, 13, 10)}${pinsV(17, 13, 10, 4, '#D9483B')}${pinsV(45, 13, 10)}${pinsV(50, 13, 10, 4, '#D9483B')}` },
  extension: { nom: 'Carte support', mots: /extension|support/i, svg:
    `<rect x="9" y="9" width="46" height="46" rx="2" fill="#B63A30"/><rect x="20" y="19" width="24" height="4" fill="#1B2430"/><rect x="20" y="39" width="24" height="4" fill="#1B2430"/>
     <circle cx="48" cy="16" r="5" fill="#D8DEE4"/><path d="M44 13.5a5 5 0 0 1 8 0z" fill="#1B2430"/><rect x="12" y="46" width="20" height="6" fill="#3E9A5B"/>${pins(36, 48, 4)}${pinsV(13, 14, 6)}` },
  pont: { nom: 'Pont en H', mots: /l298|pont|hacheur/i, svg:
    `<rect x="6" y="8" width="52" height="50" rx="2" fill="#C2352B"/><path d="M18 4h28v26H18z" fill="#1B2430"/><path d="M22 4v26M27 4v26M32 4v26M37 4v26M42 4v26" stroke="#46525F" stroke-width="1.6"/>
     <rect x="6" y="30" width="9" height="16" fill="#2F6FBF"/><rect x="49" y="30" width="9" height="16" fill="#2F6FBF"/><rect x="12" y="50" width="18" height="8" fill="#2F6FBF"/><circle cx="26" cy="40" r="5.5" fill="#D8DEE4"/><circle cx="26" cy="40" r="2.5" fill="#8C99A5"/>${pins(35, 52, 5)}` },
  driver: { nom: 'Driver pas à pas', mots: /a4988|drv|tmc|driver/i, svg:
    `<rect x="16" y="6" width="32" height="52" rx="1.5" fill="#B63A30"/><rect x="24" y="20" width="16" height="16" fill="#1B2430"/><path d="M27 20v16M32 20v16M37 20v16" stroke="#7D8A97" stroke-width="2"/>
     <circle cx="32" cy="47" r="5" fill="#D8DEE4"/><path d="M28.5 47h7M32 43.5v7" stroke="#5C6975" stroke-width="1.6"/>${pinsV(18, 11, 11)}${pinsV(44, 11, 11)}` },
  moteur: { nom: 'Moteur', mots: /moteur|motor|nema|17h/i, svg:
    `<path d="M13 8h38l5 5v38l-5 5H13l-5-5V13z" fill="#2B3440"/><path d="M16 11h32l5 5v32l-5 5H16l-5-5V16z" fill="#AEB9C3"/><circle cx="32" cy="32" r="13" fill="#D8DEE4"/><circle cx="32" cy="32" r="13" fill="none" stroke="#8C99A5"/>
     <circle cx="32" cy="32" r="4.5" fill="#5C6975"/><path d="M29 28.6h6" stroke="#EEF2F5" stroke-width="1.8"/><g fill="#5C6975"><circle cx="17" cy="17" r="2.4"/><circle cx="47" cy="17" r="2.4"/><circle cx="17" cy="47" r="2.4"/><circle cx="47" cy="47" r="2.4"/></g>` },
  mosfet: { nom: 'Transistor', mots: /mos|transistor|irf/i, svg:
    `<rect x="12" y="10" width="40" height="46" rx="2" fill="#1D3E63"/><path d="M21 6h22v11H21z" fill="#B9C3CC"/><circle cx="32" cy="10.500" r="2.500" fill="#1D3E63"/><rect x="21" y="16" width="22" height="16" fill="#1B2430"/>
     <path d="M25 32v7M32 32v7M39 32v7" stroke="#C9D1D8" stroke-width="2.200"/><rect x="14" y="43" width="16" height="10" fill="#3E9A5B"/><rect x="34" y="43" width="16" height="10" fill="#3E9A5B"/><g fill="#D8DEE4"><circle cx="18" cy="48" r="2"/><circle cx="26" cy="48" r="2"/><circle cx="38" cy="48" r="2"/><circle cx="46" cy="48" r="2"/></g>` },
  convertisseur: { nom: 'Convertisseur', mots: /convert|alim|buck|step|r[ée]gulateur|lm25/i, svg:
    `<rect x="4" y="17" width="56" height="30" rx="2" fill="#1F5FAE"/><circle cx="14" cy="32" r="7.500" fill="#D8DEE4"/><path d="M8.500 27a7.500 7.500 0 0 1 11 0z" fill="#1B2430"/><circle cx="50" cy="32" r="7.500" fill="#D8DEE4"/><path d="M44.500 27a7.500 7.500 0 0 1 11 0z" fill="#1B2430"/>
     <rect x="25" y="25" width="15" height="15" rx="2" fill="#3A4653"/><circle cx="32.500" cy="32.500" r="5" fill="#C27A3A"/><rect x="25" y="19" width="12" height="4" fill="#2F6FBF"/>` },
  relais: { nom: 'Relais', mots: /relais|relay|jqc|srd/i, svg:
    `<path d="M10 20l8-9h36v32l-8 9H10z" fill="#174A8C"/><path d="M10 20h36v32H10z" fill="#2F74C9"/><path d="M46 20l8-9v32l-8 9z" fill="#1B559F"/><path d="M15 27h22M15 32h16M15 37h20" stroke="#DCE9F7" stroke-width="2.200"/><path d="M15 52v6M28 52v6M41 52v6" stroke="#B9C3CC" stroke-width="2.600"/>` },
  interrupteur: { nom: 'Interrupteur', mots: /switch|interrupteur|bouton|poussoir/i, svg:
    `<rect x="12" y="8" width="40" height="48" rx="4" fill="#1B2430"/><rect x="17" y="13" width="30" height="38" rx="2" fill="#0B1118"/><path d="M19 15h26v17H19z" fill="#D8412F"/><path d="M19 32h26v17H19z" fill="#A92C1E"/><path d="M32 19v8" stroke="#fff" stroke-width="2.600"/><circle cx="32" cy="41" r="4" fill="none" stroke="#fff" stroke-width="2.200"/>` },
  nfc: { nom: 'NFC / antenne', mots: /pn532|nfc|rfid|antenne|rc522/i, svg:
    `<rect x="7" y="7" width="50" height="50" rx="3" fill="#C2352B"/><rect x="12" y="12" width="40" height="28" rx="4" fill="none" stroke="#F0A79F" stroke-width="1.800"/><rect x="16" y="16" width="32" height="20" rx="3" fill="none" stroke="#F0A79F" stroke-width="1.800"/><rect x="20" y="20" width="24" height="12" rx="2" fill="none" stroke="#F0A79F" stroke-width="1.800"/>
     <rect x="14" y="44" width="9" height="9" fill="#1B2430"/>${pins(30, 49, 6)}` },
  module: { nom: 'Module', mots: /module|adaptateur|max485|rs485|ttl|can\b/i, svg:
    `<rect x="4" y="20" width="56" height="24" rx="1.500" fill="#1F5FAE"/><rect x="24" y="27" width="14" height="10" fill="#1B2430"/><path d="M26 25v2M30 25v2M34 25v2M26 37v2M30 37v2M34 37v2" stroke="#C9D1D8" stroke-width="1.600"/>
     <rect x="47" y="23" width="13" height="18" fill="#3E9A5B"/><circle cx="53" cy="28" r="2.400" fill="#D8DEE4"/><circle cx="53" cy="36" r="2.400" fill="#D8DEE4"/>${pinsV(6.5, 25, 4)}<rect x="14" y="25" width="4" height="2" fill="#F4F7FA"/><rect x="14" y="37" width="4" height="2" fill="#F4F7FA"/>` },
  balance: { nom: 'Capteur de poids', mots: /hx711|poids|balance|charge/i, svg:
    `<rect x="7" y="15" width="50" height="34" rx="1.500" fill="#2C8A50"/><rect x="22" y="24" width="20" height="12" fill="#1B2430"/><path d="M25 22v2M29 22v2M33 22v2M37 22v2M25 36v2M29 36v2M33 36v2M37 36v2" stroke="#C9D1D8" stroke-width="1.600"/>${pinsV(9.5, 20, 6)}${pinsV(52.5, 22, 5)}<rect x="24" y="42" width="5" height="3" fill="#F4F7FA"/><rect x="34" y="42" width="5" height="3" fill="#D9B45A"/>` },
  capteur: { nom: 'Capteur', mots: /capteur|sonde|dht|bme|temp|ultrason|hc-?sr|pir/i, svg:
    `<rect x="4" y="18" width="56" height="28" rx="2" fill="#1F5FAE"/><circle cx="18" cy="31" r="10" fill="#D8DEE4"/><circle cx="18" cy="31" r="6.500" fill="#2B3440"/><circle cx="46" cy="31" r="10" fill="#D8DEE4"/><circle cx="46" cy="31" r="6.500" fill="#2B3440"/>${pins(25, 42, 4)}` },
  ecran: { nom: 'Écran', mots: /[ée]cran|lcd|oled|tft|afficheur/i, svg:
    `<rect x="4" y="13" width="56" height="38" rx="2" fill="#1D6A4C"/><rect x="9" y="19" width="46" height="24" fill="#1B2430"/><rect x="12" y="22" width="40" height="18" fill="#8FC7F2"/><path d="M16 28h20M16 34h28" stroke="#123F7A" stroke-width="2.600"/>${pins(18, 47, 7)}` },
  led: { nom: 'LED', mots: /\bled/i, svg:
    `<path d="M21 34V22a11 11 0 0 1 22 0v12z" fill="#E5483A"/><path d="M25 32V22a7 7 0 0 1 5-6.700" fill="none" stroke="#F7B2AB" stroke-width="2.600"/><rect x="18" y="33" width="28" height="5" fill="#B62F23"/><path d="M27 38v20M37 38v14" stroke="#A9B4BE" stroke-width="2.600"/>` },
  resistance: { nom: 'Résistance', mots: /r[ée]sistance|ohm|potentiom/i, svg:
    `<path d="M2 32h60" stroke="#A9B4BE" stroke-width="2.600"/><path d="M14 23h8l3 3h14l3-3h8v18h-8l-3-3H25l-3 3h-8z" fill="#D9B98A"/><path d="M19 23v18" stroke="#8A4B22" stroke-width="3"/><path d="M28 26v12" stroke="#1B2430" stroke-width="3"/><path d="M35 26v12" stroke="#D8412F" stroke-width="3"/><path d="M45 23v18" stroke="#C99A2C" stroke-width="3"/>` },
  condensateur: { nom: 'Condensateur', mots: /condensateur|capacit/i, svg:
    `<rect x="19" y="8" width="26" height="36" rx="3" fill="#24406B"/><path d="M37 8h5a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3h-5z" fill="#C9D1D8"/><path d="M39 17h4M39 26h4M39 35h4" stroke="#24406B" stroke-width="2"/><path d="M26 44v14M38 44v10" stroke="#A9B4BE" stroke-width="2.600"/>` },
  cable: { nom: 'Câble', mots: /c[âa]ble|fil|dupont|jumper|usb|connecteur/i, svg:
    `<path d="M14 16c0 26 36 6 36 32" fill="none" stroke="#D8412F" stroke-width="4"/><path d="M24 16c0 22 16 12 16 32" fill="none" stroke="#1B2430" stroke-width="4"/><path d="M9 6h20v13H9z" fill="#2B3440"/><path d="M35 45h20v13H35z" fill="#2B3440"/><path d="M14 6V2M24 6V2" stroke="#E8C15A" stroke-width="2.600"/>` },
  pile: { nom: 'Pile / batterie', mots: /pile|batterie|lipo|accu|18650/i, svg:
    `<rect x="4" y="20" width="52" height="24" rx="3" fill="#2C8A50"/><rect x="56" y="27" width="5" height="10" fill="#A9B4BE"/><path d="M4 23a3 3 0 0 1 3-3h11v24H7a3 3 0 0 1-3-3z" fill="#1B2430"/><path d="M40 32h10M45 27v10" stroke="#fff" stroke-width="2.800"/><path d="M8 32h6" stroke="#fff" stroke-width="2.800"/>` },
  vis: { nom: 'Visserie', mots: /\bvis|[ée]crou|boulon|entretoise/i, svg:
    `<path d="M20 8h24v9H20z" fill="#A9B4BE"/><path d="M28 8h8v4h-8z" fill="#5C6975"/><path d="M27 17h10v34l-5 6-5-6z" fill="#C9D1D8"/><path d="M26 24l12-4M26 31l12-4M26 38l12-4M26 45l12-4M26 52l11-4" stroke="#7D8A97" stroke-width="2"/>` },
  outil: { nom: 'Outil', mots: /outil|pince|tournevis|fer |multim/i, svg:
    `<rect x="25" y="4" width="14" height="28" rx="5" fill="#E0A21B"/><path d="M29 8v20M35 8v20" stroke="#A87309" stroke-width="2"/><rect x="28" y="32" width="8" height="4" fill="#5C6975"/><path d="M30 36h4v18l1 5h-6l1-5z" fill="#A9B4BE"/>` },
  boite: { nom: 'Autre', mots: null, svg:
    `<path d="M8 22l24-10 24 10v24L32 56 8 46z" fill="#C89B62"/><path d="M8 22l24 10 24-10-24-10z" fill="#DDB67F"/><path d="M32 32v24l24-10V22z" fill="#B0834B"/><path d="M20 17l24 10v7l-5 2v-7L15 19z" fill="#F0DDBF"/>` },
};

const devinerDessin = nom => {
  const ordre = ['raspberry', 'extension', 'shield', 'mega', 'nano', 'esp32', 'pont', 'nfc', 'balance', 'relais', 'mosfet', 'convertisseur', 'driver', 'moteur', 'interrupteur',
    'ecran', 'led', 'resistance', 'condensateur', 'pile', 'cable', 'vis', 'outil', 'capteur', 'uno', 'module'];
  return ordre.find(k => DESSINS[k].mots.test(nom)) || 'boite';
};
