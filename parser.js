// Turns one SNB AlAhli SMS into a transaction. Plain functions, shared by the page and the tests.
const CATS = [
  ['food', 'مطاعم وقهاوي'], ['grocery', 'بقالة وسوبرماركت'], ['fuel', 'بنزين'], ['car', 'سيارة'], ['ride', 'مشاوير وتوصيل'],
  ['shop', 'تسوق'], ['gift', 'ورد وهدايا'], ['loan', 'أقساط وتمويل'], ['bills', 'فواتير واتصالات'], ['subs', 'اشتراكات'], ['home', 'بيت وعمالة'], ['health', 'صحة وصيدلية'],
  ['study', 'دراسة وعمل'], ['fun', 'ترفيه ورياضة'], ['travel', 'سفر'], ['gov', 'رسوم حكومية'], ['cash', 'سحب كاش'],
  ['other', 'غير مصنّف'], ['family', 'أهل'], ['house', 'تحويل لحساب البيت'], ['card', 'سداد الفيزا'], ['move', 'تحويلات'], ['income', 'دخل']
];
// First match wins, so narrow names come before broad ones.
const GUESS = [
  // Topping up his own wallet or other bank is moving money; the spending shows on that card
  ['move', /stc ?(bank|pay)|urpay|mobily ?pay|barq|برق|tiqmo|alinma ?pay|d360|شحن محفظة/i],
  ['loan', /تمويل|قسط|tabby|تابي|tamara|تمارا/i],
  ['home', /smasco|سماسكو|musaned|مساند|maharah|مهارة|ikea|ايكيا|saco|ساكو|homecentre|home centre|الإيجار|ejar|إيجار/i],
  ['subs', /netflix|spotify|shahid|شاهد|youtube|apple[. ]?com|itunes|icloud|google ?(one|play|storage)|openai|chatgpt|anthropic|claude|osn|adobe|microsoft|notion|canva|disney/i],
  ['ride', /uber(?! ?eats)|careem|bolt|كريم|jeeny|جيني|kaiian|taxi|saptco|haramain|istanbulkart|metro istanbul|bitaksi/i],
  ['gift', /floward|فلاورد|flower|florist|bouquet|بوكيه|زهور|(?:^|\s)(?:ال)?ورو?د(?:\s|$)|gift|هدايا/i],
  ['food', /hungerstation|هنقرستيشن|jahez|جاهز|mrsool|مرسول|toyou|keeta|ninja food|the ?chefz|uber ?eats|albaik|al baik|البيك|mcdonald|kfc|burger|pizza|shawarma|restaurant|resturant|مطعم|مطاعم|cafe|café|coffee|قهوة|كافيه|starbucks|barns|بارنز|dunkin|tim hortons|half million|bakery|مخبز|kudu|herfy|هرفي|كودو|maestro|subway|donut/i],
  ['fuel', /aldrees|الدريس|(?:petromin|بترومين)(?! ?(?:express|اكسبرس|إكسبرس))|sasco|ساسكو|naft|نفط|petrol|fuel|gas station|gasoline|محطة|بنزين|وقود|aramco|adnoc|tas.?helat|تسهيلات|\bshell\b|total ?energies/i],
  ['grocery', /panda|بنده|بندة|othaim|عثيم|tamimi|تميمي|danube|الدانوب|carrefour|كارفور|lulu|farm superstores|bindawood|بن داود|manuel|nana|نعناع|ninja|نينجا|market|تموينات|بقالة|grocery|supermarket|hypermarket/i],
  ['car', /petromin|بترومين|tasheel|najm|parking|مواقف|car wash|غسيل سيار|tire|اطارات|إطارات/i],
  ['bills', /\bstc\b|mobily|موبايلي|zain|زين|salam|سلام موبايل|virgin|redbull mobile|electric|كهرباء|\bsec\b|water|المياه|sadad|سداد|internet service/i],
  ['health', /nahdi|النهدي|pharma|صيدلية|dawaa|الدواء|whites|hospital|مستشفى|clinic|عيادة|dental|lab\b|bupa|optic/i],
  ['travel', /saudia|السعودية للطيران|flynas|flyadeal|طيران|airline|booking|agoda|airbnb|hotel|فندق|almosafer|المسافر|rehlat|turkish air|pegasus|trip\.com/i],
  ['gov', /absher|ابشر|moi\b|muqeem|efaa|traffic|مخالف|najiz|zatca|balady|بلدي|جوازات/i],
  ['study', /emrap|em:rap|rosh|peer|scfhs|هيئة التخصصات|jarir|جرير|elsevier|coursera|udemy|book ?store|مكتبة|prometric/i],
  ['fun', /gym|fitness|جيم|نادي|vox|muvi|cinema|سينما|playstation|steam|xbox|nintendo|webook|jawwy|bowling|padel|بادل/i],
  ['shop', /amazon|امازون|noon|نون|shein|namshi|zara|h&m|jarir|extra|اكسترا|trendyol|aliexpress|temu|nike|adidas|sephora|centrepoint|mall/i]
];
const CUR = { 'sar': 'SAR', 'ريال': 'SAR', 'ر.س': 'SAR', 'usd': 'USD', 'دولار': 'USD', 'eur': 'EUR', 'يورو': 'EUR', 'try': 'TRY', 'tl': 'TRY', 'ليرة': 'TRY', 'gbp': 'GBP', 'aed': 'AED', 'درهم': 'AED', 'egp': 'EGP', 'kwd': 'KWD', 'bhd': 'BHD', 'qar': 'QAR' };
const CURRE = 'SAR|USD|EUR|TRY|TL|GBP|AED|EGP|KWD|BHD|QAR|ريال|ر\\.س|دولار|يورو|ليرة|درهم';

function clean(s) {
  return String(s || '')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\u0640]/g, '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',')
    .replace(/\u00a0/g, ' ').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean).join('\n');
}
// Same message, same id: a message that arrives twice, or is pasted as well, counts once.
const BAL = /رصيد|متبقي|متاح|balance|available/i;
const noBalance = text => clean(text).split('\n').filter(l => !BAL.test(l)).join('\n'); // what gets stored: never the balance
function idOf(text) {
  const s = noBalance(text).replace(/\s+/g, ' ');
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b + c, 2654435761) ^ (b >>> 13); }
  return 'm' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
function guess(name) { for (const [c, re] of GUESS) if (re.test(name || '')) return c; return 'other'; }
function keyOf(name) { return String(name || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60); }

function parseSMS(raw, received) {
  const t = clean(raw), id = idOf(raw);
  if (!t) return { id, skip: 'فاضية' };
  // For a move between his own accounts the bank may send only the activation code message: it names the amount, not the accounts
  const own = /^\s*(?:تحويل|حوالة) بين حساباتي\s*$/m.test(t);
  if (!own && /رمز|otp|كلمة (المرور|مرور|السر)|رقم سري|one.?time|verification|passcode|لا تشارك/i.test(t)) return { id, skip: 'رمز تحقق' };
  if (/مرفوض|رفض|لم تتم|لم يتم|غير كاف|declined|rejected|فشل/i.test(t)) return { id, skip: 'عملية مرفوضة' };
  const lines = t.split('\n'), head = lines[0];

  // Amounts: number then currency, or currency then number. Balances, limits and fees are not the amount.
  const found = [];
  for (const l of lines) {
    if (/رصيد|متبقي|الحد|متاح|balance|limit/i.test(l)) continue;
    const fee = /رسوم|fee/i.test(l) && !/^(رسوم|fee)/i.test(head);
    for (const m of l.matchAll(new RegExp('(\\d[\\d,]*(?:\\.\\d+)?)\\s*(' + CURRE + ')|(' + CURRE + ')\\s*(\\d[\\d,]*(?:\\.\\d+)?)', 'gi'))) {
      found.push({ n: +(m[1] || m[4]).replace(/,/g, ''), c: CUR[(m[2] || m[3]).toLowerCase()], fee });
    }
  }
  const main = found.filter(x => !x.fee), pick = main.find(x => x.c === 'SAR') || main[0];
  if (!pick) return { id, skip: 'ما فيها مبلغ' };
  const fees = found.filter(x => x.fee && x.c === 'SAR').reduce((s, x) => s + x.n, 0);
  const foreign = main.find(x => x.c !== 'SAR');

  let kind = 'buy';
  if (/(?:[اإ]عاد[ةه]|[اإ]رجاع) (?:ال)?مبلغ|استرداد|استرجاع|مسترد|عكس|refund|revers/i.test(t)) kind = 'refund';
  else if (own || /بين حساباتك/.test(t)) kind = 'move'; // one message names both ends
  else if (/راتب|ايداع|إيداع|واردة|وارد|salary|deposit|incoming/i.test(t)) kind = 'in';
  else if (/قسط|تمويل/i.test(head)) kind = 'loan';
  else if (/شراء|purchase|pos\b/i.test(head)) kind = 'buy';
  else if (/سحب|withdraw|atm/i.test(t)) kind = 'cash';
  else if (/سداد.*(بطاق|ائتمان)/i.test(t)) kind = 'cardpay';
  else if (/حوالة|تحويل|transfer/i.test(t)) kind = 'move';
  else if (/سداد|فاتورة|مدفوعات|bill/i.test(t)) kind = 'bill';
  else if (!/خصم|دفع|شراء|مشتريات|purchase|debit|paid/i.test(t)) return { id, skip: 'مو عملية معروفة' };

  // "من1234*" is his account, "منShop" is the shop: a value of digits, stars and x is never a name.
  const isAcct = v => /^[\d*x•\s.-]+$/i.test(v), names = [];
  let card = '', from = '', to = '';
  for (const l of lines.slice(1)) {
    let m = l.match(/^(?:لدى|عند|الى|إلى|ل(?=[\s:\d])|المستفيد|المفوتر|الجهة|اسم المستفيد|at|to|من|from)\s*:?\s*(.+)$/i);
    let ends = l.match(/(من|إلى|الى)\s+حساب\s*:?\s*([\d*x]*\d{3,}[\d*x]*)/i); if (ends) { if (ends[1] === 'من') from ||= ends[2]; else to ||= ends[2]; continue; }
    const acct = l.match(/^(?:حساب|الحساب|من حساب|account)\s*:?\s*([\d*x]+)$/i); if (acct) { from ||= acct[1]; continue; }
    const both = m && m[1].match(/^(\d{3,}\**|\*+\d{3,})\s+(\D.*)$/); // "ل1234* name": account and name together
    if (both) { if (/^(من|from)/i.test(l)) from ||= both[1]; else to ||= both[1]; m[1] = both[2]; }
    if (m && isAcct(m[1])) { if (/^(من|from)/i.test(l)) from ||= m[1]; else to ||= m[1]; } // which of his accounts
    if (m && !isAcct(m[1]) && !new RegExp('^\\d[\\d,.]*\\s*(' + CURRE + ')', 'i').test(m[1])) names.push([/^(من|from)/i.test(l) ? 1 : 0, m[1].trim()]);
    m = l.match(/(مدى|فيزا|visa|master|ماستر|ائتمان|بطاقة|card)[^*\d]*\**\s*(\d{4})\**/i);
    if (m) card = m[2];
  }
  names.sort((a, b) => a[0] - b[0]);
  let name = names.length ? names[0][1] : '';
  if ((kind === 'in' || kind === 'refund') && from && !to && /^حساب/m.test(t)) [from, to] = ['', from]; // "حساب1234*" is where the money landed
  if (kind === 'in' && !names.length && /راتب|رواتب|salary/i.test(t)) name = 'الراتب';
  if (kind === 'cardpay') name = 'سداد الفيزا' + (card ? ' *' + card : '');
  if (own) name = 'تحويل بين حساباتي';
  if (!name) name = kind === 'cash' ? 'صراف' : head.replace(/[:：].*/, '').slice(0, 40);

  // The bank writes day/month/year; a four-digit year first means year-month-day.
  let at = null, d = t.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\D{1,4}(\d{1,2}):(\d{2}))?/), y, mo, da;
  if (d) [y, mo, da] = [+d[1], +d[2], +d[3]];
  else if ((d = t.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4}|\d{2})(?!\d)(?:\D{1,4}(\d{1,2}):(\d{2}))?/))) [da, mo, y] = [+d[1], +d[2], +d[3] < 100 ? 2000 + +d[3] : +d[3]];
  if (d && mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
    const p = n => String(n).padStart(2, '0');
    at = `${y}-${p(mo)}-${p(da)}T${p(d[4] || 0)}:${d[5] || '00'}`;
  }
  let cat = kind === 'in' ? 'income' : kind === 'cash' ? 'cash' : kind === 'move' ? (guess(name) === 'move' ? 'move' : 'family') : kind === 'cardpay' ? 'card' : kind === 'loan' ? 'loan' : guess(name);
  if (kind === 'bill' && cat === 'other') cat = 'bills';
  return { id, own, kind, amount: pick.n, cur: pick.c, fees, foreign: foreign && foreign !== pick ? foreign.n + ' ' + foreign.c : '', name, card, from, to, credit: /ائتمان|credit/i.test(t) && (kind === 'buy' || kind === 'refund'), online: /انترنت|إنترنت|online|internet/i.test(head), at: at || received || null, cat };
}
// A pasted block can hold several messages: blank line, or a new line that opens like a bank message.
function splitSMS(text) {
  return String(text || '').replace(/\r/g, '').split(/\n\s*\n|\n(?=\s*(?:شراء|خصم|سحب|حوالة|إيداع|ايداع|سداد|استرداد|[اإ]عاد[ةه]|[اإ]رجاع|راتب|تحويل)[^\n]*\n)/).map(s => s.trim()).filter(Boolean)
    .reduce((a, s) => { const p = a[a.length - 1]; p && !p.includes('\n') && /رمز/.test(p) ? a[a.length - 1] = p + '\n' + s : a.push(s); return a; }, []); // a code line belongs to the message under it
}
if (typeof module !== 'undefined') module.exports = { noBalance, parseSMS, idOf, splitSMS, guess, keyOf, clean, CATS };
