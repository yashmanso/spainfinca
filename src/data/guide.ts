/**
 * Laws, regulations and taxes for buying a rural finca or village house in Andalusia and moving to Spain.
 * Every number lives here with a status, a source and the date it was checked (decision D012).
 * "checked": consistent across official or several independent sources.
 * "confirm": sources disagree, or only secondary sources were found. Ask your lawyer or gestor.
 * This is orientation for planning, not legal or tax advice.
 */

export type Status = "checked" | "confirm" | "estimate";

export interface Source {
  label: string;
  url: string;
}

export interface Rate {
  value: number;
  status: Status;
  note: string;
  sources: Source[];
  checked: string;
}

const S = {
  guiafiscalItp: { label: "Guía fiscal: ITP-AJD Andalucía 2026", url: "https://guiafiscal.es/patrimonio/itp/andalucia/" },
  taxdownItp: { label: "TaxDown: ITP en Andalucía", url: "https://taxdown.es/informacion-impuestos/itp-andalucia" },
  interforo: { label: "Interforo Abogados: impuestos compra vivienda Andalucía 2026", url: "https://interforoabogados.com/contenido-legal/impuestos-compra-vivienda-andalucia-2026/" },
  juntaTramites: { label: "Junta de Andalucía: trámites de compraventa (PDF)", url: "https://www.juntadeandalucia.es/sites/default/files/inline-files/2023/06/Trámites compraventa 14-06-23.pdf" },
  idealistaCosts: { label: "idealista: costs and taxes of buying a home in Spain (2026)", url: "https://www.idealista.com/en/news/financial-advice-in-spain/2026/01/12/7875-the-costs-and-taxes-associated-with-buying-a-home-in-spain" },
  costaluzCosts: { label: "Costa Luz Lawyers: purchase costs 2026", url: "https://www.costaluzlawyers.com/spanish-property-purchase-costs-2026-notary-tax-lawyer-fees/" },
  aeatSavings: { label: "Agencia Tributaria: taxation of the savings base", url: "https://sede.agenciatributaria.gob.es/Sede/en_gb/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2025/8-cumplimentacion-irpf/8_4-cuota-integra/8_4_4-gravamen-base-liquidable-ahorro.html" },
  pwcIncome: { label: "PwC tax summaries: Spain personal income", url: "https://taxsummaries.pwc.com/Spain/Individual/Taxes-on-personal-income" },
  pwcOther: { label: "PwC tax summaries: Spain other taxes", url: "https://taxsummaries.pwc.com/Spain/Individual/Other-taxes" },
  cuatrecasasWealth: { label: "Cuatrecasas: new tax measures in Andalusia", url: "https://www.cuatrecasas.com/en/spain/article/spain-new-tax-measures-approved-in-andalusia" },
  aeatResident: { label: "Agencia Tributaria: individual resident in Spain", url: "https://sede.agenciatributaria.gob.es/Sede/en_gb/no-residentes/residencia-personas-fisicas-juridicas/persona-fisica-residente-espana.html" },
  aeatSweden: { label: "Agencia Tributaria: Swedish-source income of Spanish residents", url: "https://sede.agenciatributaria.gob.es/Sede/en_gb/ayuda/manuales-videos-folletos/folletos/folletos-residentes-rentas-extranjeras/suecia.html" },
  skvTreaty: { label: "Skatteverket: tax treaty with Spain (1976, PDF)", url: "https://www4.skatteverket.se/download/18.310431fa16839711955dc39/1698823199673/Skatteavtal%20Spanien.pdf" },
  skvPension: { label: "Skatteverket: foreign pension and moving abroad", url: "https://skatteverket.se/privat/internationellt/nyisverigeochfarpension.4.569165a01749e7ae7891e45.html" },
  beckham: { label: "Wikipedia: Beckham law (art. 93 Ley 35/2006)", url: "https://en.wikipedia.org/wiki/Beckham_law" },
  lista: { label: "BOE: Ley 7/2021 LISTA (consolidated)", url: "https://boe.es/buscar/pdf/2021/BOE-A-2021-20916-consolidado.pdf" },
  listaFaq: { label: "Junta de Andalucía: LISTA consultations v03 (PDF)", url: "https://cdn.juntadeandalucia.es/sites/default/files/inline-files/2024/10/CONSULTAS%20LISTA%20V03.pdf" },
  coamDisciplina: { label: "COA Málaga: summary of urban discipline in the LISTA regulation (2026, PDF)", url: "https://coamalaga.es/wp-content/uploads/2026/03/NT65_RESUMEN_DISCIPLINA_URBANISTICA_RGLISTA_v4.pdf" },
  reglamentoLista: { label: "BOE: Decreto 550/2022, LISTA regulation", url: "https://boe.es/boe/dias/2022/11/29/pdfs/BOE-A-2022-19888.pdf" },
  dl3: { label: "Junta de Andalucía: FAQ on irregular buildings (DL 3/2019, PDF)", url: "https://www.juntadeandalucia.es/export/drupaljda/preguntas_frecuentes_dl_3_2019_12_11_2019.pdf" },
  vutJunta: { label: "BOJA 2024: Decreto 31/2024 on tourist homes", url: "https://www.juntadeandalucia.es/boja/2024/24/50" },
  vutMalaga: { label: "idealista news: Málaga restricts new tourist licences", url: "https://www.idealista.com/news/node/817708" },
  infantil: { label: "Andalucía Informa: free 0–3 education timetable", url: "https://andaluciainforma.eldiario.es/?p=35431" },
  infantilBoja: { label: "BOJA 2026: Decreto 76/2025 first cycle of infant education", url: "https://juntadeandalucia.es/boja/2026/62/23" },
} satisfies Record<string, Source>;

export const SOURCES = S;

const D = "2026-12-15";

/** Numbers used by the cost calculator. */
export const RATES = {
  itp: {
    value: 0.07,
    status: "checked",
    note: "Transfer tax (Impuesto de Transmisiones Patrimoniales) on second-hand homes and land in Andalusia. One flat rate. Paid by the buyer with form Modelo 600. Applied to the higher of the price and the cadastral reference value (valor de referencia).",
    sources: [S.guiafiscalItp, S.taxdownItp, S.interforo],
    checked: D,
  },
  itpReduced: {
    value: 0.035,
    status: "confirm",
    note: "Reduced ITP for a habitual residence up to €150,000 bought by people under 35, large families, single-parent families or people with a disability. Sources disagree on the exact conditions.",
    sources: [S.taxdownItp, S.interforo],
    checked: D,
  },
  iva: {
    value: 0.1,
    status: "checked",
    note: "VAT (IVA) on a new home bought from the developer, replacing ITP. Rustic land and plots pay 21%.",
    sources: [S.idealistaCosts, S.interforo],
    checked: D,
  },
  ajd: {
    value: 0.012,
    status: "checked",
    note: "Stamp duty (Actos Jurídicos Documentados) in Andalusia. Applies to a new-build purchase on top of VAT. A second-hand purchase pays ITP instead. On a mortgage deed the bank pays it.",
    sources: [S.guiafiscalItp, S.interforo],
    checked: D,
  },
  lawyer: { value: 0.01, status: "estimate", note: "Independent lawyer, typically 1 to 1.5% of the price plus 21% VAT. Often a minimum fee of €1,500 to €2,500.", sources: [S.costaluzCosts, S.idealistaCosts], checked: D },
  lawyerVat: { value: 0.21, status: "checked", note: "VAT on professional fees.", sources: [S.costaluzCosts], checked: D },
  notary: { value: 900, status: "estimate", note: "Notary fees are regulated by a government tariff and rise slowly with the price. Roughly €600 to €1,200.", sources: [S.idealistaCosts, S.costaluzCosts], checked: D },
  registry: { value: 550, status: "estimate", note: "Land registry (Registro de la Propiedad). Roughly €400 to €700.", sources: [S.idealistaCosts, S.costaluzCosts], checked: D },
  gestoria: { value: 400, status: "estimate", note: "Gestoría that files the taxes and registers the deed. Often included in the lawyer's fee.", sources: [S.idealistaCosts], checked: D },
  survey: { value: 1200, status: "estimate", note: "For a finca: a building survey plus a topographic survey of the boundaries (often €600 to €2,000). Strongly advised, because registry, cadastre and reality often disagree on rural land.", sources: [S.costaluzCosts], checked: D },
} satisfies Record<string, Rate>;

export interface CostLine {
  label: string;
  amount: number;
  status: Status;
  note: string;
}

/** One-off costs of buying, as separate lines so they can be drawn as a stacked bar. */
export function buyingCosts(price: number, opts: { newBuild: boolean; reducedItp: boolean; rural: boolean }): CostLine[] {
  const lines: CostLine[] = [];
  if (opts.newBuild) {
    lines.push({ label: "VAT (IVA) 10%", amount: price * RATES.iva.value, status: RATES.iva.status, note: RATES.iva.note });
    lines.push({ label: "Stamp duty (AJD) 1.2%", amount: price * RATES.ajd.value, status: RATES.ajd.status, note: RATES.ajd.note });
  } else {
    const r = opts.reducedItp && price <= 150000 ? RATES.itpReduced : RATES.itp;
    lines.push({ label: `Transfer tax (ITP) ${(r.value * 100).toFixed(1)}%`, amount: price * r.value, status: r.status, note: r.note });
  }
  const lawyer = Math.max(1500, price * RATES.lawyer.value) * (1 + RATES.lawyerVat.value);
  lines.push({ label: "Lawyer (1% + VAT)", amount: lawyer, status: "estimate", note: RATES.lawyer.note });
  lines.push({ label: "Notary", amount: RATES.notary.value, status: "estimate", note: RATES.notary.note });
  lines.push({ label: "Land registry", amount: RATES.registry.value, status: "estimate", note: RATES.registry.note });
  lines.push({ label: "Gestoría", amount: RATES.gestoria.value, status: "estimate", note: RATES.gestoria.note });
  if (opts.rural) lines.push({ label: "Surveys (building + boundaries)", amount: RATES.survey.value, status: "estimate", note: RATES.survey.note });
  return lines.map((l) => ({ ...l, amount: Math.round(l.amount) }));
}

export interface Step {
  title: string;
  when: string;
  who: string;
  text: string;
  warn?: string;
}

/** The buying process, in order. */
export const PROCESS: Step[] = [
  { title: "NIE number", when: "Before anything else", who: "You, at a police foreign-office (or a Spanish consulate)", text: "The foreigner's tax identity number. Needed for the bank account, the reservation contract, the deed and every tax. As an EU citizen moving to Spain, you get it with the EU registration certificate (see Moving)." },
  { title: "Spanish bank account", when: "Before the reservation", who: "You", text: "Needed for the payment trail, for IBI and utilities by direct debit, and for any Spanish mortgage." },
  { title: "Hire an independent lawyer", when: "Before you sign or pay anything", who: "You", text: "Choose one who does not work for the agent. Give them a power of attorney if you cannot be in Spain for every step.", warn: "The agent is paid by the seller." },
  { title: "Reservation (señal)", when: "Day 0", who: "You and the seller, through the agent", text: "Often €3,000 to €6,000 to take the house off the market for a few weeks. Make it refundable if due diligence fails, in writing." },
  { title: "Due diligence", when: "2 to 6 weeks", who: "Your lawyer, a surveyor, you", text: "Nota simple from the land registry (owner, size, mortgages, embargoes), cadastral record (Catastro), urban planning certificate from the town hall (land class, legal status, open disciplinary files), IBI and community receipts paid, water rights and well registration, access, boundaries. For rustic land this is the step that decides everything (see the Rural land tab)." },
  { title: "Private purchase contract (arras penitenciales)", when: "After due diligence", who: "You and the seller", text: "Usually a 10% deposit and a completion date. If you walk away you lose the deposit. If the seller walks away they pay you double.", warn: "Sign only after due diligence is complete." },
  { title: "Deed at the notary (escritura)", when: "Completion day, often 1 to 3 months later", who: "You, the seller, the notary", text: "You pay the rest (bank cheque or transfer), receive the keys. The notary checks identities and reads the deed but does not check the planning status for you." },
  { title: "Pay ITP and register", when: "Within weeks after the deed", who: "Your lawyer or gestoría", text: "Modelo 600 for ITP (sources give a deadline of one to two months, confirm with your gestor), then registration in the land registry, which makes you the owner against third parties." },
  { title: "After the purchase", when: "First months", who: "You", text: "Change water, electricity and waste contracts into your name. Set IBI and basura on direct debit. Register at the town hall (empadronamiento). Update the cadastral owner if the notary did not." },
];

export interface Flag {
  level: "red" | "amber" | "green";
  title: string;
  text: string;
  ask: string;
  status: Status;
  sources: Source[];
}

/** What to check when buying a house on rustic land (suelo rústico) in Andalusia. */
export const RURAL_FLAGS: Flag[] = [
  {
    level: "red",
    title: "The house is not legal and not in AFO status",
    text: "Many country houses in Andalusia were built or extended without a licence. Andalusia counted around 300,000 irregular buildings on rustic land. Without a licence or an AFO declaration (asimilado a fuera de ordenación), a building may not be connected to water, sewage or electricity, and no works may be done on it.",
    ask: "Ask the town hall for an urban planning certificate (certificado urbanístico) and for the licence or AFO declaration. Check that the AFO is noted in the land registry.",
    status: "checked",
    sources: [S.dl3, S.lista, S.reglamentoLista],
  },
  {
    level: "amber",
    title: "Time limit for enforcement against illegal works",
    text: "After a time limit runs out (widely reported as 6 years from the end of the works), the town hall can no longer order demolition, and the building can be declared AFO. On specially protected rustic land, in public domain (rivers, livestock trails) and in a few other cases, the administration can act at any time.",
    ask: "Ask your lawyer to confirm the exact period in article 153 of LISTA and whether the land is specially protected.",
    status: "confirm",
    sources: [S.coamDisciplina, S.listaFaq, S.lista],
  },
  {
    level: "red",
    title: "Specially protected land",
    text: "Rustic land can be common (suelo rústico común) or specially protected (especialmente protegido, for example Natura 2000, natural parks, flood zones, river margins). On protected land illegal buildings never become safe and almost nothing new can be built.",
    ask: "The urban planning certificate states the land class. Check also the regional environmental viewer (REDIAM) for protected areas.",
    status: "checked",
    sources: [S.lista],
  },
  {
    level: "amber",
    title: "Registry, cadastre and reality disagree",
    text: "On fincas the registered size, the cadastral size and the actual fenced land often differ, sometimes by thousands of m². Extensions are often missing from the deed.",
    ask: "Compare the nota simple with the cadastral map and a topographic survey. Fix discrepancies before the deed if possible.",
    status: "estimate",
    sources: [S.costaluzCosts],
  },
  {
    level: "amber",
    title: "Water",
    text: "Water may come from a municipal supply, a registered well (pozo), a spring, a shared irrigation community (comunidad de regantes) or a tank filled by lorry. Wells and water rights must be registered with the river basin authority (Confederación Hidrográfica).",
    ask: "Ask for the well registration or water rights and the irrigation community shares, and test water quality and summer flow.",
    status: "estimate",
    sources: [S.dl3],
  },
  {
    level: "amber",
    title: "Access and rights of way",
    text: "A finca reached over a neighbour's land needs a registered right of way (servidumbre de paso). Livestock trails (vías pecuarias) and river beds are public land and cannot be built on or fenced.",
    ask: "Check in the nota simple that access is a public road or a registered servidumbre.",
    status: "estimate",
    sources: [S.lista],
  },
  {
    level: "amber",
    title: "Sewage, electricity and fire",
    text: "Most fincas use a septic tank (fosa séptica), which needs to be compliant. Off-grid solar is common. Houses in or near forest land must keep the surroundings cleared and may need a fire self-protection plan.",
    ask: "Ask for the septic tank details, the electricity bulletin (boletín eléctrico) and any fire plan obligations from the town hall.",
    status: "estimate",
    sources: [S.lista],
  },
  {
    level: "green",
    title: "Signs of a clean purchase",
    text: "Licence of first occupation or AFO noted in the registry, building included in the cadastre with the right size, land class common rustic, registered well, public road access, no open planning files.",
    ask: "If all of these are in place, the remaining risk is mostly the condition of the building.",
    status: "estimate",
    sources: [S.dl3],
  },
];

export interface TaxItem {
  name: string;
  spanish: string;
  when: string;
  what: string;
  amount: string;
  status: Status;
  sources: Source[];
}

/** Taxes you pay as a Spanish tax resident who owns a home in Andalusia. */
export const RESIDENT_TAXES: TaxItem[] = [
  { name: "Income tax", spanish: "IRPF", when: "Return filed April to 30 June for the previous year", what: "Residents pay on worldwide income. General income (salary, pension, rent) on a progressive scale with a state and an Andalusian part.", amount: "Progressive, roughly 19% to 47% on general income", status: "confirm", sources: [S.pwcIncome] },
  { name: "Tax on savings income", spanish: "IRPF base del ahorro", when: "Same return", what: "Interest, dividends and capital gains (including a gain on selling a house).", amount: "19% to €6k, 21% to €50k, 23% to €200k, 27% to €300k, 30% above", status: "checked", sources: [S.aeatSavings, S.pwcIncome] },
  { name: "Foreign assets declaration", spanish: "Modelo 720", when: "By 31 March, the first year and when values change a lot", what: "An information return (not a tax) for accounts, securities and property abroad above €50,000 per category. Penalties were reduced after a 2022 EU court ruling but filing is still required.", amount: "No tax, only a declaration", status: "confirm", sources: [S.pwcOther] },
  { name: "Wealth tax", spanish: "Impuesto sobre el Patrimonio", when: "With the income tax return", what: "Andalusia gives a 100% rebate, so no regional wealth tax is due. A return is still needed if your assets exceed €2 million.", amount: "€0 in Andalusia", status: "checked", sources: [S.cuatrecasasWealth, S.pwcOther] },
  { name: "Solidarity tax on large fortunes", spanish: "ITSGF", when: "If net wealth exceeds €3 million", what: "A national tax that catches wealth the regions exempt.", amount: "Only above €3 million net", status: "confirm", sources: [S.pwcOther] },
  { name: "Property tax", spanish: "IBI", when: "Yearly, date set by the town hall", what: "Municipal tax on the cadastral value. Rustic land is usually cheap. A finca often has two receipts (rústica for the land, urbana for the house).", amount: "Often a few hundred € per year in rural towns", status: "estimate", sources: [S.idealistaCosts] },
  { name: "Waste collection", spanish: "Basura", when: "Yearly", what: "Municipal or provincial waste fee.", amount: "Roughly €50 to €200 per year", status: "estimate", sources: [S.idealistaCosts] },
  { name: "Municipal gain tax when you sell", spanish: "Plusvalía municipal (IIVTNU)", when: "When you sell, paid by the seller", what: "Tax on the increase in urban land value. Rustic land is not subject to it.", amount: "Depends on the town and years owned", status: "checked", sources: [S.idealistaCosts] },
];

export interface Note {
  title: string;
  text: string;
  status: Status;
  sources: Source[];
}

/** Moving to Spain as an EU citizen. */
export const MOVING: Note[] = [
  { title: "When you become a Spanish tax resident", text: "You are resident if you spend more than 183 days in Spain in a calendar year, or if your main economic interests or your spouse and minor children are in Spain. Days need not be consecutive.", status: "checked", sources: [S.aeatResident] },
  { title: "EU registration certificate", text: "EU citizens staying more than three months register at the foreigners' office or police (Certificado de registro de ciudadano de la UE, the green certificate with your NIE). You show work, self-employment, or enough income plus health insurance.", status: "confirm", sources: [S.aeatResident] },
  { title: "Town hall registration (empadronamiento)", text: "Register at the town hall where you live. Needed for schools, healthcare and many local services, and it counts as evidence of residence.", status: "estimate", sources: [] },
  { title: "Sweden and Spain tax treaty", text: "The 1976 treaty between Sweden and Spain applies. Spain credits Spanish tax on some Swedish pensions under it. Sweden can also keep taxing some income after you move if you keep an essential connection to Sweden (väsentlig anknytning). Plan the move year with a tax adviser in both countries.", status: "confirm", sources: [S.skvTreaty, S.aeatSweden, S.skvPension] },
  { title: "Beckham regime (impatriates)", text: "If you move to Spain to work (for example as an employee or for a Spanish company), you may opt to be taxed as a non-resident on Spanish income at a flat rate for six years. You must apply within six months of registering with Spanish social security.", status: "confirm", sources: [S.beckham] },
  { title: "Kindergarten 0–3 (escuela infantil)", text: "In Andalusia, places for children aged 1 and 2 are free in the 2026–27 school year. Free places for children under 1 are planned for 2027–28. Places in authorised centres are allocated through the Junta's application process each spring.", status: "confirm", sources: [S.infantil, S.infantilBoja] },
  { title: "School from 3", text: "Second-cycle infant school (3 to 6) is free in public schools and school is compulsory from 6 to 16. Village schools are often small (CEIP). International schools are private and mostly on the coast near Málaga, Marbella, Sotogrande, Almuñécar and Granada city.", status: "estimate", sources: [] },
];

/** Renting out the house as a tourist home. */
export const RENTING: Note[] = [
  { title: "Tourist home registration", text: "Short holiday lets must be registered in the Andalusian tourism register (Registro de Turismo de Andalucía) before advertising.", status: "checked", sources: [S.vutJunta] },
  { title: "Town halls can limit tourist homes", text: "Since Decreto 31/2024, town halls may cap the number of tourist homes by building, area or period through their planning rules. Málaga city has stopped new registrations in saturated areas, and the Junta cancelled thousands of registrations since 2024.", status: "checked", sources: [S.vutJunta, S.vutMalaga] },
  { title: "Rural houses", text: "A house on rustic land must also be legal (licence or AFO) to be registered for tourism. Check the town's rules before you count on rental income.", status: "estimate", sources: [S.lista] },
];
