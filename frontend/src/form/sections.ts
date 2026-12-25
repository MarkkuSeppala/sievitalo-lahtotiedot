import { Droplet, Heater, House, Map, Warehouse, Zap, type LucideIcon } from 'lucide-react';

export type Fields = Record<string, string>;
export type SavedFile = { id: number; name: string };
export type Attachments = Record<string, SavedFile[]>;

export interface FormDataResponse {
  customer: { name: string; email: string; name1?: string; name2?: string };
  submission: { id: number; fields: Fields; files: Attachments };
  lastDelivery: { submittedAt: string; version: number; changedFields: string[] } | null;
}

interface Attachment {
  key: string;
  label: string;
  when?: string;
}

export interface Question {
  key: string;
  label: string;
  hint?: string;
  choices?: Fields;
  attachment?: Attachment;
  skip?: { key: string; label: string };
}

export interface Section {
  id: string;
  title: string;
  icon: LucideIcon;
  questions: Question[];
}

const utility = { tulee: 'Tulee', ei_tule: 'Ei tule' };
const municipal = { kunnallistekniikka: 'Kunnallistekniikka' };
const supplied = { sievitalon_toimitus: 'Sievitalon toimitus' };

function documentField(key: string, label: string, hint: string): Question {
  return { key, label, hint, attachment: { key, label } };
}

export const sections: Section[] = [
  {
    id: 'perustiedot', title: 'Perustiedot', icon: House,
    questions: [
      { key: 'name1', label: 'Ensimmäisen rakentajan nimi' },
      { key: 'name2', label: 'Toisen rakentajan nimi', skip: { key: 'rakennan_yksin', label: 'Ei toista rakentajaa' } },
      { key: 'rakennuspaikkakunta', label: 'Rakennuspaikkakunta' },
    ],
  },
  {
    id: 'tontti', title: 'Tontti ja maaperä', icon: Map,
    questions: [
      documentField('kaavaote', 'Kaavaote, kaavamääräykset ja rakentamistapaohjeet',
        'Useimmista kunnista voit tilata maksullisen tietopaketin, joka sisältää myös virallisen tonttikartan.'),
      documentField('tonttikartta', 'Virallinen tonttikartta DWG-muodossa',
        'Asemapiirrosta varten kartalla tulee näkyä myös naapuritontit ja niiden rakennukset. Koordinaatisto: ETRS-GK. Tiedostoversio: AutoCAD DWG 2010.'),
      { key: 'sokkelin_korko', label: 'Sokkelin tai lattian korko', hint: 'Pääsuunnittelija määrittää, mille korkeudelle talo rakennetaan.' },
      documentField('sijoitusluonnos', 'Sijoitusluonnos',
        'Merkitse rakennusten paikat, etäisyydet rajoista, harjalinjat, pääovi, tiejärjestelyt ja autopaikat. Lisää säilytettävä ja istutettava kasvillisuus, jos rakennusvalvonta sitä vaatii.'),
      {
        ...documentField('pohjatutkimus', 'Maaperätutkimus ja perustamistapalausunto',
          'Liitä tutkimuskartta, kairausdiagrammit ja allekirjoitettu lausunto. Jos tutkimusta ei tehdä, liitä vastaavan työnjohtajan allekirjoittama lausunto maaperän kantavuudesta. Ilmoita kantavuus numeroin. Tutkittua pohjapainetta suositellaan perustuksen vähimmäisleveyden laskentaan.'),
        skip: { key: 'perustukset_asiakashankintana', label: 'Hankin perustukset itse, joten Sievitalo ei tarvitse tutkimusta' },
      },
    ],
  },
  {
    id: 'vesi', title: 'Vesi ja viemäröinti', icon: Droplet,
    questions: [
      {
        key: 'vesi_viemari_liitos', label: 'Tarvitaanko vesi- ja viemäriliitoskohtalausunto ja johtokartta?',
        hint: 'Voit tarkistaa asian ja pyytää asiakirjat kunnan vesi- ja viemärilaitokselta.',
        choices: { tarvitaan: 'Tarvitaan', ei_tarvita: 'Ei tarvita' },
        attachment: { key: 'vesi_viemari_lausunto', label: 'Liitoskohtalausunto ja johtokartta', when: 'tarvitaan' },
      },
      {
        key: 'vesijohtotiedot', label: 'Vesijohtotiedot',
        choices: { ...municipal, porakaivo: 'Porakaivo', avokaivo: 'Avokaivo', muu: 'Muu' },
      },
      {
        key: 'salaoja_sadevesi', label: 'Salaoja- ja sadevesien poisto tontilta',
        choices: { ...municipal, imeytys: 'Imeytys', avo_oja: 'Avo-oja', muu: 'Muu' },
      },
      {
        key: 'viemarointi', label: 'Viemäröinti',
        choices: {
          ...municipal, wc_pullokaivo: 'WC-pullokaivo', panospuhdistamo: 'Panospuhdistamo',
          imeytys_kaikki: 'Kaikkien vesien imeytys', imeytys_harmaat: 'Harmaiden vesien imeytys', muu: 'Muu',
        },
      },
    ],
  },
  {
    id: 'talousrakennus', title: 'Talousrakennus', icon: Warehouse,
    questions: [
      {
        key: 'talousrakennus_ulkomitat', label: 'Talousrakennuksen ulkomitat',
        hint: 'Jos asemapiirrokseen tulee muun toimittajan rakennus, ilmoita mitat metreinä, esimerkiksi 10,2 × 6,1 m.',
        skip: { key: 'talousrakennus_sievitalolta', label: 'Sievitalo toimittaa rakennuksen' },
      },
      { key: 'talousrakennus_kylma_vesi', label: 'Tuleeko talousrakennukseen kylmä vesi?', choices: utility },
      {
        key: 'talousrakennus_lamminvesi', label: 'Tuleeko talousrakennukseen lämmin vesi ja lämpimän veden kierto?',
        hint: 'Lämmin vesi edellyttää kiertovesipumppua. Lisäkustannus on 800–900 €, jos pumppu ei sisälly toimitukseen.',
        choices: utility,
      },
      { key: 'talousrakennus_viemari', label: 'Tuleeko talousrakennukseen viemäri?', choices: utility },
      { key: 'talousrakennus_lammityskanaali', label: 'Tuleeko talousrakennukseen lämmityskanaali?', choices: utility },
    ],
  },
  {
    id: 'lammitys', title: 'Lämmitys ja ilmanvaihto', icon: Heater,
    questions: [
      {
        key: 'liesituuletin', label: 'Liesituuletin',
        choices: {
          ...supplied, oma_moottori: 'Omalla moottorilla (asiakashankinta)',
          liesikupu_huippuimuri: 'Liesikupu ja huippuimuri (asiakashankinta)',
          induktioliesi: 'Induktioliesi aktiivihiilisuodattimella (asiakashankinta)', muu: 'Muu',
        },
      },
      {
        key: 'lamponlahde', label: 'Lämmönlähde', hint: 'Jos hankit lämmönlähteen itse, valitse sen tyyppi.',
        choices: {
          ...supplied, suursahko: 'Suorasähkö', vilp: 'Vesi-ilmalämpöpumppu (VILP)',
          pilp: 'Poistoilmalämpöpumppu (PILP)', kaukolampo: 'Kaukolämpö', maalampo: 'Maalämpö', muu: 'Muu',
        },
      },
      {
        key: 'radonin_torjunta', label: 'Radonin torjunta',
        choices: { ei_tarvita: 'Radonsuojausta ei tarvita', sievitalon_toimitus: 'Sievitalon radonjärjestelmä', muu: 'Muu' },
      },
    ],
  },
  {
    id: 'sahko', title: 'Sähkö ja data', icon: Zap,
    questions: [
      { key: 'sahkoverkkoyhtio', label: 'Sähköverkkoyhtiö' },
      {
        key: 'tonttikeskus', label: 'Tonttikeskus',
        choices: {
          ...supplied, asiakashankintana: 'Asiakashankinta', olemassa_oleva: 'Tontilla oleva tonttikeskus',
          caruna: 'Carunan yhdistelmäkaappi (tarkista Carunalta)', vaasan_sahko: 'Vaasan Sähkö Oy:n yhdistelmäkaappi',
        },
      },
      {
        key: 'sahko_liittymiskohta', label: 'Sähköliittymiskohta',
        choices: { maakaapeloituna: 'Maakaapeloituna maassa', ilmakaapeloituna: 'Ilmakaapeloituna sähkötolpassa' },
      },
      {
        key: 'paasulakekoko', label: 'Pääsulakekoko',
        hint: '3 × 35 A edellyttää vastaavan kokoista liittymäsopimusta. Lisähinta on 150 €, jos koko ei sisälly sopimukseen.',
        choices: { '3x25': '3 × 25 A', '3x35': '3 × 35 A', en_osaa: 'En osaa sanoa' },
      },
      documentField('sahko_sijoitusluonnos', 'Sähköliitoskohdan kartta',
        'Pyydä sähköverkkoyhtiöltä kartta, josta näkyy tontille tulevan syöttökaapelin liitoskohta.'),
      {
        key: 'datakaapeli', label: 'Tuleeko tontille datakaapeli?', choices: utility,
        attachment: { key: 'datakaapeli', label: 'Kartta datakaapelin tulokohdasta', when: 'tulee' },
      },
    ],
  },
];

export function isComplete(question: Question, fields: Fields, files: Attachments) {
  const { key, choices, attachment, skip } = question;
  if (skip && fields[skip.key]) return true;
  const value = fields[key];
  if (choices && (!choices[value] || (value === 'muu' && !fields[`${key}_muu`]?.trim()))) return false;
  if (attachment && (!attachment.when || value === attachment.when)) return !!files[attachment.key]?.length;
  return !!value?.trim();
}

export function sectionProgress(section: Section, fields: Fields, files: Attachments) {
  const { questions } = section;
  const finished = questions.filter(q => isComplete(q, fields, files)).length;
  const started = questions.some(q => fields[q.key] || (q.attachment && files[q.attachment.key]?.length));
  // The outbuilding plan is one deliverable, with a possible "not applicable" answer.
  const building = section.id === 'talousrakennus';
  const total = building ? 1 : questions.length;
  const count = building ? Number(!!fields.ei_talousrakennusta || finished === questions.length) : finished;
  return { count, total, started: started || finished > 0, complete: count === total };
}

export function changedSections(keys: string[]) {
  return sections.filter(section =>
    (section.id === 'talousrakennus' && keys.includes('ei_talousrakennusta')) ||
    section.questions.some(q => [q.key, `${q.key}_muu`, q.attachment?.key, q.skip?.key]
      .some(key => key && keys.includes(key)))
  );
}
