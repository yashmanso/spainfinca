/**
 * The due-diligence checklist (decision D028). Built from the guide's Rural land flags and the buying-process steps,
 * plus "Living there" because you plan to move. A deal-breaker is a check whose problem should stop the purchase
 * until it is solved (the red flags in the guide).
 */
import type { CheckEntry, Listing } from "@/lib/types";

export type T = { en: string; fa: string };

export interface CheckItem {
  id: string;
  title: T;
  how: T;
  dealBreaker?: boolean;
  /** Tab of the Laws & taxes guide that explains it. */
  guideTab?: "process" | "rural" | "taxes" | "moving";
}

export interface CheckGroup {
  id: string;
  title: T;
  items: CheckItem[];
}

export const CHECKLIST: CheckGroup[] = [
  {
    id: "legal",
    title: { en: "Legal and planning", fa: "حقوقی و شهرسازی" },
    items: [
      { id: "nota-simple", title: { en: "Nota simple: owner, size, mortgages, embargoes", fa: "Nota simple: مالک، مساحت، وام‌ها، توقیف‌ها" }, how: { en: "Order it from the land registry (online, about €10). The seller must be the owner and there must be no charges you would inherit.", fa: "از ادارهٔ ثبت سفارش دهید (آنلاین، حدود 10 یورو). فروشنده باید مالک باشد و بدهی‌ای که به شما برسد نباشد." }, dealBreaker: true, guideTab: "process" },
      { id: "catastro", title: { en: "Cadastre matches the house and the land", fa: "کاداستر با خانه و زمین می‌خواند" }, how: { en: "Compare the cadastral record with the nota simple and what you see. Missing buildings or a different plot size need fixing before the deed.", fa: "پروندهٔ کاداستر را با Nota simple و آنچه می‌بینید مقایسه کنید. ساختمان ثبت‌نشده یا مساحت متفاوت باید پیش از سند اصلاح شود." }, guideTab: "rural" },
      { id: "urban-cert", title: { en: "Urban planning certificate: land class", fa: "گواهی شهرسازی: نوع زمین" }, how: { en: "Ask the town hall for the certificado urbanístico. It says whether the land is common rustic, protected or urban.", fa: "از شهرداری certificado urbanístico بخواهید. مشخص می‌کند زمین روستایی عادی، حفاظت‌شده یا شهری است." }, dealBreaker: true, guideTab: "rural" },
      { id: "licence-afo", title: { en: "Licence of first occupation or AFO declaration", fa: "پروانهٔ نخستین سکونت یا اعلامیهٔ AFO" }, how: { en: "Without one of these the house may not be connected to water, sewage or electricity, and no works are allowed.", fa: "بدون یکی از این‌ها خانه را نمی‌توان به آب، فاضلاب یا برق وصل کرد و هیچ کار ساختمانی مجاز نیست." }, dealBreaker: true, guideTab: "rural" },
      { id: "afo-registered", title: { en: "AFO or licence noted in the land registry", fa: "AFO یا پروانه در ادارهٔ ثبت درج شده" }, how: { en: "Check that the nota simple mentions it. An unregistered declaration is harder to rely on when you sell.", fa: "بررسی کنید که در Nota simple آمده باشد. اعلامیهٔ ثبت‌نشده هنگام فروش کمتر قابل اتکاست." }, guideTab: "rural" },
      { id: "protected", title: { en: "Not on specially protected land", fa: "روی زمین ویژه حفاظت‌شده نیست" }, how: { en: "Natura 2000, natural parks, flood zones and river margins. On protected land illegal works never become safe.", fa: "Natura 2000، پارک‌های طبیعی، مناطق سیل‌گیر و حاشیهٔ رودخانه. در زمین حفاظت‌شده ساخت غیرقانونی هرگز امن نمی‌شود." }, dealBreaker: true, guideTab: "rural" },
      { id: "no-open-files", title: { en: "No open planning or discipline files", fa: "پروندهٔ تخلف شهرسازی باز وجود ندارد" }, how: { en: "Ask the town hall in writing whether any file is open against the property.", fa: "کتباً از شهرداری بپرسید آیا پرونده‌ای علیه ملک باز است." }, dealBreaker: true, guideTab: "rural" },
    ],
  },
  {
    id: "building",
    title: { en: "Building and land", fa: "ساختمان و زمین" },
    items: [
      { id: "survey", title: { en: "Building survey: structure, roof, damp", fa: "بازرسی فنی: سازه، سقف، رطوبت" }, how: { en: "An independent surveyor or architect. Old cortijos often hide damp and roof problems.", fa: "یک کارشناس یا معمار مستقل. کورتیخوهای قدیمی اغلب مشکل رطوبت و سقف پنهان دارند." } },
      { id: "boundaries", title: { en: "Boundaries surveyed", fa: "مرزهای زمین نقشه‌برداری شده" }, how: { en: "A topographic survey shows whether the fenced land matches the registry and the cadastre.", fa: "نقشه‌برداری نشان می‌دهد زمین محصور با ثبت و کاداستر می‌خواند یا نه." }, guideTab: "rural" },
      { id: "energy", title: { en: "Energy certificate exists", fa: "گواهی انرژی موجود است" }, how: { en: "Required for a sale. A poor rating hints at heating costs.", fa: "برای فروش الزامی است. رتبهٔ ضعیف نشانهٔ هزینهٔ گرمایش بالاست." } },
    ],
  },
  {
    id: "utilities",
    title: { en: "Water, sewage and power", fa: "آب، فاضلاب و برق" },
    items: [
      { id: "water-rights", title: { en: "Water source and rights registered", fa: "منبع آب و حق آب ثبت شده" }, how: { en: "Well registered with the Confederación Hidrográfica, or irrigation community shares, or a municipal supply.", fa: "چاه ثبت‌شده نزد Confederación Hidrográfica، سهم تعاونی آبیاری، یا شبکهٔ شهری." }, dealBreaker: true, guideTab: "rural" },
      { id: "water-quality", title: { en: "Water quality and summer flow", fa: "کیفیت آب و میزان آن در تابستان" }, how: { en: "Test the water and ask how much there is in August.", fa: "آب را آزمایش کنید و بپرسید در اوت چقدر آب هست." } },
      { id: "septic", title: { en: "Septic tank compliant", fa: "سپتیک مطابق مقررات" }, how: { en: "Most fincas use a fosa séptica. Ask for its details and permit.", fa: "بیشتر فینکاها fosa séptica دارند. مشخصات و مجوز آن را بخواهید." } },
      { id: "electricity", title: { en: "Electricity: grid bulletin or solar system", fa: "برق: گواهی شبکه یا سیستم خورشیدی" }, how: { en: "Ask for the boletín eléctrico, or the size and age of the solar system and batteries.", fa: "boletín eléctrico یا اندازه و عمر سیستم خورشیدی و باتری‌ها را بخواهید." } },
    ],
  },
  {
    id: "access",
    title: { en: "Access and surroundings", fa: "دسترسی و اطراف" },
    items: [
      { id: "access-road", title: { en: "Access by public road or registered right of way", fa: "دسترسی از راه عمومی یا حق عبور ثبت‌شده" }, how: { en: "Check the nota simple. A track over a neighbour's land needs a registered servidumbre.", fa: "Nota simple را بررسی کنید. راهی از روی زمین همسایه به servidumbre ثبت‌شده نیاز دارد." }, dealBreaker: true, guideTab: "rural" },
      { id: "public-land", title: { en: "No livestock trail or river margin on the plot", fa: "راه دام یا حاشیهٔ رودخانه در زمین نیست" }, how: { en: "Vías pecuarias and river beds are public. You cannot build on or fence them.", fa: "Vías pecuarias و بستر رودخانه عمومی‌اند. نمی‌توان روی آن‌ها ساخت یا حصار کشید." }, guideTab: "rural" },
      { id: "fire", title: { en: "Fire rules and clearing obligations", fa: "مقررات آتش‌سوزی و پاک‌سازی" }, how: { en: "Near forest the surroundings must be kept clear, and a self-protection plan may be needed.", fa: "نزدیک جنگل اطراف باید پاک نگه داشته شود و ممکن است طرح خودحفاظتی لازم باشد." }, guideTab: "rural" },
    ],
  },
  {
    id: "money",
    title: { en: "Money", fa: "پول" },
    items: [
      { id: "ibi-paid", title: { en: "IBI and basura paid, last receipts seen", fa: "IBI و basura پرداخت شده، آخرین رسیدها دیده شده" }, how: { en: "Unpaid property tax stays with the property. Ask for the last receipts.", fa: "مالیات پرداخت‌نشده با ملک می‌ماند. آخرین رسیدها را بخواهید." }, guideTab: "taxes" },
      { id: "no-debts", title: { en: "No debts on utilities or community", fa: "بدهی آب و برق یا هزینهٔ مشترک وجود ندارد" }, how: { en: "Ask for certificates of no debt.", fa: "گواهی عدم بدهی بخواهید." } },
      { id: "reservation", title: { en: "Reservation refundable in writing", fa: "رزرو کتباً قابل بازگشت" }, how: { en: "If due diligence fails, the deposit must come back. Put it in the reservation contract.", fa: "اگر بررسی‌ها مشکل نشان دهد، بیعانه باید برگردد. این را در قرارداد رزرو بنویسید." }, guideTab: "process" },
    ],
  },
  {
    id: "living",
    title: { en: "Living there", fa: "زندگی در آنجا" },
    items: [
      { id: "internet", title: { en: "Internet: fibre, 4G/5G or satellite tested", fa: "اینترنت: فیبر، 4G/5G یا ماهواره آزمایش شده" }, how: { en: "Test the mobile signal at the house and ask the neighbours which internet they use.", fa: "سیگنال موبایل را در خانه آزمایش کنید و از همسایه‌ها بپرسید از چه اینترنتی استفاده می‌کنند." } },
      { id: "heating", title: { en: "Heating and cooling", fa: "گرمایش و سرمایش" }, how: { en: "Mountain winters are cold. Check the heating, fuel costs and insulation.", fa: "زمستان کوهستان سرد است. گرمایش، هزینهٔ سوخت و عایق را بررسی کنید." } },
      { id: "doctor-school", title: { en: "Health centre and school visited", fa: "مرکز درمانی و مدرسه بازدید شده" }, how: { en: "Visit the nearest health centre and school, and ask about places for your children.", fa: "نزدیک‌ترین مرکز درمانی و مدرسه را ببینید و دربارهٔ جا برای فرزندانتان بپرسید." }, guideTab: "moving" },
      { id: "neighbours", title: { en: "Neighbours and noise at different times", fa: "همسایه‌ها و سروصدا در زمان‌های مختلف" }, how: { en: "Visit on a weekday and a weekend, in the evening too. Dogs, farms and roads carry far in the countryside.", fa: "یک روز کاری و یک آخر هفته، عصر هم، سر بزنید. صدای سگ، مزرعه و جاده در روستا دور می‌رود." } },
    ],
  },
];

export const ALL_CHECKS = CHECKLIST.flatMap((g) => g.items);

export interface ChecklistSummary {
  total: number;
  done: number;
  ok: number;
  problems: number;
  dealBreakers: number;
}

/** Counts for a house. "Not relevant" items count as done, so the total stays honest. */
export function summarise(l: Pick<Listing, "checklist">): ChecklistSummary {
  const c = l.checklist ?? {};
  const entry = (id: string): CheckEntry | undefined => c[id];
  let done = 0, ok = 0, problems = 0, dealBreakers = 0;
  for (const item of ALL_CHECKS) {
    const s = entry(item.id)?.status ?? "todo";
    if (s !== "todo") done++;
    if (s === "ok") ok++;
    if (s === "problem") {
      problems++;
      if (item.dealBreaker) dealBreakers++;
    }
  }
  return { total: ALL_CHECKS.length, done, ok, problems, dealBreakers };
}
