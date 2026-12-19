/**
 * Laws, regulations and taxes for buying a rural finca or village house in Andalusia and moving to Spain.
 * Every number lives here with a status, a source and the date it was checked (decision D012).
 * "checked": consistent across official or several independent sources.
 * "confirm": sources disagree, or only secondary sources were found. Ask your lawyer or gestor.
 * This is orientation for planning, not legal or tax advice.
 */

export type Status = "checked" | "confirm" | "estimate";

/** Every text exists in English and Farsi (decision D023). tests/guide.test.ts checks that no fa is missing. */
export type T = { en: string; fa: string };

export interface Source {
  label: string;
  url: string;
}

export interface Rate {
  value: number;
  status: Status;
  note: T;
  sources: Source[];
  checked: string;
}

const S = {
  guiafiscalItp: { label: "Guía fiscal: ITP-AJD Andalucía 2026", url: "https://guiafiscal.es/patrimonio/itp/andalucia/" },
  taxdownItp: { label: "TaxDown: ITP en Andalucía", url: "https://taxdown.es/informacion-impuestos/itp-andalucia" },
  interforo: { label: "Interforo Abogados: impuestos compra vivienda Andalucía 2026", url: "https://interforoabogados.com/contenido-legal/impuestos-compra-vivienda-andalucia-2026/" },
  juntaTramites: { label: "Junta de Andalucía: trámites de compraventa (PDF)", url: "https://www.juntadeandalucia.es/sites/default/files/inline-files/2023/06/Trámites compraventa 14-06-23.pdf" },
  idealistaOngoing: { label: "idealista: the real and ongoing costs when buying property in Spain (2026)", url: "https://www.idealista.com/en/news/financial-advice-in-spain/2026/05/07/896032-the-real-and-ongoing-costs-when-buying-property-in-spain" },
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
    note: { en: "Transfer tax (Impuesto de Transmisiones Patrimoniales) on second-hand homes and land in Andalusia. One flat rate. Paid by the buyer with form Modelo 600. Applied to the higher of the price and the cadastral reference value (valor de referencia).", fa: "مالیات نقل‌وانتقال دارایی (Impuesto de Transmisiones Patrimoniales) بر خانه و زمینِ دست‌دوم در اندلس، با یک نرخ ثابت. خریدار آن را با فرم Modelo 600 می‌پردازد. مبنای آن بیشترینِ قیمت و ارزش مرجع کاداستر (valor de referencia) است." },
    sources: [S.guiafiscalItp, S.taxdownItp, S.interforo],
    checked: D,
  },
  itpReduced: {
    value: 0.035,
    status: "confirm",
    note: { en: "Reduced ITP for a habitual residence up to €150,000 bought by people under 35, large families, single-parent families or people with a disability. Sources disagree on the exact conditions.", fa: "ITP کاهش‌یافته برای اقامتگاه دائمی تا 150,000 یورو، برای خریداران زیر 35 سال، خانواده‌های پرجمعیت، خانواده‌های تک‌والد یا افراد دارای معلولیت. منابع دربارهٔ شرایط دقیق آن هم‌نظر نیستند." },
    sources: [S.taxdownItp, S.interforo],
    checked: D,
  },
  iva: {
    value: 0.1,
    status: "checked",
    note: { en: "VAT (IVA) on a new home bought from the developer, replacing ITP. Rustic land and plots pay 21%.", fa: "مالیات بر ارزش افزوده (IVA) بر خانهٔ نوساز که از سازنده خریده می‌شود و جای ITP را می‌گیرد. زمین روستایی و قطعه‌زمین 21% می‌پردازند." },
    sources: [S.idealistaCosts, S.interforo],
    checked: D,
  },
  ajd: {
    value: 0.012,
    status: "checked",
    note: { en: "Stamp duty (Actos Jurídicos Documentados) in Andalusia. Applies to a new-build purchase on top of VAT. A second-hand purchase pays ITP instead. On a mortgage deed the bank pays it.", fa: "حق تمبر (Actos Jurídicos Documentados) در اندلس. در خرید نوساز علاوه بر IVA پرداخت می‌شود. خرید دست‌دوم به جای آن ITP می‌پردازد. در سند وام، بانک آن را می‌پردازد." },
    sources: [S.guiafiscalItp, S.interforo],
    checked: D,
  },
  lawyer: { value: 0.01, status: "estimate", note: { en: "Independent lawyer, typically 1 to 1.5% of the price plus 21% VAT. Often a minimum fee of €1,500 to €2,500.", fa: "وکیل مستقل، معمولاً 1 تا 1.5 درصد قیمت به‌علاوهٔ 21% مالیات بر ارزش افزوده. اغلب حداقلِ دستمزد 1,500 تا 2,500 یورو است." }, sources: [S.costaluzCosts, S.idealistaCosts], checked: D },
  lawyerVat: { value: 0.21, status: "checked", note: { en: "VAT on professional fees.", fa: "مالیات بر ارزش افزوده بر دستمزدهای حرفه‌ای." }, sources: [S.costaluzCosts], checked: D },
  notary: { value: 900, status: "estimate", note: { en: "Notary fees are regulated by a government tariff and rise slowly with the price. Roughly €600 to €1,200.", fa: "تعرفهٔ دفتر اسناد رسمی را دولت تعیین می‌کند و با بالا رفتن قیمت کمی بیشتر می‌شود. حدود 600 تا 1,200 یورو." }, sources: [S.idealistaCosts, S.costaluzCosts], checked: D },
  registry: { value: 550, status: "estimate", note: { en: "Land registry (Registro de la Propiedad). Roughly €400 to €700.", fa: "ثبت املاک (Registro de la Propiedad). حدود 400 تا 700 یورو." }, sources: [S.idealistaCosts, S.costaluzCosts], checked: D },
  gestoria: { value: 400, status: "estimate", note: { en: "Gestoría that files the taxes and registers the deed. Often included in the lawyer's fee.", fa: "گستوریا (Gestoría) اظهارنامه‌های مالیاتی را ثبت می‌کند و سند را به ثبت می‌رساند. اغلب در دستمزد وکیل گنجانده شده است." }, sources: [S.idealistaCosts], checked: D },
  survey: { value: 1200, status: "estimate", note: { en: "For a finca: a building survey plus a topographic survey of the boundaries (often €600 to €2,000). Strongly advised, because registry, cadastre and reality often disagree on rural land.", fa: "برای فینکا: بازرسی فنی ساختمان و نقشه‌برداری مرزهای زمین (اغلب 600 تا 2,000 یورو). به‌شدت توصیه می‌شود، چون در زمین روستایی ثبت، کاداستر و واقعیت اغلب با هم نمی‌خوانند." }, sources: [S.costaluzCosts], checked: D },
} satisfies Record<string, Rate>;

/**
 * Typical yearly costs of owning a rural house, used by the true-cost calculation (decision D028).
 * All are estimates you can replace per house with your own figures.
 */
export const YEARLY = {
  ibi: { value: 400, status: "estimate", note: { en: "Property tax (IBI). Rural receipts are often a few hundred euros a year. Ask the seller for the last receipt.", fa: "مالیات ملک (IBI). قبض‌های روستایی اغلب چند صد یورو در سال است. آخرین رسید را از فروشنده بخواهید." }, sources: [S.idealistaOngoing], checked: D },
  basura: { value: 120, status: "estimate", note: { en: "Waste collection (basura), roughly €50 to €200 a year.", fa: "جمع‌آوری زباله (basura)، حدود 50 تا 200 یورو در سال." }, sources: [S.idealistaOngoing], checked: D },
  insurance: { value: 350, status: "estimate", note: { en: "Home insurance for a detached rural house.", fa: "بیمهٔ خانهٔ مستقل روستایی." }, sources: [S.idealistaOngoing], checked: D },
  maintenance: { value: 0.01, status: "estimate", note: { en: "Maintenance, a common rule of thumb of 1% of the price a year (more for old cortijos, pools and long tracks).", fa: "نگهداری، قاعدهٔ رایج 1% قیمت در سال (برای کورتیخوی قدیمی، استخر و راه طولانی بیشتر)." }, sources: [S.idealistaOngoing], checked: D },
} satisfies Record<string, Rate>;

export interface CostLine {
  label: T;
  amount: number;
  status: Status;
  note: T;
}

/** One-off costs of buying, as separate lines so they can be drawn as a stacked bar. */
export function buyingCosts(price: number, opts: { newBuild: boolean; reducedItp: boolean; rural: boolean }): CostLine[] {
  const lines: CostLine[] = [];
  if (opts.newBuild) {
    lines.push({ label: { en: "VAT (IVA) 10%", fa: "مالیات بر ارزش افزوده (IVA) 10%" }, amount: price * RATES.iva.value, status: RATES.iva.status, note: RATES.iva.note });
    lines.push({ label: { en: "Stamp duty (AJD) 1.2%", fa: "حق تمبر (AJD) 1.2%" }, amount: price * RATES.ajd.value, status: RATES.ajd.status, note: RATES.ajd.note });
  } else {
    const r = opts.reducedItp && price <= 150000 ? RATES.itpReduced : RATES.itp;
    const pct = `${(r.value * 100).toFixed(1)}%`;
    lines.push({ label: { en: `Transfer tax (ITP) ${pct}`, fa: `مالیات نقل‌وانتقال (ITP) ${pct}` }, amount: price * r.value, status: r.status, note: r.note });
  }
  const lawyer = Math.max(1500, price * RATES.lawyer.value) * (1 + RATES.lawyerVat.value);
  lines.push({ label: { en: "Lawyer (1% + VAT)", fa: "وکیل (1% + مالیات بر ارزش افزوده)" }, amount: lawyer, status: "estimate", note: RATES.lawyer.note });
  lines.push({ label: { en: "Notary", fa: "دفتر اسناد رسمی (Notario)" }, amount: RATES.notary.value, status: "estimate", note: RATES.notary.note });
  lines.push({ label: { en: "Land registry", fa: "ثبت املاک (Registro)" }, amount: RATES.registry.value, status: "estimate", note: RATES.registry.note });
  lines.push({ label: { en: "Gestoría", fa: "گستوریا (Gestoría)" }, amount: RATES.gestoria.value, status: "estimate", note: RATES.gestoria.note });
  if (opts.rural) lines.push({ label: { en: "Surveys (building + boundaries)", fa: "نقشه‌برداری (ساختمان و مرزها)" }, amount: RATES.survey.value, status: "estimate", note: RATES.survey.note });
  return lines.map((l) => ({ ...l, amount: Math.round(l.amount) }));
}

export interface Step {
  title: T;
  when: T;
  who: T;
  text: T;
  warn?: T;
}

/** The buying process, in order. */
export const PROCESS: Step[] = [
  { title: { en: "NIE number", fa: "شمارهٔ NIE" }, when: { en: "Before anything else", fa: "پیش از هر کاری" }, who: { en: "You, at a police foreign-office (or a Spanish consulate)", fa: "خودتان، در ادارهٔ اتباع خارجی پلیس (یا کنسولگری اسپانیا)" }, text: { en: "The foreigner's tax identity number. Needed for the bank account, the reservation contract, the deed and every tax. As an EU citizen moving to Spain, you get it with the EU registration certificate (see Moving).", fa: "شمارهٔ شناسایی مالیاتی اتباع خارجی. برای حساب بانکی، قرارداد رزرو، سند و همهٔ مالیات‌ها لازم است. شما به‌عنوان شهروند اتحادیهٔ اروپا که به اسپانیا مهاجرت می‌کنید، آن را همراه با گواهی ثبت اتحادیهٔ اروپا می‌گیرید (بخش «مهاجرت» را ببینید)." } },
  { title: { en: "Spanish bank account", fa: "حساب بانکی اسپانیایی" }, when: { en: "Before the reservation", fa: "پیش از رزرو" }, who: { en: "You", fa: "خودتان" }, text: { en: "Needed for the payment trail, for IBI and utilities by direct debit, and for any Spanish mortgage.", fa: "برای ثبت مسیر پرداخت، برای پرداخت خودکار IBI و قبض‌ها و برای هر وام مسکن اسپانیایی لازم است." } },
  { title: { en: "Hire an independent lawyer", fa: "وکیل مستقل بگیرید" }, when: { en: "Before you sign or pay anything", fa: "پیش از امضا یا پرداخت هر چیزی" }, who: { en: "You", fa: "خودتان" }, text: { en: "Choose one who does not work for the agent. Give them a power of attorney if you cannot be in Spain for every step.", fa: "وکیلی انتخاب کنید که برای بنگاه کار نکند. اگر نمی‌توانید در همهٔ مراحل در اسپانیا باشید، به او وکالت‌نامه بدهید." }, warn: { en: "The agent is paid by the seller.", fa: "دستمزد بنگاه را فروشنده می‌پردازد." } },
  { title: { en: "Reservation (señal)", fa: "رزرو (señal)" }, when: { en: "Day 0", fa: "روز صفر" }, who: { en: "You and the seller, through the agent", fa: "شما و فروشنده، از طریق بنگاه" }, text: { en: "Often €3,000 to €6,000 to take the house off the market for a few weeks. Make it refundable if due diligence fails, in writing.", fa: "اغلب 3,000 تا 6,000 یورو تا خانه چند هفته از بازار خارج شود. کتباً شرط کنید که اگر بررسی‌ها مشکلی نشان داد، این مبلغ برگردانده شود." } },
  { title: { en: "Due diligence", fa: "بررسی حقوقی و فنی (due diligence)" }, when: { en: "2 to 6 weeks", fa: "2 تا 6 هفته" }, who: { en: "Your lawyer, a surveyor, you", fa: "وکیل شما، یک کارشناس فنی و خودتان" }, text: { en: "Nota simple from the land registry (owner, size, mortgages, embargoes), cadastral record (Catastro), urban planning certificate from the town hall (land class, legal status, open disciplinary files), IBI and community receipts paid, water rights and well registration, access, boundaries. For rustic land this is the step that decides everything (see the Rural land tab).", fa: "Nota simple از ادارهٔ ثبت (مالک، مساحت، وام‌ها، توقیف‌ها)، پروندهٔ کاداستر (Catastro)، گواهی شهرسازی از شهرداری (نوع زمین، وضعیت قانونی، پرونده‌های تخلف باز)، پرداخت‌شده بودن IBI و هزینه‌های مشترک، حق آب و ثبت چاه، راه دسترسی و مرزها. برای زمین روستایی این مرحله همه‌چیز را تعیین می‌کند (زبانهٔ «زمین روستایی» را ببینید)." } },
  { title: { en: "Private purchase contract (arras penitenciales)", fa: "قرارداد خصوصی خرید (arras penitenciales)" }, when: { en: "After due diligence", fa: "پس از بررسی‌ها" }, who: { en: "You and the seller", fa: "شما و فروشنده" }, text: { en: "Usually a 10% deposit and a completion date. If you walk away you lose the deposit. If the seller walks away they pay you double.", fa: "معمولاً 10% بیعانه و یک تاریخ نهایی. اگر شما منصرف شوید بیعانه را از دست می‌دهید. اگر فروشنده منصرف شود باید دو برابر آن را به شما بپردازد." }, warn: { en: "Sign only after due diligence is complete.", fa: "فقط پس از کامل شدن بررسی‌ها امضا کنید." } },
  { title: { en: "Deed at the notary (escritura)", fa: "سند در دفتر اسناد رسمی (escritura)" }, when: { en: "Completion day, often 1 to 3 months later", fa: "روز انتقال، اغلب 1 تا 3 ماه بعد" }, who: { en: "You, the seller, the notary", fa: "شما، فروشنده و سردفتر" }, text: { en: "You pay the rest (bank cheque or transfer), receive the keys. The notary checks identities and reads the deed but does not check the planning status for you.", fa: "باقی مبلغ را می‌پردازید (چک بانکی یا انتقال) و کلیدها را می‌گیرید. سردفتر هویت‌ها را بررسی و سند را قرائت می‌کند، اما وضعیت شهرسازی را برای شما بررسی نمی‌کند." } },
  { title: { en: "Pay ITP and register", fa: "پرداخت ITP و ثبت" }, when: { en: "Within weeks after the deed", fa: "چند هفته پس از سند" }, who: { en: "Your lawyer or gestoría", fa: "وکیل یا گستوریای شما" }, text: { en: "Modelo 600 for ITP (sources give a deadline of one to two months, confirm with your gestor), then registration in the land registry, which makes you the owner against third parties.", fa: "Modelo 600 برای ITP (منابع مهلت یک تا دو ماه را ذکر می‌کنند، با گستور خود تأیید کنید)، سپس ثبت در ادارهٔ ثبت املاک که شما را در برابر دیگران مالک رسمی می‌کند." } },
  { title: { en: "After the purchase", fa: "پس از خرید" }, when: { en: "First months", fa: "ماه‌های اول" }, who: { en: "You", fa: "خودتان" }, text: { en: "Change water, electricity and waste contracts into your name. Set IBI and basura on direct debit. Register at the town hall (empadronamiento). Update the cadastral owner if the notary did not.", fa: "قرارداد آب، برق و زباله را به نام خودتان کنید. IBI و basura را روی پرداخت خودکار بگذارید. در شهرداری ثبت‌نام کنید (empadronamiento). اگر سردفتر مالک کاداستر را عوض نکرده، آن را به‌روز کنید." } },
];

export interface Flag {
  level: "red" | "amber" | "green";
  title: T;
  text: T;
  ask: T;
  status: Status;
  sources: Source[];
}

/** What to check when buying a house on rustic land (suelo rústico) in Andalusia. */
export const RURAL_FLAGS: Flag[] = [
  {
    level: "red",
    title: { en: "The house is not legal and not in AFO status", fa: "خانه قانونی نیست و وضعیت AFO هم ندارد" },
    text: { en: "Many country houses in Andalusia were built or extended without a licence. Andalusia counted around 300,000 irregular buildings on rustic land. Without a licence or an AFO declaration (asimilado a fuera de ordenación), a building may not be connected to water, sewage or electricity, and no works may be done on it.", fa: "بسیاری از خانه‌های روستایی اندلس بدون پروانه ساخته یا گسترش یافته‌اند. اندلس حدود 300,000 ساختمان غیرقانونی در زمین روستایی شمرده است. بدون پروانه یا اعلامیهٔ AFO (asimilado a fuera de ordenación)، ساختمان را نمی‌توان به آب، فاضلاب یا برق وصل کرد و هیچ کار ساختمانی روی آن مجاز نیست." },
    ask: { en: "Ask the town hall for an urban planning certificate (certificado urbanístico) and for the licence or AFO declaration. Check that the AFO is noted in the land registry.", fa: "از شهرداری گواهی شهرسازی (certificado urbanístico) و پروانه یا اعلامیهٔ AFO را بخواهید. بررسی کنید که AFO در ادارهٔ ثبت املاک درج شده باشد." },
    status: "checked",
    sources: [S.dl3, S.lista, S.reglamentoLista],
  },
  {
    level: "amber",
    title: { en: "Time limit for enforcement against illegal works", fa: "مهلت برخورد با ساخت‌وساز غیرقانونی" },
    text: { en: "After a time limit runs out (widely reported as 6 years from the end of the works), the town hall can no longer order demolition, and the building can be declared AFO. On specially protected rustic land, in public domain (rivers, livestock trails) and in a few other cases, the administration can act at any time.", fa: "پس از پایان یک مهلت (که به‌طور گسترده 6 سال از پایان ساخت گزارش شده)، شهرداری دیگر نمی‌تواند دستور تخریب بدهد و ساختمان می‌تواند AFO اعلام شود. در زمین روستاییِ ویژه حفاظت‌شده، در اموال عمومی (رودخانه‌ها، راه‌های دام) و چند مورد دیگر، اداره در هر زمانی می‌تواند اقدام کند." },
    ask: { en: "Ask your lawyer to confirm the exact period in article 153 of LISTA and whether the land is specially protected.", fa: "از وکیل خود بخواهید مهلت دقیق را در مادهٔ 153 قانون LISTA تأیید کند و بررسی کند که آیا زمین ویژه حفاظت‌شده است." },
    status: "confirm",
    sources: [S.coamDisciplina, S.listaFaq, S.lista],
  },
  {
    level: "red",
    title: { en: "Specially protected land", fa: "زمین ویژه حفاظت‌شده" },
    text: { en: "Rustic land can be common (suelo rústico común) or specially protected (especialmente protegido, for example Natura 2000, natural parks, flood zones, river margins). On protected land illegal buildings never become safe and almost nothing new can be built.", fa: "زمین روستایی می‌تواند عادی (suelo rústico común) یا ویژه حفاظت‌شده (especialmente protegido، مثلاً Natura 2000، پارک‌های طبیعی، مناطق سیل‌گیر، حاشیهٔ رودخانه‌ها) باشد. در زمین حفاظت‌شده ساختمان غیرقانونی هرگز امن نمی‌شود و تقریباً هیچ ساخت تازه‌ای مجاز نیست." },
    ask: { en: "The urban planning certificate states the land class. Check also the regional environmental viewer (REDIAM) for protected areas.", fa: "گواهی شهرسازی نوع زمین را می‌گوید. نقشهٔ محیط‌زیستی منطقه (REDIAM) را هم برای مناطق حفاظت‌شده بررسی کنید." },
    status: "checked",
    sources: [S.lista],
  },
  {
    level: "amber",
    title: { en: "Registry, cadastre and reality disagree", fa: "ثبت، کاداستر و واقعیت با هم نمی‌خوانند" },
    text: { en: "On fincas the registered size, the cadastral size and the actual fenced land often differ, sometimes by thousands of m². Extensions are often missing from the deed.", fa: "در فینکاها مساحت ثبت‌شده، مساحت کاداستر و زمینِ واقعیِ محصور اغلب متفاوت است، گاهی هزاران متر مربع. گسترش‌های ساختمان هم اغلب در سند نیامده‌اند." },
    ask: { en: "Compare the nota simple with the cadastral map and a topographic survey. Fix discrepancies before the deed if possible.", fa: "Nota simple را با نقشهٔ کاداستر و یک نقشه‌برداری مقایسه کنید. اگر ممکن است، اختلاف‌ها را پیش از سند برطرف کنید." },
    status: "estimate",
    sources: [S.costaluzCosts],
  },
  {
    level: "amber",
    title: { en: "Water", fa: "آب" },
    text: { en: "Water may come from a municipal supply, a registered well (pozo), a spring, a shared irrigation community (comunidad de regantes) or a tank filled by lorry. Wells and water rights must be registered with the river basin authority (Confederación Hidrográfica).", fa: "آب ممکن است از شبکهٔ شهری، یک چاه ثبت‌شده (pozo)، چشمه، تعاونی آبیاری مشترک (comunidad de regantes) یا مخزنی که با تانکر پر می‌شود بیاید. چاه‌ها و حق آب باید نزد سازمان حوضهٔ آبریز (Confederación Hidrográfica) ثبت شوند." },
    ask: { en: "Ask for the well registration or water rights and the irrigation community shares, and test water quality and summer flow.", fa: "مدرک ثبت چاه یا حق آب و سهم تعاونی آبیاری را بخواهید و کیفیت آب و میزان آن در تابستان را آزمایش کنید." },
    status: "estimate",
    sources: [S.dl3],
  },
  {
    level: "amber",
    title: { en: "Access and rights of way", fa: "راه دسترسی و حق عبور" },
    text: { en: "A finca reached over a neighbour's land needs a registered right of way (servidumbre de paso). Livestock trails (vías pecuarias) and river beds are public land and cannot be built on or fenced.", fa: "فینکایی که از روی زمین همسایه به آن می‌رسید به حق عبور ثبت‌شده (servidumbre de paso) نیاز دارد. راه‌های دام (vías pecuarias) و بستر رودخانه‌ها زمین عمومی‌اند و نمی‌توان روی آن‌ها ساخت یا حصار کشید." },
    ask: { en: "Check in the nota simple that access is a public road or a registered servidumbre.", fa: "در Nota simple بررسی کنید که دسترسی از یک راه عمومی یا یک servidumbre ثبت‌شده باشد." },
    status: "estimate",
    sources: [S.lista],
  },
  {
    level: "amber",
    title: { en: "Sewage, electricity and fire", fa: "فاضلاب، برق و آتش‌سوزی" },
    text: { en: "Most fincas use a septic tank (fosa séptica), which needs to be compliant. Off-grid solar is common. Houses in or near forest land must keep the surroundings cleared and may need a fire self-protection plan.", fa: "بیشتر فینکاها از سپتیک (fosa séptica) استفاده می‌کنند که باید مطابق مقررات باشد. برق خورشیدی مستقل رایج است. خانه‌های داخل یا نزدیک جنگل باید اطراف خود را پاک نگه دارند و ممکن است به طرح خودحفاظتی در برابر آتش نیاز داشته باشند." },
    ask: { en: "Ask for the septic tank details, the electricity bulletin (boletín eléctrico) and any fire plan obligations from the town hall.", fa: "مشخصات سپتیک، گواهی برق (boletín eléctrico) و هر تعهدی دربارهٔ طرح آتش‌سوزی را از شهرداری بخواهید." },
    status: "estimate",
    sources: [S.lista],
  },
  {
    level: "green",
    title: { en: "Signs of a clean purchase", fa: "نشانه‌های یک خرید سالم" },
    text: { en: "Licence of first occupation or AFO noted in the registry, building included in the cadastre with the right size, land class common rustic, registered well, public road access, no open planning files.", fa: "پروانهٔ نخستین سکونت یا AFO در ادارهٔ ثبت درج شده، ساختمان با مساحت درست در کاداستر آمده، نوع زمین روستایی عادی است، چاه ثبت شده، دسترسی از راه عمومی است و پروندهٔ شهرسازی بازی وجود ندارد." },
    ask: { en: "If all of these are in place, the remaining risk is mostly the condition of the building.", fa: "اگر همهٔ این‌ها برقرار باشد، خطر باقی‌مانده بیشتر به وضعیت فنی ساختمان مربوط است." },
    status: "estimate",
    sources: [S.dl3],
  },
];

export interface TaxItem {
  name: T;
  spanish: string;
  when: T;
  what: T;
  amount: T;
  status: Status;
  sources: Source[];
}

/** Taxes you pay as a Spanish tax resident who owns a home in Andalusia. */
export const RESIDENT_TAXES: TaxItem[] = [
  { name: { en: "Income tax", fa: "مالیات بر درآمد" }, spanish: "IRPF", when: { en: "Return filed April to 30 June for the previous year", fa: "اظهارنامه از آوریل تا 30 ژوئن برای سال قبل" }, what: { en: "Residents pay on worldwide income. General income (salary, pension, rent) on a progressive scale with a state and an Andalusian part.", fa: "مقیمان بر درآمد جهانی خود مالیات می‌پردازند. درآمد عمومی (حقوق، مستمری، اجاره) با نرخی تصاعدی شامل سهم دولت و سهم اندلس." }, amount: { en: "Progressive, roughly 19% to 47% on general income", fa: "تصاعدی، تقریباً 19% تا 47% بر درآمد عمومی" }, status: "confirm", sources: [S.pwcIncome] },
  { name: { en: "Tax on savings income", fa: "مالیات بر درآمد پس‌انداز" }, spanish: "IRPF base del ahorro", when: { en: "Same return", fa: "همان اظهارنامه" }, what: { en: "Interest, dividends and capital gains (including a gain on selling a house).", fa: "سود بانکی، سود سهام و سود سرمایه (از جمله سود فروش خانه)." }, amount: { en: "19% to €6k, 21% to €50k, 23% to €200k, 27% to €300k, 30% above", fa: "19% تا 6 هزار یورو، 21% تا 50 هزار، 23% تا 200 هزار، 27% تا 300 هزار، 30% بالاتر" }, status: "checked", sources: [S.aeatSavings, S.pwcIncome] },
  { name: { en: "Foreign assets declaration", fa: "اظهارنامهٔ دارایی‌های خارجی" }, spanish: "Modelo 720", when: { en: "By 31 March, the first year and when values change a lot", fa: "تا 31 مارس، سال اول و هر بار که ارزش‌ها خیلی تغییر کنند" }, what: { en: "An information return (not a tax) for accounts, securities and property abroad above €50,000 per category. Penalties were reduced after a 2022 EU court ruling but filing is still required.", fa: "اظهارنامه‌ای اطلاعاتی (نه مالیات) برای حساب‌ها، اوراق بهادار و املاک در خارج، بیش از 50,000 یورو در هر دسته. پس از رأی دادگاه اتحادیهٔ اروپا در 2022 جریمه‌ها کاهش یافت، اما ارائهٔ آن همچنان الزامی است." }, amount: { en: "No tax, only a declaration", fa: "بدون مالیات، فقط اظهارنامه" }, status: "confirm", sources: [S.pwcOther] },
  { name: { en: "Wealth tax", fa: "مالیات بر ثروت" }, spanish: "Impuesto sobre el Patrimonio", when: { en: "With the income tax return", fa: "همراه اظهارنامهٔ مالیات بر درآمد" }, what: { en: "Andalusia gives a 100% rebate, so no regional wealth tax is due. A return is still needed if your assets exceed €2 million.", fa: "اندلس 100% تخفیف می‌دهد، پس مالیات منطقه‌ای بر ثروت پرداخت نمی‌شود. اگر دارایی شما بیش از 2 میلیون یورو باشد، باز هم باید اظهارنامه بدهید." }, amount: { en: "€0 in Andalusia", fa: "صفر یورو در اندلس" }, status: "checked", sources: [S.cuatrecasasWealth, S.pwcOther] },
  { name: { en: "Solidarity tax on large fortunes", fa: "مالیات همبستگی بر ثروت‌های بزرگ" }, spanish: "ITSGF", when: { en: "If net wealth exceeds €3 million", fa: "اگر خالص دارایی بیش از 3 میلیون یورو باشد" }, what: { en: "A national tax that catches wealth the regions exempt.", fa: "مالیاتی ملی که ثروتی را که مناطق معاف کرده‌اند در بر می‌گیرد." }, amount: { en: "Only above €3 million net", fa: "فقط بالای 3 میلیون یورو خالص" }, status: "confirm", sources: [S.pwcOther] },
  { name: { en: "Property tax", fa: "مالیات بر ملک" }, spanish: "IBI", when: { en: "Yearly, date set by the town hall", fa: "سالانه، تاریخ را شهرداری تعیین می‌کند" }, what: { en: "Municipal tax on the cadastral value. Rustic land is usually cheap. A finca often has two receipts (rústica for the land, urbana for the house).", fa: "مالیات شهرداری بر ارزش کاداستر. زمین روستایی معمولاً ارزان است. فینکا اغلب دو قبض دارد (rústica برای زمین و urbana برای خانه)." }, amount: { en: "Often a few hundred € per year in rural towns", fa: "در شهرهای روستایی اغلب چند صد یورو در سال" }, status: "estimate", sources: [S.idealistaCosts] },
  { name: { en: "Waste collection", fa: "جمع‌آوری زباله" }, spanish: "Basura", when: { en: "Yearly", fa: "سالانه" }, what: { en: "Municipal or provincial waste fee.", fa: "عوارض زبالهٔ شهرداری یا استان." }, amount: { en: "Roughly €50 to €200 per year", fa: "حدود 50 تا 200 یورو در سال" }, status: "estimate", sources: [S.idealistaCosts] },
  { name: { en: "Municipal gain tax when you sell", fa: "مالیات شهرداری بر افزایش ارزش هنگام فروش" }, spanish: "Plusvalía municipal (IIVTNU)", when: { en: "When you sell, paid by the seller", fa: "هنگام فروش، پرداخت با فروشنده" }, what: { en: "Tax on the increase in urban land value. Rustic land is not subject to it.", fa: "مالیات بر افزایش ارزش زمین شهری. زمین روستایی مشمول آن نیست." }, amount: { en: "Depends on the town and years owned", fa: "بسته به شهر و سال‌های مالکیت" }, status: "checked", sources: [S.idealistaCosts] },
];

export interface Note {
  title: T;
  text: T;
  status: Status;
  sources: Source[];
}

/** Moving to Spain as an EU citizen. */
export const MOVING: Note[] = [
  { title: { en: "When you become a Spanish tax resident", fa: "چه زمانی مقیم مالیاتی اسپانیا می‌شوید" }, text: { en: "You are resident if you spend more than 183 days in Spain in a calendar year, or if your main economic interests or your spouse and minor children are in Spain. Days need not be consecutive.", fa: "اگر در یک سال تقویمی بیش از 183 روز در اسپانیا باشید، یا مرکز اصلی منافع اقتصادی‌تان یا همسر و فرزندان خردسالتان در اسپانیا باشند، مقیم به شمار می‌آیید. روزها لازم نیست پشت سر هم باشند." }, status: "checked", sources: [S.aeatResident] },
  { title: { en: "EU registration certificate", fa: "گواهی ثبت اتحادیهٔ اروپا" }, text: { en: "EU citizens staying more than three months register at the foreigners' office or police (Certificado de registro de ciudadano de la UE, the green certificate with your NIE). You show work, self-employment, or enough income plus health insurance.", fa: "شهروندان اتحادیهٔ اروپا که بیش از سه ماه می‌مانند، در ادارهٔ اتباع خارجی یا پلیس ثبت‌نام می‌کنند (Certificado de registro de ciudadano de la UE، گواهی سبز با شمارهٔ NIE). باید کار، کار آزاد یا درآمد کافی به‌علاوهٔ بیمهٔ درمانی نشان دهید." }, status: "confirm", sources: [S.aeatResident] },
  { title: { en: "Town hall registration (empadronamiento)", fa: "ثبت‌نام در شهرداری (empadronamiento)" }, text: { en: "Register at the town hall where you live. Needed for schools, healthcare and many local services, and it counts as evidence of residence.", fa: "در شهرداری محل زندگی‌تان ثبت‌نام کنید. برای مدرسه، درمان و بسیاری از خدمات محلی لازم است و مدرک اقامت به شمار می‌آید." }, status: "estimate", sources: [] },
  { title: { en: "Sweden and Spain tax treaty", fa: "پیمان مالیاتی سوئد و اسپانیا" }, text: { en: "The 1976 treaty between Sweden and Spain applies. Spain credits Spanish tax on some Swedish pensions under it. Sweden can also keep taxing some income after you move if you keep an essential connection to Sweden (väsentlig anknytning). Plan the move year with a tax adviser in both countries.", fa: "پیمان 1976 میان سوئد و اسپانیا اجرا می‌شود. اسپانیا بر اساس آن مالیات اسپانیایی برخی مستمری‌های سوئدی را اعتبار می‌دهد. سوئد هم ممکن است پس از مهاجرت، اگر پیوند اساسی با سوئد داشته باشید (väsentlig anknytning)، بر برخی درآمدها مالیات بگیرد. سال مهاجرت را با یک مشاور مالیاتی در هر دو کشور برنامه‌ریزی کنید." }, status: "confirm", sources: [S.skvTreaty, S.aeatSweden, S.skvPension] },
  { title: { en: "Beckham regime (impatriates)", fa: "رژیم بکهام (مهاجران کاری)" }, text: { en: "If you move to Spain to work (for example as an employee or for a Spanish company), you may opt to be taxed as a non-resident on Spanish income at a flat rate for six years. You must apply within six months of registering with Spanish social security.", fa: "اگر برای کار به اسپانیا می‌آیید (مثلاً به‌عنوان کارمند یا برای یک شرکت اسپانیایی)، می‌توانید شش سال با نرخ ثابت و مانند غیرمقیم فقط بر درآمد اسپانیایی مالیات بپردازید. باید ظرف شش ماه پس از ثبت‌نام در تأمین اجتماعی اسپانیا درخواست دهید." }, status: "confirm", sources: [S.beckham] },
  { title: { en: "Kindergarten 0–3 (escuela infantil)", fa: "مهدکودک 0 تا 3 سال (escuela infantil)" }, text: { en: "In Andalusia, places for children aged 1 and 2 are free in the 2026–27 school year. Free places for children under 1 are planned for 2027–28. Places in authorised centres are allocated through the Junta's application process each spring.", fa: "در اندلس، جای کودکان 1 و 2 ساله در سال تحصیلی 2026–27 رایگان است. رایگان شدن برای کودکان زیر 1 سال برای 2027–28 برنامه‌ریزی شده است. جای مراکز مجاز هر بهار از طریق ثبت‌نام Junta تخصیص داده می‌شود." }, status: "confirm", sources: [S.infantil, S.infantilBoja] },
  { title: { en: "School from 3", fa: "مدرسه از 3 سالگی" }, text: { en: "Second-cycle infant school (3 to 6) is free in public schools and school is compulsory from 6 to 16. Village schools are often small (CEIP). International schools are private and mostly on the coast near Málaga, Marbella, Sotogrande, Almuñécar and Granada city.", fa: "دورهٔ دوم پیش‌دبستانی (3 تا 6 سال) در مدرسه‌های دولتی رایگان است و تحصیل از 6 تا 16 سالگی اجباری است. مدرسه‌های روستا اغلب کوچک‌اند (CEIP). مدرسه‌های بین‌المللی خصوصی‌اند و بیشتر در ساحل، نزدیک مالاگا، ماربیا، سوتوگرانده، المونیکار و شهر گرانادا قرار دارند." }, status: "estimate", sources: [] },
];

/** Renting out the house as a tourist home. */
export const RENTING: Note[] = [
  { title: { en: "Tourist home registration", fa: "ثبت خانهٔ گردشگری" }, text: { en: "Short holiday lets must be registered in the Andalusian tourism register (Registro de Turismo de Andalucía) before advertising.", fa: "اجارهٔ کوتاه‌مدت تعطیلات باید پیش از آگهی در دفتر ثبت گردشگری اندلس (Registro de Turismo de Andalucía) ثبت شود." }, status: "checked", sources: [S.vutJunta] },
  { title: { en: "Town halls can limit tourist homes", fa: "شهرداری‌ها می‌توانند خانه‌های گردشگری را محدود کنند" }, text: { en: "Since Decreto 31/2024, town halls may cap the number of tourist homes by building, area or period through their planning rules. Málaga city has stopped new registrations in saturated areas, and the Junta cancelled thousands of registrations since 2024.", fa: "از زمان Decreto 31/2024، شهرداری‌ها می‌توانند با مقررات شهرسازی شمار خانه‌های گردشگری را در هر ساختمان، منطقه یا دوره محدود کنند. شهر مالاگا ثبت‌نام تازه را در مناطق اشباع‌شده متوقف کرده و Junta از 2024 هزاران ثبت را لغو کرده است." }, status: "checked", sources: [S.vutJunta, S.vutMalaga] },
  { title: { en: "Rural houses", fa: "خانه‌های روستایی" }, text: { en: "A house on rustic land must also be legal (licence or AFO) to be registered for tourism. Check the town's rules before you count on rental income.", fa: "خانه‌ای که روی زمین روستایی است، برای ثبت گردشگری هم باید قانونی باشد (پروانه یا AFO). پیش از حساب کردن روی درآمد اجاره، مقررات شهر را بررسی کنید." }, status: "estimate", sources: [S.lista] },
];
