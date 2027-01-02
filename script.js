// ================================================================
// script.js — সততা প্রি-ক্যাডেট স্কুল ফলাফল পোর্টাল (নতুন মার্কশিট ডিজাইন)
// সব তথ্য Google Sheet + config.js থেকে আসে
// ================================================================

let allRows = [];
let currentRow = null;
let studentMeritData = {}; // "class" -> { roll: { rank, avgGPA, merit } }

const $ = id => document.getElementById(id);
const classSelect = $("classSelect"), rollInput = $("rollInput"), searchBtn = $("searchBtn"),
      statusMsg = $("statusMsg"), printBtn = $("printBtn"), downloadBtn = $("downloadBtn"),
      downloadStatus = $("downloadStatus"), reportContainer = $("reportContainer"),
      viewRoutineBtn = $("viewRoutineBtn"), routineBackBtn = $("routineBackBtn"),
      routinePrintBtn = $("routinePrintBtn"), routineContainer = $("routineContainer"),
      adminBackBtn = $("adminBackBtn"), adminLogin = $("adminLogin"), adminControls = $("adminControls"),
      adminPassword = $("adminPassword"), adminLoginBtn = $("adminLoginBtn"), adminLoginMsg = $("adminLoginMsg"),
      adminClassSelect = $("adminClassSelect"), adminPrintBtn = $("adminPrintBtn"),
      adminStatusMsg = $("adminStatusMsg"), adminPrintArea = $("adminPrintArea");

const BN_DIGITS = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
const BN_MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const FONT_CLASS_MAP = { "tiro-bangla":"tiro-bangla-font", "hind-siliguri":"hind-siliguri-font", "baloo-da-2":"baloo-da-2-font" };

// ============ ভাষা (বাংলা / English) ============
// ডিফল্ট বাংলা; উপরের বোতামে যেকোনো সময় বদলানো যায়, পছন্দ localStorage-এ থাকে
let LANG = "bn";
try{ if(localStorage.getItem("sotota_lang") === "en") LANG = "en"; }catch(e){}
function isBn(){ return LANG !== "en"; }
const EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const BN_DAYS_EN = {"রবিবার":"Sunday","সোমবার":"Monday","মঙ্গলবার":"Tuesday","বুধবার":"Wednesday","বৃহস্পতিবার":"Thursday","শুক্রবার":"Friday","শনিবার":"Saturday"};

// সংখ্যা: বাংলা মোডে বাংলা সংখ্যা, English মোডে ইংরেজি সংখ্যা
function digits(str){
  const s = String(str);
  return isBn() ? s.replace(/[0-9]/g, d => BN_DIGITS[d])
                : s.replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)));
}

const SUBJECT_LABELS_EN = {
  "bangla":"Bangla","bangla 1st":"Bangla 1st Paper","bangla 2nd":"Bangla 2nd Paper",
  "english":"English","english 1st":"English 1st Paper","english 2nd":"English 2nd Paper",
  "math":"Math","বা.বি.প(bgs)":"BGS","science":"Science","islamiat":"Religion",
  "hindu dharma 1":"Hindu Religion","gk":"General Knowledge","word book":"Word Book",
  "arabic":"Arabic","quran":"Quran","hindu dharma 2":"Hindu Religion-2",
  "hater lekha":"Handwriting","chitro":"Drawing","__attendance":"Teacher's Number"
};
function subjectLabel(key){
  if(!isBn()) return SUBJECT_LABELS_EN[key] || SUBJECT_LABELS[key] || key;
  if(key === "__attendance") return (typeof ATTENDANCE_LABEL !== "undefined" && ATTENDANCE_LABEL) ? ATTENDANCE_LABEL : "উপস্থিতি";
  return SUBJECT_LABELS[key] || key;
}

// ক্লাসের নাম দেখানো (ড্রপডাউনের value আগের মতোই শীটের মান থাকে)
const CLASS_DISPLAY = {
  "play":["প্লে","PLAY"],"nursery":["নার্সারী","NURSERY"],
  "cadet-1":["ক্যাডেট ওয়ান","CADET-1"],"cadet-2":["ক্যাডেট টু","CADET-2"],
  "cadet-3":["ক্যাডেট থ্রি","CADET-3"],"cadet-4":["ক্যাডেট ফোর","CADET-4"],
  "cadet-5":["ক্যাডেট ফাইভ","CADET-5"],"ক্যাডেট ফাইভ":["ক্যাডেট ফাইভ","CADET-5"]
};
function classDisplay(cls){
  const hit = CLASS_DISPLAY[norm(cls)];
  return hit ? hit[isBn() ? 0 : 1] : cls;
}

function schoolName(){ return isBn() ? SCHOOL_INFO.name : "Sotota Pre-Cadet School"; }
function schoolAddress(){ return isBn() ? SCHOOL_INFO.address : "Nolin Bazar, Gopalpur, Tangail"; }
function examLabel(){
  if(isBn()) return digits(SCHOOL_INFO.examLabel);
  return "3rd Semester Exam Result-2026";
}
function contactLine(){
  const raw = String(SCHOOL_INFO.email || "").trim();
  const phone = (raw.match(/\d{5}-\d{6}/) || [""])[0];
  const phoneHtml = phone ? `<span style="color:#d0283d;font-weight:700">${digits(phone)}</span>` : "";
  const label = isBn() ? "যোগাযোগঃ" : "Contact:";
  const est = isBn() ? `স্থাপিতঃ ${digits(SCHOOL_INFO.established)}ইং` : `Established: ${digits(SCHOOL_INFO.established)}`;
  return `${label} ${phoneHtml} &nbsp;|&nbsp; ${est}`;
}

const REMARKS_EN = {
  "1":"Outstanding result! Keep up the effort. Move ahead towards excellence.",
  "2":"Commendable result! Keep trying for even better.",
  "3":"Commendable result! Keep trying for even better.",
  "4":"Excellent effort! Attend class regularly and keep up the effort.",
  "5":"Excellent effort! Attend class regularly and keep up the effort.",
  "6":"Excellent effort! Attend class regularly and keep up the effort.",
  "7":"Excellent effort! Attend class regularly and keep up the effort.",
  "8":"Excellent effort! Attend class regularly and keep up the effort.",
  "9":"Excellent effort! Attend class regularly and keep up the effort.",
  "10":"Excellent effort! Attend class regularly and keep up the effort.",
  "pass":"Attend class regularly. Try to do even better.",
  "fail":"Work harder to get a better result in the next exam.",
  "improved":"Congratulations! Your result has improved. Keep up this progress.",
  "dropped":"Your result has declined a little this time. Try with more attention.",
  "same":"You have held your previous position. Try to do even better."
};


function getCfg(){
  return {
    useBn:   typeof USE_BENGALI_NUMBERS !== "undefined" ? USE_BENGALI_NUMBERS : true,
    numFont: typeof BENGALI_NUMBER_FONT !== "undefined" ? BENGALI_NUMBER_FONT : "tiro-bangla",
    scale:   typeof GRADE_SCALE !== "undefined" ? GRADE_SCALE : [
      { grade:"A+", min:80, max:100, point:5.00 },
      { grade:"A",  min:60, max:79,  point:4.00 },
      { grade:"B",  min:40, max:59,  point:3.00 },
      { grade:"C",  min:33, max:39,  point:2.00 },
      { grade:"F",  min:0,  max:32,  point:0.00 }
    ],
    pubDate: typeof RESULT_PUBLISH_DATE !== "undefined" ? RESULT_PUBLISH_DATE : ""
  };
}

function toBnDigits(str){
  const c = getCfg();
  const fontClass = FONT_CLASS_MAP[c.numFont] || "tiro-bangla-font";
  return `<span class="bn-number ${fontClass}">${digits(str)}</span>`;
}

// NFC: বাংলা "য়" দুইভাবে টাইপ হতে পারে — দুটোকেই এক করে মেলানোর জন্য
function norm(key){ return String(key || "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase(); }

function isNoGradeClass(cls){
  const list = typeof NO_GRADE_CLASSES !== "undefined" ? NO_GRADE_CLASSES : [];
  return list.some(c => norm(c) === norm(cls));
}

function generateMeritLabel(rank){
  if(!rank) return null;
  if(isBn()){
    const suf = {1:"ম",2:"য়",3:"য়",4:"র্থ",5:"ম",6:"ষ্ঠ",7:"ম",8:"ম",9:"ম",10:"ম"}[rank] || "তম";
    return digits(rank) + suf;
  }
  const l = rank % 10, l2 = rank % 100;
  if(l2 >= 11 && l2 <= 13) return rank + "th Merit";
  return rank + (l === 1 ? "st" : l === 2 ? "nd" : l === 3 ? "rd" : "th") + " Merit";
}

// গ্রেড হিসাব — GRADE_SCALE অনুযায়ী (মার্কশিটের গ্রেড টেবিলও একই স্কেল থেকে তৈরি হয়)
function gradeFromPercent(pct){
  for(const s of getCfg().scale){
    if(pct >= s.min) return { grade: s.grade, point: s.point };
  }
  return { grade: "F", point: 0 };
}
function gradeFromGPA(gpa){
  for(const s of getCfg().scale){
    if(gpa >= s.point) return s.grade;
  }
  return "F";
}

function issueTimestamp(){
  const n = new Date();
  const d = `${toBnDigits(n.getDate())}-${toBnDigits(String(n.getMonth()+1).padStart(2,"0"))}-${toBnDigits(n.getFullYear())}`;
  const h = n.getHours() % 12 || 12;
  const t = `${toBnDigits(String(h).padStart(2,"0"))}:${toBnDigits(String(n.getMinutes()).padStart(2,"0"))}`;
  return isBn() ? `ইস্যুর তারিখ: ${d} সময়: ${t}` : `Issue date: ${d} Time: ${t}`;
}

function publishDate(){
  const p = getCfg().pubDate;
  if(p){
    if(isBn()) return digits(p);
    let out = digits(p);
    BN_MONTHS.forEach((m, i) => { out = out.replace(m, EN_MONTHS[i]); });
    return out;
  }
  const n = new Date();
  return `${toBnDigits(n.getDate())} ${isBn() ? BN_MONTHS[n.getMonth()] : EN_MONTHS[n.getMonth()]} ${toBnDigits(n.getFullYear())}`;
}

// মার্কশিট সিরিয়াল: ক্লাসের কোড + রোল (যেমন C52026120 + 11 = C5202612011)
// ক্লাসের নাম থেকে কোড: "ফাইভ"/"Five"/"Class 5"/"৫ম" → 5, "Cadet Two" → 2, "প্লে" → P, "নার্সারী" → N
const CLASS_WORD_CODES = [
  ["nursery","N"],["নার্সারী","N"],["নার্সারি","N"],["play","P"],["প্লে","P"],["kg","K"],["কেজি","K"],
  ["seven","7"],["সেভেন","7"],["সপ্তম","7"],["eight","8"],["এইট","8"],["অষ্টম","8"],
  ["one","1"],["ওয়ান","1"],["প্রথম","1"],["two","2"],["টু","2"],["দ্বিতীয়","2"],
  ["three","3"],["থ্রি","3"],["তৃতীয়","3"],["four","4"],["ফোর","4"],["চতুর্থ","4"],
  ["five","5"],["ফাইভ","5"],["পঞ্চম","5"],["six","6"],["সিক্স","6"],["ষষ্ঠ","6"]
];
function classCode(cls){
  const n = norm(cls).replace(/[০-৯]/g, c => BN_DIGITS.indexOf(c));
  const d = n.match(/\d+/);
  if(d) return String(parseInt(d[0], 10));
  const hit = CLASS_WORD_CODES.find(([w]) => n.includes(norm(w)));
  return hit ? hit[1] : n.replace(/[^a-z\u0980-\u09ff]/g, "").slice(0, 2).toUpperCase();
}

// মার্কশিট সিরিয়াল = C + ক্লাস কোড + সাল + পরীক্ষার কোড + রোল (যেমন C5 2026 120 11 → C5202612011)
// config.js-এর SERIAL_CODES-এ কোনো ক্লাসের কোড নিজে দিলে সেটাই ব্যবহার হবে
function getSerialNo(row){
  if(!row["class"] || !row["roll"]) return "";
  const pad = typeof SERIAL_ROLL_DIGITS !== "undefined" ? SERIAL_ROLL_DIGITS : 0;
  const roll = String(row["roll"]).trim().padStart(pad, "0");
  const custom = typeof SERIAL_CODES !== "undefined" ? SERIAL_CODES : {};
  const key = Object.keys(custom).find(k => norm(k) === norm(row["class"]));
  if(key) return custom[key] + roll;
  const year = typeof SERIAL_YEAR !== "undefined" ? SERIAL_YEAR : new Date().getFullYear();
  const exam = typeof SERIAL_EXAM_CODE !== "undefined" ? SERIAL_EXAM_CODE : "";
  return "C" + classCode(row["class"]) + year + exam + roll;
}

// স্বাক্ষর: শ্রেণি শিক্ষকের স্বাক্ষর ক্লাস অনুযায়ী (নাম বা ক্লাস কোড মিললেই হবে, যেমন "ফোর" = "Four" = "Class 4")
function getTeacherSign(row){
  if(typeof TEACHER_SIGNS === "undefined") return "";
  const key = Object.keys(TEACHER_SIGNS).find(k =>
    norm(k) === norm(row["class"]) || classCode(k) === classCode(row["class"]));
  return key ? TEACHER_SIGNS[key] : "";
}
function signImg(src, extraClass){
  return src ? `<img class="ms-sign-img ${extraClass || ""}" src="${src}" alt="" onerror="this.style.display='none'">` : "";
}
// config.js থেকে স্বাক্ষর ও QR-এর সাইজ (না থাকলে ডিফল্ট)
function sizeCfg(){
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) || n <= 0 ? d : n; };
  return {
    teacher:   num(typeof TEACHER_SIGN_HEIGHT   !== "undefined" ? TEACHER_SIGN_HEIGHT   : null, 34),
    principal: num(typeof PRINCIPAL_SIGN_HEIGHT !== "undefined" ? PRINCIPAL_SIGN_HEIGHT : null, 34),
    qr:        num(typeof QR_CODE_SIZE          !== "undefined" ? QR_CODE_SIZE          : null, 58)
  };
}

// QR-এর লিংক: সিরিয়াল থাকলে ?verify=সিরিয়াল, না থাকলে ?class=..&roll=..
function getVerifyUrl(row){
  const base = (typeof SITE_URL !== "undefined" && SITE_URL) ? SITE_URL.replace(/\/+$/, "") : location.origin;
  const serial = getSerialNo(row);
  return serial
    ? `${base}/?verify=${encodeURIComponent(serial)}`
    : `${base}/?class=${encodeURIComponent(row["class"] || "")}&roll=${encodeURIComponent(row["roll"] || "")}`;
}

function getSubjectKeys(){ return Object.keys(SUBJECT_LABELS); }

// একটি বিষয়ের সব তথ্য — Sheet-এ total/%/grade/gpa/result থাকলে সেটাই, না থাকলে নিজে হিসাব
function getSubjectMarks(row, key){
  const S = {
    mt2:    typeof MT2_COLUMN_SUFFIX     !== "undefined" ? MT2_COLUMN_SUFFIX     : " mt2",
    max:    typeof MAX_COLUMN_SUFFIX     !== "undefined" ? MAX_COLUMN_SUFFIX     : " max",
    total:  typeof TOTAL_COLUMN_SUFFIX   !== "undefined" ? TOTAL_COLUMN_SUFFIX   : " total",
    pct:    typeof PERCENT_COLUMN_SUFFIX !== "undefined" ? PERCENT_COLUMN_SUFFIX : " %",
    grade:  typeof GRADE_COLUMN_SUFFIX   !== "undefined" ? GRADE_COLUMN_SUFFIX   : " grade",
    result: typeof RESULT_COLUMN_SUFFIX  !== "undefined" ? RESULT_COLUMN_SUFFIX  : " result",
    point:  typeof POINT_COLUMN_SUFFIX   !== "undefined" ? POINT_COLUMN_SUFFIX   : " gpa"
  };
  const defMax = typeof DEFAULT_MAX_MARKS !== "undefined" ? DEFAULT_MAX_MARKS : 100;

  const obtained = parseFloat(row[key]);
  const mt2 = parseFloat(row[key + S.mt2]);
  const maxS = parseFloat(row[key + S.max]);
  const hasAny = !isNaN(obtained) || !isNaN(mt2);
  const max = isNaN(maxS) ? defMax : maxS;
  const ob = isNaN(obtained) ? 0 : obtained;
  const m2 = isNaN(mt2) ? 0 : mt2;

  const totS = parseFloat(row[key + S.total]);
  const total = isNaN(totS) ? ob + m2 : totS;
  const pctS = parseFloat(row[key + S.pct]);
  const pct = isNaN(pctS) ? (max ? total / max * 100 : 0) : pctS;
  const gS = (row[key + S.grade] || "").trim();
  const grade = gS || gradeFromPercent(pct).grade;
  const pS = parseFloat(row[key + S.point]);
  const point = isNaN(pS) ? gradeFromPercent(pct).point : pS;
  const rS = (row[key + S.result] || "").trim().toLowerCase();
  const result = rS ? ((rS === "fail" || rS === "ফেল") ? "FAIL" : "PASS") : (pct >= 33 ? "PASS" : "FAIL");

  return { obtained: ob, mt2: m2, hasMt2: !isNaN(mt2), max, total, pct, grade, point, result, hasAny };
}

function getCombinedAttendance(row){
  if(typeof ATTENDANCE_ADD_TO_TOTAL === "undefined" || !ATTENDANCE_ADD_TO_TOTAL) return null;
  const v = parseFloat(row["attendance"]);
  if(isNaN(v)) return null;
  return { obtained: v, max: typeof ATTENDANCE_MAX_MARKS !== "undefined" ? ATTENDANCE_MAX_MARKS : 10 };
}

// একজন শিক্ষার্থীর সব লাইন (বিষয় + উপস্থিতি) এবং মোট হিসাব — মার্কশিট ও মেরিট দুটোতেই একই হিসাব
function computeStudent(row){
  const items = [];
  let totalObtained = 0, totalMax = 0, totalPoints = 0, count = 0, failCount = 0;

  getSubjectKeys().forEach(key => {
    const m = getSubjectMarks(row, key);
    if(!m.hasAny) return;
    // Hindu student der Arabic/Quran marksheet e dekhabe na (number 0/faka thakle bad)
    if((key === "arabic" || key === "quran") && m.obtained === 0 && m.mt2 === 0 && m.total === 0) return;
    if(m.result === "FAIL") failCount++;
    totalObtained += m.total; totalMax += m.max; totalPoints += m.point; count++;
    items.push({ key, label: SUBJECT_LABELS[key] || key, mt2: m.hasMt2 ? m.mt2 : null, sem: m.obtained,
                 total: m.total, max: m.max, pct: m.pct, point: m.point, grade: m.grade, result: m.result });
  });

  const noMarks = items.length === 0;
  // উপস্থিতি: নম্বর টোটালে ও পয়েন্ট GPA-তে যোগ হবে, কিন্তু ফেল করলেও পুরো রেজাল্ট FAILED হবে না
  const att = getCombinedAttendance(row);
  if(att){
    const pct = att.obtained / att.max * 100;
    const g = gradeFromPercent(pct);
    totalObtained += att.obtained; totalMax += att.max; totalPoints += g.point; count++;
    items.push({ key: "__attendance", label: typeof ATTENDANCE_LABEL !== "undefined" ? ATTENDANCE_LABEL : "উপস্থিতি",
                 mt2: null, sem: att.obtained, total: att.obtained, max: att.max, pct, point: g.point, grade: g.grade,
                 result: pct >= 33 ? "PASS" : "FAIL" });
  }

  return { items, totalObtained, totalMax, failCount, noMarks, avgGPA: count ? totalPoints / count : 0 };
}

// ============ মেরিট ============
// নিয়ম: পাস করা আগে > Total বেশি > GPA বেশি > সব সমান হলে একই Rank
function calculateMeritForAllClasses(){
  studentMeritData = {};
  if(typeof ENABLE_MERIT_SYSTEM === "undefined" || !ENABLE_MERIT_SYSTEM) return;
  const limit = typeof MERIT_POSITION_LIMIT !== "undefined" ? MERIT_POSITION_LIMIT : 99999;
  const classes = [...new Set(allRows.map(r => r["class"]).filter(Boolean))];

  classes.forEach(cls => {
    const list = allRows.filter(r => norm(r["class"]) === norm(cls))
      .map(row => ({ row, ...computeStudent(row) }));

    list.sort((a, b) => {
      if((a.failCount > 0) !== (b.failCount > 0)) return a.failCount > 0 ? 1 : -1;
      if(b.avgGPA !== a.avgGPA) return b.avgGPA - a.avgGPA;
      if(b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
      const hw=x=>(x.items.find(i=>i.key==="hater lekha")||{}).total||0;
      return hw(b)-hw(a);
    });

    const map = studentMeritData[norm(cls)] = {};
    list.forEach(it => { if(it.noMarks) map[it.row["roll"]] = { rank: null, avgGPA: it.avgGPA, merit: null }; });
    const ranked = list.filter(it => !it.noMarks);
    let lastRank = 0;
    ranked.forEach((it, i) => {
      const p = ranked[i - 1];
      const same = p && (p.failCount > 0) === (it.failCount > 0) &&
                   p.totalObtained === it.totalObtained && p.avgGPA === it.avgGPA &&
                   ((p.items.find(i=>i.key==="hater lekha")||{}).total||0)===((it.items.find(i=>i.key==="hater lekha")||{}).total||0);
      const rank = same ? lastRank : lastRank + 1;
      lastRank = rank;
      map[it.row["roll"]] = { rank, avgGPA: it.avgGPA, merit: rank <= limit ? generateMeritLabel(rank) : null };
    });
  });
}

// অগ্রাধিকার: ফেল > আগের পরীক্ষার তুলনায় র‍্যাঙ্ক পরিবর্তন > REMARKS_BY_RANK
function getRemarksForStudent(rank, anyFail, prevRank){
  if(!isBn()){
    if(anyFail) return REMARKS_EN["fail"];
    if(rank && prevRank) return REMARKS_EN[rank < prevRank ? "improved" : rank > prevRank ? "dropped" : "same"];
    if(rank && REMARKS_EN[String(rank)]) return REMARKS_EN[String(rank)];
    return REMARKS_EN["pass"];
  }
  if(anyFail) return REMARKS_BY_RANK["fail"] || "আরও পরিশ্রম করে পরবর্তী পরীক্ষায় ভালো ফলাফল করতে হবে।";
  if(rank && prevRank && typeof REMARKS_BY_CHANGE !== "undefined"){
    if(rank < prevRank) return REMARKS_BY_CHANGE.improved;
    if(rank > prevRank) return REMARKS_BY_CHANGE.dropped;
    return REMARKS_BY_CHANGE.same;
  }
  if(rank && REMARKS_BY_RANK[String(rank)]) return REMARKS_BY_RANK[String(rank)];
  return REMARKS_BY_RANK["pass"] || "নিয়মিত ক্লাসে উপস্থিত থাকবে। আরও ভালো করার চেষ্টা করবে।";
}

// ============ মার্কশিট (নমুনা প্রগতিপত্রের মতো ডিজাইন) ============
// একই ক্লাসের সবার মধ্যে প্রতি বিষয়ে সর্বোচ্চ মোট নম্বর
function highestInClass(row){
  const map = {};
  allRows.filter(r => norm(r["class"]) === norm(row["class"])).forEach(r => {
    computeStudent(r).items.forEach(it => {
      if(map[it.key] === undefined || it.total > map[it.key]) map[it.key] = it.total;
    });
  });
  return map;
}

function buildReportCardHTML(row){
  const bn = isBn();
  const noGrade = isNoGradeClass(row["class"]);
  const s = computeStudent(row);
  const passed = s.failCount === 0;

  const meritInfo = studentMeritData[norm(row["class"])] ? studentMeritData[norm(row["class"])][row["roll"]] : null;
  const rank = meritInfo ? meritInfo.rank : null;
  const meritText = rank ? generateMeritLabel(rank).replace(/\s*Merit$/i, "") : "-";
  const showExcellent = typeof EXCELLENT_BADGE_CLASSES !== "undefined" &&
    EXCELLENT_BADGE_CLASSES.some(c => norm(c) === norm(row["class"])) &&
    rank && rank <= (typeof EXCELLENT_BADGE_LIMIT !== "undefined" ? EXCELLENT_BADGE_LIMIT : 3);

  let remarks = row["remarks"];
  if(!remarks){
    const p = parseInt(row["previous rank"], 10);
    remarks = getRemarksForStudent(rank, !passed, isNaN(p) ? null : p);
  }
  const serial = getSerialNo(row);
  const father = row["father's name"] || row["fathers name"] || row["father name"] || row["father"] || "";
  const mother = row["mother's name"] || row["mothers name"] || row["mother name"] || row["mother"] || "";
  const section = row["section"] || row["শাখা"] || "";
  const session = row["session"] || "2026";
  const studentId = row["id"] || row["student id"] || "";
  const passFail = passed ? (bn ? "উত্তীর্ণ" : "Passed") : (bn ? "অনুত্তীর্ণ" : "Failed");

  const enLabel = k => (typeof SUBJECT_LABELS_EN !== "undefined" && SUBJECT_LABELS_EN[k]) || k;
  const subjectRows = s.items.map(it => `
    <tr>
      <td class="nt-sub">${it.key === "__attendance" ? "Teacher's Number" : enLabel(it.key)}</td>
      <td>${it.max}</td>
      <td>${it.mt2 === null ? "–" : it.mt2}</td>
      <td>${it.sem}</td>
      <td>${it.total}</td>
      <td>${Math.round(it.pct)}%</td>
      <td class="${it.result === "FAIL" ? "ms-fail" : ""}">${it.grade}</td>
      <td>${it.point.toFixed(1)}</td>
    </tr>`).join("");
  const gradeRows = getCfg().scale.map(g =>
    `<tr><td>${g.min}-${g.max}</td><td>${g.grade}</td><td>${Number(g.point).toFixed(1)}</td></tr>`).join("");
  const attItem = s.items.find(it => it.key === "__attendance");
  const present = attItem ? attItem.sem : "-";
  const absent = attItem ? (100 - attItem.sem) : "-";
  const classEn = (row["class"] || "").replace("ক্যাডেট ফাইভ", "Cadet-5").replace("CADET-", "Cadet-");
  const nameEn = (row["name"] || "-").split("(")[0].trim();
  const qrText = ["Sotota Pre Cadet School","Name: " + nameEn,"Class: " + classEn + " Roll: " + (row["roll"]||"-"),"Total: " + s.totalObtained + "/" + s.totalMax,"GPA: " + s.avgGPA.toFixed(2),"Merit: " + (rank || "-")].join("\n");

  return `
  <div class="report-outer nt-outer">
    <div class="report-inner nt-inner">
      <div class="nt-head">
        <img class="nt-profile" src="logo.png" alt="">
        <div class="nt-title">
          <h2>Sotota Pre Cadet School</h2>
          <p>Nolin Bazar, Gopalpur, Tangail</p><p>Mobile: 01718-813251</p>
          <p class="nt-exam">3<sup>rd</sup> Semester Exam Result 2026</p>
        </div>
        <table class="nt-grade"><tr><th>Range</th><th>Grade</th><th>GPA</th></tr>${gradeRows}</table>
      </div>
      <div class="nt-academic"><span>ACADEMIC RESULT</span></div>
      <div class="nt-info">
        <table>
          ${serial ? `<tr><td colspan="3" class="nt-sl">SL No: ${serial}</td></tr>` : ""}
          <tr><td>Student Name</td><td>:</td><td><b>${nameEn}</b></td></tr>
          ${father ? `<tr><td>Father's Name</td><td>:</td><td><b>${father}</b></td></tr>` : ""}
          ${mother ? `<tr><td>Mother's Name</td><td>:</td><td><b>${mother}</b></td></tr>` : ""}
          <tr><td>Student Roll</td><td>:</td><td><b>${String(row["roll"] || "-").padStart(2, "0")}</b></td></tr>
          <tr><td>Class</td><td>:</td><td><b>${classEn}</b></td></tr>
        </table>
        <table>
          <tr><td>Exam</td><td>:</td><td><b>Third Semester</b></td></tr>
          <tr><td>Year Session</td><td>:</td><td><b>${session}</b></td></tr>
          <tr><td>Merit Position</td><td>:</td><td><b class="merit-oval">${rank ? rank + (rank===1?"st":rank===2?"nd":rank===3?"rd":"th") : "-"}</b></td></tr>
        </table>
      </div>
      <table class="nt-marks">
        <tr>
          <th rowspan="2">Name Of Subject</th><th rowspan="2">Full<br>Marks</th>
          <th colspan="2">Obtaining Marks</th><th rowspan="2">Total<br>marks</th>
          <th rowspan="2">Marks<br>(%)</th><th rowspan="2">Letter<br>Grade</th><th rowspan="2">Grade<br>Point</th>
        </tr>
        <tr><th>Model</th><th>Semester</th></tr>
        ${subjectRows}
        <tr class="nt-total"><td>Total Exam Marks</td><td>${s.totalMax}</td><td colspan="2">${s.totalObtained}</td><td></td><td></td><td></td><td></td></tr>
      </table>
      <div class="nt-bottom">
        <div class="nt-left">
        <table class="nt-status">
          <tr><th>Result Status</th><th>${passed ? "Passed" : "Failed"}</th></tr>
          <tr><td>Merit Position</td><td>${rank || "-"}</td></tr>
          <tr><td>GPA (Out of 5)</td><td>${s.avgGPA.toFixed(2)}</td></tr>
          <tr><td>Total Present</td><td>${present}</td></tr>
        </table>
          <p class="nt-comments"><b>Comments:</b> ${passed ? "Keep up the good work and continue to improve." : "Needs more effort to do better in the next examination."}</p>
        </div>
        <div class="nt-behavior">
          <table>
            <tr><th colspan="3">More and Behavior Evaluation</th></tr>
            <tr><td>Excellent</td><td class="nt-tick">${s.avgGPA >= 4.5 && passed ? "✓" : ""}</td><td rowspan="3"></td></tr>
            <tr><td>Good</td><td class="nt-tick">${s.avgGPA >= 3.5 && s.avgGPA < 4.5 && passed ? "✓" : ""}</td></tr>
            <tr><td>Average</td><td class="nt-tick">${s.avgGPA >= 2 && s.avgGPA < 3.5 && passed ? "✓" : ""}</td></tr>
          </table>
        </div>
        <div class="nt-qrbox">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=0&data=${encodeURIComponent(qrText)}" alt="QR">
        </div>
      </div>
      <div class="nt-sign">
        <div><span>Class Teacher Signature</span></div>
        <div class="nt-principal"><img class="nt-principal-sign" src="sign-principal.png" alt=""><span>Principal Signature</span></div>
      </div>
    </div>
  </div>
  <div class="nt-below"><span class="nt-web">${typeof SITE_URL !== "undefined" ? SITE_URL : ""}</span><span>Issue Date & Time: ${new Date().toLocaleString("en-GB")}</span></div>`;
}

// ============ এক পেইজে ফিট ============
// প্রতিটা মার্কশিটের আসল উচ্চতা A4 লেআউটে মেপে দেখে; এক পেইজের চেয়ে বড় হলে
// প্রিন্টে কতটা ছোট করতে হবে (--fit) সেটা বসিয়ে দেয়। ফলে কখনো ২ পেইজ হবে না।
const A4_CONTENT_PX = 262 * 96 / 25.4; // প্রিন্টে মার্কশিটের উচ্চতা (276mm)
function fitReportsToA4(root){
  (root || document).querySelectorAll(".report-outer").forEach(outer => {
    const inner = outer.querySelector(".report-inner");
    if(!inner) return;
    outer.classList.add("a4-mode");
    const prevMin = inner.style.minHeight;
    const prevWidth = inner.style.width;
    inner.style.minHeight = "0";
    const natural = inner.scrollHeight;
    // প্রিন্টে inner-এর প্রস্থ 198mm/fit হয়, তাই প্রস্থ বদলালে উচ্চতাও বদলায়।
    // কয়েকবার মেপে fit ঠিক করা হয় যাতে মার্কশিট পুরো A4 জুড়ে থাকে,
    // নিচে জায়গাও না বাঁচে, আবার অন্য পেইজেও না যায়।
    let fit = Math.min(1.5, Math.max(0.45, A4_CONTENT_PX / natural));
    for(let i = 0; i < 4; i++){
      inner.style.width = (198 / fit) + "mm";
      const rendered = inner.scrollHeight * fit;
      if(!rendered) break;
      const next = Math.min(1.5, Math.max(0.45, fit * (A4_CONTENT_PX * 0.995) / rendered));
      if(Math.abs(next - fit) < 0.002){ fit = next; break; }
      fit = next;
    }
    inner.style.width = prevWidth;
    inner.style.minHeight = prevMin;
    outer.classList.remove("a4-mode");
    outer.style.setProperty("--fit", fit.toFixed(4));
  });
}
function refitAll(){ fitReportsToA4(reportContainer); fitReportsToA4(adminPrintArea); }
if(document.fonts && document.fonts.ready) document.fonts.ready.then(refitAll);
window.addEventListener("beforeprint", refitAll);

// ============ ডেটা লোড (একাধিক শীট) ============
function parseOneSheet(url){
  return new Promise(resolve => {
    let done = false;
    const finish = rows => { if(done) return; done = true; clearTimeout(timer); resolve(rows); };
    const timer = setTimeout(() => finish([]), 25000); // নেট স্লো হলে ২৫ সেকেন্ড পর থেমে যাবে
    Papa.parse(url, {
      download: true, header: true, skipEmptyLines: true,
      complete: res => finish(res.data.map(r => {
        const c = {};
        Object.keys(r).forEach(k => c[norm(k)] = String(r[k] || "").trim());
        return c;
      })),
      error: () => finish([])
    });
  });
}

async function loadData(){
  const urls = (SHEET_CSV_URLS || []).filter(u => u && !u.includes("PASTE_"));
  if(!urls.length){ classSelect.innerHTML = `<option value="">⚠️ ${isBn() ? "কনফিগ ফাইলে শীট লিংক বসান" : "Add sheet links in config.js"}</option>`; return; }
  classSelect.innerHTML = `<option value="">${isBn() ? "লোড হচ্ছে..." : "Loading..."}</option>`;
  allRows = (await Promise.all(urls.map(parseOneSheet))).flat();
  if(!allRows.length){
    classSelect.innerHTML = `<option value="">⚠️ ${isBn() ? "লোড ব্যর্থ হয়েছে, নিচে ক্লিক করুন" : "Loading failed, click below"}</option><option value="__retry__">🔄 ${isBn() ? "আবার চেষ্টা করুন" : "Try again"}</option>`;
    if(typeof masterInit === "function") masterInit(); // নেট না থাকলেও গেট হাজিরা cache থেকে চলবে
    return;
  }
  calculateMeritForAllClasses();
  setTimeout(handleVerifyLink, 0); // QR স্ক্যান করে আসলে সরাসরি মার্কশিট দেখাবে
  populateClasses(classSelect);
  populateClasses(adminClassSelect, true); fillTestimonialStudents(); if(typeof masterInit === "function") masterInit();
}

function populateClasses(sel, withAll){
  const classes = [...new Set(allRows.map(r => r["class"]).filter(Boolean))];
  if(!classes.length){ sel.innerHTML = `<option value="">${isBn() ? "কোনো ক্লাস পাওয়া যায়নি" : "No class found"}</option>`; return; }
  sel.innerHTML = (withAll ? `<option value="__all__">${isBn() ? "সব ক্লাস" : "All classes"}</option>` : "") +
    classes.map(c => `<option value="${c}">${classDisplay(c)}</option>`).join("");
}

// ============ সার্চ ============
// ============ ফলাফল প্রকাশ নিয়ন্ত্রণ ============
// config.js-এ RESULT_PUBLISHED = false থাকলে সাধারণ মানুষ রেজাল্ট দেখতে পারবে না,
// শুধু এডমিন লগইন করে দেখতে/প্রিন্ট করতে পারবে। true করলেই সবাই দেখতে পারবে।
function isAdminSession(){
  try{ return sessionStorage.getItem("sotota_admin") === "1"; }catch(e){ return false; }
}
function resultsOpen(){
  let published = typeof RESULT_PUBLISHED === "undefined" ? true : RESULT_PUBLISHED;
  try{ const ov = localStorage.getItem("sotota_result_override"); if(ov === "on") published = true; if(ov === "off") published = false; }catch(e){}
  return published || isAdminSession();
}
function notPublishedMsg(){
  return typeof RESULT_NOT_PUBLISHED_MSG !== "undefined" && RESULT_NOT_PUBLISHED_MSG
    ? RESULT_NOT_PUBLISHED_MSG : (isBn() ? "⏳ ফলাফল এখনো প্রকাশিত হয়নি। প্রকাশের পর এখানে দেখতে পারবেন।" : "⏳ The result has not been published yet. You can view it here after publication.");
}
function showPublishState(){
  let published = typeof RESULT_PUBLISHED === "undefined" ? true : RESULT_PUBLISHED;
  try{ const ov = localStorage.getItem("sotota_result_override"); if(ov === "on") published = true; if(ov === "off") published = false; }catch(e){}
  const note = $("publishNote");
  if(!note) return;
  if(published){ note.classList.add("hidden"); return; }
  note.textContent = isAdminSession()
    ? (isBn() ? "🔒 এডমিন প্রিভিউ: ফলাফল এখনো সবার জন্য খোলা হয়নি — শুধু আপনি দেখতে পারছেন।" : "🔒 Admin preview: the result is not open to everyone yet — only you can see it.")
    : notPublishedMsg();
  note.className = "publish-note " + (isAdminSession() ? "admin" : "");
}

function searchResult(){
  const cls = classSelect.value, roll = rollInput.value.trim();
  statusMsg.textContent = "";
  if(!resultsOpen()){ statusMsg.textContent = notPublishedMsg(); return; }
  if(!cls){ statusMsg.textContent = isBn() ? "অনুগ্রহ করে শ্রেণী নির্বাচন করুন" : "Please select a class"; return; }
  if(!roll){ statusMsg.textContent = isBn() ? "অনুগ্রহ করে রোল নম্বর দিন" : "Please enter the roll number"; return; }
  const match = allRows.find(r => norm(r["class"]) === norm(cls) && r["roll"] === roll);
  if(!match){ statusMsg.textContent = isBn() ? "এই রোল নম্বরের কোনো ফলাফল পাওয়া যায়নি" : "No result found for this roll number"; return; }
  currentRow = match;
  reportContainer.innerHTML = buildReportCardHTML(match);
  goToPage("resultPage");
  fitReportsToA4(reportContainer);
}

function goToPage(id){
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo(0, 0);
}

// ============ রুটিন ============
function buildRoutineHTML(){
  if(typeof ROUTINE_INFO === "undefined") return `<p class="status-msg">${isBn() ? "রুটিন এখনো যোগ করা হয়নি।" : "Routine has not been added yet."}</p>`;
  const head = `<th>${isBn() ? "শ্রেণি" : "Class"}</th><th>${isBn() ? "সময়" : "Time"}</th>` + ROUTINE_INFO.dates.map(d => `<th>${digits(d.date)}<br>${isBn() ? d.day : (BN_DAYS_EN[d.day] || d.day)}</th>`).join("");
  const body = ROUTINE_INFO.classes.map(c =>
    `<tr><td class="subj-name">${c.name}</td><td>${c.time}</td>${c.subjects.map(s => `<td>${s || "-"}</td>`).join("")}</tr>`).join("");
  return `
    <div class="routine-header"><h2>${schoolName()}</h2><p class="routine-title">${isBn() ? digits(ROUTINE_INFO.title) : "2nd Semester Exam-2026 Routine"}</p></div>
    <div class="table-scroll"><table class="routine-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    <div class="routine-rules"><h3>${isBn() ? "নিয়মাবলীঃ" : "Rules:"}</h3><ol>${ROUTINE_INFO.rules.map(r => `<li>${r}</li>`).join("")}</ol></div>`;
}

// ============ এডমিন ============
function adminLoginCheck(){
  if(adminPassword.value.trim() === ADMIN_PASSWORD){
    adminLogin.classList.add("hidden");
    adminControls.classList.remove("hidden");
    adminLoginMsg.textContent = "";
    try{ sessionStorage.setItem("sotota_admin", "1"); }catch(e){}
    showPublishState();
  } else adminLoginMsg.textContent = isBn() ? "ভুল পাসওয়ার্ড" : "Wrong password";
}

function adminPrintAll(){
  const cls = adminClassSelect.value;
  if(!cls){ adminStatusMsg.textContent = isBn() ? "অনুগ্রহ করে শ্রেণী নির্বাচন করুন" : "Please select a class"; return; }
  const rows = cls === "__all__" ? allRows : allRows.filter(r => norm(r["class"]) === norm(cls));
  if(!rows.length){ adminStatusMsg.textContent = isBn() ? "এই ক্লাসে কোনো শিক্ষার্থী পাওয়া যায়নি" : "No student found in this class"; adminPrintArea.innerHTML = ""; return; }
  adminStatusMsg.innerHTML = isBn() ? `${toBnDigits(rows.length)} টি মার্কশিট তৈরি হয়েছে — প্রিন্ট ডায়ালগ খুলছে...` : `${toBnDigits(rows.length)} mark sheets created — opening print dialog...`;
  window._lastAdminRows = rows;
  adminPrintArea.innerHTML = rows.map(r => `<div class="print-page">${buildReportCardHTML(r)}</div>`).join("");
  const mode = document.querySelector('input[name="adminPrintMode"]:checked'); document.body.classList.toggle('landscape', mode && mode.value==='landscape');
  adminPrintArea.classList.toggle("grayscale-print", !!mode && mode.value === "bw");
  fitReportsToA4(adminPrintArea);
  setTimeout(() => window.print(), 300);
}


// ============ Class 5 Testimonial (Admin only) ============
function classFiveRows(){ return allRows.filter(r=>/ফাইভ|Cadet-5|CADET-5/i.test(r["class"]||"")); }
function fillTestimonialStudents(){
  const sel=$("testiStudent"); if(!sel) return;
  const rows=classFiveRows();
  sel.innerHTML=rows.map((r,i)=>`<option value="${i}">Roll ${r["roll"]} - ${(r["name"]||"").split("(")[0].trim()}</option>`).join("");
  const d=new Date(); $("testiDate").value=String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear();
  testiPrefill();
}
function testiPrefill(){
  const rows=classFiveRows(); const r=rows[Number($("testiStudent").value||0)]; if(!r) return;
  $("testiFather").value=(r["father's name"]||r["father"]||"").toUpperCase();
  $("testiMother").value=(r["mother's name"]||r["mother"]||"").toUpperCase();
  $("testiDob").value=(r["dob"]&&r["dob"]!=="N/A")?r["dob"]:"";
}
function dobWords(dob){
  const m=String(dob||"").match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/); if(!m) return "";
  const days=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen","Twenty","Twenty One","Twenty Two","Twenty Three","Twenty Four","Twenty Five","Twenty Six","Twenty Seven","Twenty Eight","Twenty Nine","Thirty","Thirty One"];
  const months=["","January","February","March","April","May","June","July","August","September","October","November","December"];
  const y=m[3], yw=["Two Thousand","Two Thousand and One","Two Thousand and Two","Two Thousand and Three","Two Thousand and Four","Two Thousand and Five","Two Thousand and Six","Two Thousand and Seven","Two Thousand and Eight","Two Thousand and Nine","Two Thousand and Ten","Two Thousand and Eleven","Two Thousand and Twelve","Two Thousand and Thirteen","Two Thousand and Fourteen","Two Thousand and Fifteen","Two Thousand and Sixteen","Two Thousand and Seventeen","Two Thousand and Eighteen","Two Thousand and Nineteen","Two Thousand and Twenty"];
  return `(${days[Number(m[1])]} ${months[Number(m[2])]} ${yw[Number(y)-2000]||y})`;
}
function buildTestimonialHTML(r,serial){
  const name=(r["name"]||"").replace(/[\u0980-\u09FF()]/g," ").replace(/\s+/g," ").trim().toUpperCase();
  const father=((r["father's name"]||r["father"]||"").trim() && !/^\ue001$/.test((r["father's name"]||"").trim()) ? (r["father's name"]||r["father"]) : ($("testiFather").value||"")).replace(/[\u0980-\u09FF()]/g," ").replace(/\s+/g," ").trim().toUpperCase();
  const mother=((r["mother's name"]||r["mother"]||"").trim() && !/^\ue001$/.test((r["mother's name"]||"").trim()) ? (r["mother's name"]||r["mother"]) : ($("testiMother").value||"")).replace(/[\u0980-\u09FF()]/g," ").replace(/\s+/g," ").trim().toUpperCase();
  const dob=(r["dob"]&&r["dob"]!=="N/A")?r["dob"]:$("testiDob").value.trim();
  const female=/\b(oli|moon|mubasshira|karima|kotha|mariam|dipa|sumaiya|mst\.?|miss|fatema|aysha|sinha|lamia|roja|rukaiya|habiba|safia|kaniz|jannatul|nusrat|dipika|sanjida|medha|samiya|sushmita|lamiya|sinthia|jhum|jim|sayma|nipa|toya|choyamoni)\b/i.test(name);
  const pron=female?"She":"He", poss=female?"Her":"His", obj=female?"her":"him";
  const s=computeStudent(r); const gpa=s.avgGPA||0;
  const grade=gpa>=5?"A+":gpa>=4?"A":gpa>=3?"B":gpa>=2?"C":"F";
  const dparts=($("testiDate").value||"").split("/");
  return `<div class="testimonial-page"><div class="testi-border"><div class="testi-inner">
    <div class="testi-wm-text">${"<span>Sotota Pre Cadet School</span>".repeat(240)}</div>
    <div class="testi-cert-head">
      
      <div class="testi-govt"></div>
      <table class="testi-grade-table"><tr><th>Range</th><th>Letter Grade</th><th>GPA</th></tr><tr><td>80-100</td><td>A+</td><td>5.0</td></tr><tr><td>60-79</td><td>A</td><td>4.0</td></tr><tr><td>40-59</td><td>B</td><td>3.0</td></tr><tr><td>33-39</td><td>C</td><td>2.0</td></tr><tr><td>0-32</td><td>F</td><td>0.0</td></tr></table>
    </div>
    <h2 class="testi-school">SOTOTA Pre-Cadet School</h2>
    <p class="testi-address">Nolin Bazar, Hemnagar, Gopalpur, Tangail</p>
    <p class="testi-established">Established: 2020</p>
    <div class="testi-meta"><div>Serial No: <span class="testi-box">${serial}</span></div><div>Date: <span class="testi-box">${dparts[0]||""}</span> <span class="testi-box">${dparts[1]||""}</span> <span class="testi-box">${dparts[2]||""}</span></div></div>
    <div class="testi-logo-wrap"><img class="testi-logo" src="logo-transparent.png" alt=""></div><div class="testi-pill">TESTIMONIAL</div>
    <div class="testi-body">
      <p>This is to certify that, <span class="testi-fill">${name}</span></p>
      <p>Father <span class="testi-fill">${father}</span> Mother <span class="testi-fill">${mother}</span></p>
      <p>Date of birth <span class="testi-fill">${dob} ${dobWords(dob)}</span></p>
      <p>He / She studied in class 5 in this school in <span class="testi-fill testi-short">${$("testiYear").value}</span> academic year. His / Her class roll was <span class="testi-fill">${r["roll"]||""}</span></p>
      <p>He / She passed GPA <span class="testi-fill testi-short">${gpa.toFixed(2)}</span> with <span class="testi-fill testi-short">${grade}</span> grade. His / Her result is satisfactory.</p>
      <p>I wish him / her every success in his / her own life.</p>
    </div>
    <div class="testi-sign"><div><span></span>Class Teacher</div><div class="testi-seal-label">Seal</div><div class="testi-principal"><img src="sign-principal.png" alt=""><span></span>Principal<br>Sotota Pre Cadet School<br><small>Mobile: 01718-813251</small></div></div>
  </div></div></div>`;
}
function printTestimonials(all){
  const rows=classFiveRows(); if(!rows.length){adminStatusMsg.textContent="ক্লাস ফাইভের শিক্ষার্থী পাওয়া যায়নি";return;}
  document.body.classList.remove('landscape');
  if(all){
    let serial=Number($("testiSerial").value||1);
    adminPrintArea.innerHTML=rows.map(r=>buildTestimonialHTML(r,String(serial++).padStart(5,"0"))).join("");
  }else{
    const r=rows[Number($("testiStudent").value||0)];
    adminPrintArea.innerHTML=buildTestimonialHTML(r,$("testiSerial").value||"2601");
  }
  setTimeout(()=>window.print(),300);
}

// ============ PDF ডাউনলোড ============
async function downloadCurrentReportPDF(){
  if(!currentRow) return;
  downloadBtn.disabled = true;
  downloadStatus.style.color = "var(--muted)";
  downloadStatus.textContent = isBn() ? "পিডিএফ তৈরি হচ্ছে, একটু অপেক্ষা করুন..." : "Creating PDF, please wait...";
  try{
    const target = reportContainer.querySelector(".report-outer");
    window.scrollTo(0, 0);
    if(document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all([...target.querySelectorAll("img")].map(img => img.complete ? null :
      new Promise(r => { img.addEventListener("load", r, {once:true}); img.addEventListener("error", r, {once:true}); })));

    // PDF সবসময় A4 ডেস্কটপ লেআউটে হবে (মোবাইলেও) — ক্যাপচারের সময় সাময়িকভাবে ৭৯৪px চওড়া
    target.classList.add("a4-mode");
    const canvas = await html2canvas(target, { scale: 2, backgroundColor: "#ffffff", useCORS: true,
      allowTaint: true, logging: false, scrollX: 0, scrollY: 0, windowWidth: 900 });
    target.classList.remove("a4-mode");

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    let w = pw, h = pw * canvas.height / canvas.width;
    if(h > ph){ h = ph; w = ph * canvas.width / canvas.height; } // এক পেইজে ফিট
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", (pw - w) / 2, (ph - h) / 2, w, h);

    const name = (currentRow["name"] || "student").replace(/[^\w\u0980-\u09FF]+/g, "_");
    pdf.save(`${name}_Roll-${currentRow["roll"] || ""}_Result.pdf`);
    downloadStatus.style.color = "#0a8a4a";
    downloadStatus.textContent = isBn() ? "✅ ডাউনলোড সম্পন্ন হয়েছে!" : "✅ Download complete!";
  } catch(e){
    downloadStatus.style.color = "var(--red)";
    downloadStatus.textContent = isBn() ? "দুঃখিত, পিডিএফ তৈরি করা যায়নি। আবার চেষ্টা করুন।" : "Sorry, the PDF could not be created. Please try again.";
  } finally {
    const t = reportContainer.querySelector(".report-outer");
    if(t) t.classList.remove("a4-mode");
    downloadBtn.disabled = false;
  }
}

// ============ ইভেন্ট ============
classSelect.addEventListener("change", () => { if(classSelect.value === "__retry__") loadData(); });
searchBtn.addEventListener("click", searchResult);
rollInput.addEventListener("keydown", e => { if(e.key === "Enter") searchResult(); });
printBtn.addEventListener("click", () => window.print());
downloadBtn.addEventListener("click", downloadCurrentReportPDF);
$("backBtn").addEventListener("click", () => {
  $("verifyBanner").classList.add("hidden");
  history.replaceState(null, "", location.pathname);
  goToPage("searchPage");
});

// ============ QR যাচাই ============
// লিংকে ?verify=সিরিয়াল (বা ?class=..&roll=..) থাকলে শীট থেকে আসল মার্কশিট খুঁজে দেখায়
function handleVerifyLink(){
  const q = new URLSearchParams(location.search);
  const serial = (q.get("verify") || "").trim();
  const cls = (q.get("class") || "").trim(), roll = (q.get("roll") || "").trim();
  if(!serial && !(cls && roll)) return;
  if(!resultsOpen()){ statusMsg.textContent = notPublishedMsg(); goToPage("searchPage"); return; }

  const match = serial
    ? allRows.find(r => getSerialNo(r).toLowerCase() === serial.toLowerCase())
    : allRows.find(r => norm(r["class"]) === norm(cls) && r["roll"] === roll);
  const banner = $("verifyBanner");

  if(!match){
    statusMsg.textContent = isBn()
      ? `⚠️ ${serial ? "এই সিরিয়াল নম্বরের (" + serial + ")" : "এই শ্রেণী ও রোলের"} কোনো মার্কশিট পাওয়া যায়নি। মার্কশিটটি আসল কিনা স্কুলে যোগাযোগ করে নিশ্চিত হোন।`
      : `⚠️ No mark sheet found for ${serial ? "this serial number (" + serial + ")" : "this class and roll"}. Please contact the school to confirm whether the mark sheet is genuine.`;
    goToPage("searchPage");
    return;
  }

  currentRow = match;
  reportContainer.innerHTML = buildReportCardHTML(match);
  banner.innerHTML = isBn()
    ? `✅ <b>যাচাই করা হয়েছে:</b> এটি স্কুলের ওয়েবসাইটে সংরক্ষিত আসল ফলাফল${serial ? " (মার্কশিট নং " + serial + ")" : ""}। আপনার হাতের মার্কশিটের নাম, নম্বর ও জিপিএ নিচের সাথে মিলিয়ে দেখুন — না মিললে মার্কশিটটি পরিবর্তিত বা জাল।`
    : `✅ <b>Verified:</b> This is the original result stored on the school website${serial ? " (mark sheet no. " + serial + ")" : ""}. Compare the name, marks and GPA on your mark sheet with the one below — if they do not match, the mark sheet has been altered or is fake.`;
  banner.classList.remove("hidden");
  goToPage("resultPage");
  fitReportsToA4(reportContainer);
}
viewRoutineBtn.addEventListener("click", () => { routineContainer.innerHTML = buildRoutineHTML(); goToPage("routinePage"); });
routineBackBtn.addEventListener("click", () => goToPage("searchPage"));
routinePrintBtn.addEventListener("click", () => window.print());
adminBackBtn.addEventListener("click", () => { history.replaceState(null, "", location.pathname); goToPage("searchPage"); });
adminLoginBtn.addEventListener("click", adminLoginCheck);
adminPassword.addEventListener("keydown", e => { if(e.key === "Enter") adminLoginCheck(); });
adminPrintBtn.addEventListener("click", adminPrintAll);
$("testiStudent").addEventListener("change", testiPrefill);
$("testiPrintBtn").addEventListener("click", ()=>printTestimonials(false));
$("testiPrintAllBtn").addEventListener("click", ()=>printTestimonials(true));
$("adminSearchBtn").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname);
  goToPage("searchPage");
});
// আগে লগইন করা থাকলে (এই ট্যাবে) এডমিন প্যানেল সরাসরি খোলা থাকবে
if(isAdminSession()){ adminLogin.classList.add("hidden"); adminControls.classList.remove("hidden"); }
showPublishState();

// গোপন এডমিন এন্ট্রি: URL-এর শেষে #admin
function checkSecretAdminEntry(){ if(location.hash === "#admin") goToPage("adminPage"); else if(location.hash === "#master"){ goToPage("masterPage"); if(isAdminSession() && typeof masterInit === "function") masterInit(); } }
window.addEventListener("hashchange", checkSecretAdminEntry);
checkSecretAdminEntry();


// ============ স্থির লেখা ভাষা অনুযায়ী বদলানো ============
function applyLanguage(){
  const bn = isBn();
  document.documentElement.lang = bn ? "bn" : "en";
  document.title = bn ? "সততা প্রি-ক্যাডেট স্কুল | ফলাফল পোর্টাল" : "Sotota Pre-Cadet School | Result Portal";
  const btn = $("langToggleBtn");
  if(btn) btn.textContent = bn ? "English" : "বাংলা";
  const set = (id, html) => { const el = $(id); if(el) el.innerHTML = html; };
  set("heroTitle", schoolName());
  set("heroAddr", schoolAddress());
  set("heroSub", bn ? "পরীক্ষা - ফলাফল প্রকাশনা পোর্টাল" : "Exam Result Publication Portal");
  set("tickerBadge", bn ? "📢 নোটিশঃ" : "📢 Notice:");
  set("tickerText", bn
    ? "📢 সততা প্রি-ক্যাডেট স্কুলের ৩য় সেমিস্টার পরীক্ষার ফলাফল প্রকাশিত হয়েছে। 🎓🚧 সততা প্রি-ক্যাডেট স্কুলে ২০২৭ শিক্ষাবর্ষে ভর্তি চলছে! আমাদের ওয়েবসাইটটি বর্তমানে টেস্টিং ও উন্নয়নের পর্যায়ে রয়েছে। ভর্তি সংক্রান্ত যেকোনো তথ্যের জন্য সরাসরি বিদ্যালয়ে যোগাযোগ করুন। ধন্যবাদ।"
    : "📢 The 3rd semester exam result of Sotota Pre-Cadet School has been published. 🎓🚧 Admission is open for the 2027 academic year! Our website is currently in testing and development. For admission information, please contact the school directly. Thank you.");
  set("searchTitle", `<span class="star">★</span> ${bn ? "ফলাফল অনুসন্ধান করুন" : "Search Result"}`);
  set("classLabel", bn ? "শ্রেণী নির্বাচন করুন" : "Select Class");
  set("rollLabel", bn ? "রোল নম্বর" : "Roll Number");
  rollInput.placeholder = bn ? "যেমনঃ ২" : "e.g. 2";
  searchBtn.innerHTML = `<span class="icon">🔍</span> ${bn ? "ফলাফল দেখুন" : "View Result"}`;
  viewRoutineBtn.innerHTML = `<span class="icon">📅</span> ${bn ? "পরীক্ষার রুটিন দেখুন" : "View Exam Routine"}`;
  set("footerText", bn ? "© ২০২৬ সততা প্রি-ক্যাডেট স্কুল — সকল অধিকার সংরক্ষিত" : "© 2026 Sotota Pre-Cadet School — All rights reserved");
  set("devByText", bn ? "তৈরি করেছেন" : "Developed by");
  set("backBtn", bn ? "← আবার খুঁজুন" : "← Search again");
  downloadBtn.innerHTML = bn ? "⬇️ ডাউনলোড করুন (পিডিএফ)" : "⬇️ Download (PDF)";
  printBtn.innerHTML = bn ? "🖨️ প্রিন্ট করুন" : "🖨️ Print";
  set("routineBackBtn", bn ? "← মূল পেইজে ফিরে যান" : "← Back to home page");
  routinePrintBtn.innerHTML = bn ? "🖨️ প্রিন্ট করুন" : "🖨️ Print";
  set("adminBackBtn", bn ? "← মূল পেইজে ফিরে যান" : "← Back to home page");
  set("adminLoginTitle", bn ? "🔒 এডমিন লগইন" : "🔒 Admin Login");
  set("adminPassLabel", bn ? "পাসওয়ার্ড দিন" : "Enter password");
  adminPassword.placeholder = bn ? "পাসওয়ার্ড" : "Password";
  adminLoginBtn.innerHTML = `<span class="icon">🔑</span> ${bn ? "প্রবেশ করুন" : "Log in"}`;
  set("adminPrintTitle", bn ? "🖨️ সব মার্কশিট প্রিন্ট করুন" : "🖨️ Print All Mark Sheets");
  set("adminClassLabel", bn ? "শ্রেণী নির্বাচন করুন" : "Select Class");
  set("modeColorText", bn ? "রঙিন" : "Color");
  set("modeBwText", bn ? "সাদা-কালো" : "Black & white");
  adminPrintBtn.innerHTML = `<span class="icon">🖨️</span> ${bn ? "মার্কশিট তৈরি করুন" : "Create Mark Sheets"}`;
  $("adminSearchBtn").innerHTML = `<span class="icon">🔍</span> ${bn ? "একজনের রেজাল্ট দেখুন (প্রিভিউ)" : "View One Result (Preview)"}`;
  // ড্রপডাউন আবার সাজানো (আগের পছন্দ ঠিক রেখে)
  if(allRows.length){
    const v1 = classSelect.value, v2 = adminClassSelect.value;
    populateClasses(classSelect);
    populateClasses(adminClassSelect, true); fillTestimonialStudents();
    classSelect.value = v1; adminClassSelect.value = v2;
  }
  // খোলা মার্কশিট / রুটিন নতুন ভাষায় আবার তৈরি
  if(currentRow && reportContainer.innerHTML){
    reportContainer.innerHTML = buildReportCardHTML(currentRow);
    fitReportsToA4(reportContainer);
  }
  if(routineContainer.innerHTML) routineContainer.innerHTML = buildRoutineHTML();
  if(window._lastAdminRows && adminPrintArea.innerHTML){ adminPrintArea.innerHTML = window._lastAdminRows.map(r => `<div class="print-page">${buildReportCardHTML(r)}</div>`).join(""); fitReportsToA4(adminPrintArea); }
  showPublishState();
}
const langToggleBtn = $("langToggleBtn");
if(langToggleBtn) langToggleBtn.addEventListener("click", () => {
  LANG = isBn() ? "en" : "bn";
  try{ localStorage.setItem("sotota_lang", LANG); }catch(e){}
  applyLanguage();
});
applyLanguage();

loadData();

// ============ Master Admin (#master) ============
const masterPhotos = {}; // "class|roll" -> dataURL (saved in IndexedDB on this browser)
// ---- ২০২৭ promoted class (শুধু Gate Scanner, Student ID Card, সারসংক্ষেপ) ----
// পুরনো ২০২৬ result (marksheet/office copy/testimonial/public search) আগের
// class/roll-এই থাকে। Cadet-5 চলে গেছে; বাকিরা এক class উপরে, নতুন Play ফাঁকা।
// নতুন roll = আগের class-এর merit অনুযায়ী (merit 1 = roll 1, নম্বর নাই যাদের তারা শেষে)।
const PROMOTED_CLASSES = ["play", "nursery", "cadet-1", "cadet-2", "cadet-3", "cadet-4", "cadet-5"];
const PROMOTION_MAP = { "play":"nursery", "nursery":"cadet-1", "cadet-1":"cadet-2", "cadet-2":"cadet-3", "cadet-3":"cadet-4", "cadet-4":"cadet-5" };
function canonicalClass(cls){
  const n = norm(cls);
  if(n === "play" || n.includes("প্লে")) return "play";
  if(n === "nursery" || n.includes("নার্সার")) return "nursery";
  const m = n.match(/cadet[- ]?([1-5])/) || n.match(/ক্যাডেট\s*(ওয়ান|টু|থ্রি|ফোর|ফাইভ)/);
  if(m){
    const bn = { "ওয়ান":"1", "টু":"2", "থ্রি":"3", "ফোর":"4", "ফাইভ":"5" };
    return "cadet-" + (bn[m[1]] || m[1]);
  }
  return n;
}
function promotedRows(){
  const out = [];
  Object.keys(PROMOTION_MAP).forEach(oldCls => {
    const rows = allRows.filter(r => canonicalClass(r["class"]) === oldCls);
    const info = rows.map(r => {
      const merit = studentMeritData[norm(r["class"])] ? studentMeritData[norm(r["class"])][r["roll"]] : null;
      return { r, noMarks: computeStudent(r).noMarks, rank: merit ? merit.rank : null };
    });
    info.sort((a, b) => {
      if(a.noMarks !== b.noMarks) return a.noMarks ? 1 : -1; // নম্বর নাই যাদের তারা শেষে
      const ra = a.rank == null ? 9999 : a.rank, rb = b.rank == null ? 9999 : b.rank;
      if(ra !== rb) return ra - rb;
      return (parseInt(a.r["roll"]) || 999) - (parseInt(b.r["roll"]) || 999);
    });
    info.forEach((it, i) => out.push(Object.assign({}, it.r, {
      "class": PROMOTION_MAP[oldCls], "roll": String(i + 1),
      "_oldClass": oldCls, "_oldClassRaw": it.r["class"], "_oldRoll": it.r["roll"], "_promoted": true
    })));
  });
  return out.sort((a, b) =>
    PROMOTED_CLASSES.indexOf(a["class"]) - PROMOTED_CLASSES.indexOf(b["class"]) ||
    (parseInt(a["roll"]) || 999) - (parseInt(b["roll"]) || 999));
}
function promotedRowsFor(cls){ return promotedRows().filter(r => norm(r["class"]) === norm(cls)); }
function populatePromotedClasses(sel){
  if(!sel) return;
  sel.innerHTML = PROMOTED_CLASSES.map(c => `<option value="${c}">${classDisplay(c)}</option>`).join("");
}
// Save করা ছবি পুরনো class|roll দিয়ে save আছে — promoted ছাত্রের ক্ষেত্রেও ওই key-তেই খুঁজতে হবে
function idPhotoKey(r){ return norm(r["_oldClassRaw"] || r["class"]) + "|" + (r["_oldRoll"] || r["roll"]); }
function idPhotoFor(r){ return masterPhotos[idPhotoKey(r)] || masterPhotos[norm(r["class"]) + "|" + r["roll"]] || ""; }
function idPhotoStatus(msg){ const el=$("idPhotoMsg"); if(el) el.textContent = msg || ("Save করা ছবি: " + Object.keys(masterPhotos).length + " জন। ছবি এই ফোন/ব্রাউজারেই save থাকে; অন্য ফোনে নিতে Backup Download করে ওই ফোনে Backup Upload করুন।"); }
function idbOpen(){ return new Promise((res,rej)=>{ const q=indexedDB.open("sotota_id_photos",1); q.onupgradeneeded=()=>q.result.createObjectStore("photos"); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error); }); }
async function idPhotosLoad(){
  try{ const db=await idbOpen(); await new Promise((res,rej)=>{ const tx=db.transaction("photos","readonly"); const st=tx.objectStore("photos"); const keys=st.getAllKeys(); const vals=st.getAll(); tx.oncomplete=()=>{ keys.result.forEach((k,i)=>masterPhotos[k]=vals.result[i]); res(); }; tx.onerror=()=>rej(tx.error); }); }
  catch(e){ try{ Object.assign(masterPhotos, JSON.parse(localStorage.getItem("sotota_id_photos")||"{}")); }catch(_){} }
  idPhotoStatus(); if($("idPreview") && $("idStudentSelect").options.length) idPreviewRender();
}
async function idPhotoSave(key,dataUrl){
  masterPhotos[key]=dataUrl;
  try{ const db=await idbOpen(); await new Promise((res,rej)=>{ const tx=db.transaction("photos","readwrite"); tx.objectStore("photos").put(dataUrl,key); tx.oncomplete=res; tx.onerror=()=>rej(tx.error); }); return true; }
  catch(e){ try{ localStorage.setItem("sotota_id_photos", JSON.stringify(masterPhotos)); return true; }catch(_){ return false; } }
}
function compressPhoto(file){ return new Promise((res,rej)=>{ const img=new Image(); const url=URL.createObjectURL(file); img.onload=()=>{ const size=400, side=Math.min(img.width,img.height), sx=(img.width-side)/2, sy=(img.height-side)/2; const c=document.createElement("canvas"); c.width=size; c.height=size; c.getContext("2d").drawImage(img,sx,sy,side,side,0,0,size,size); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg",0.82)); }; img.onerror=rej; img.src=url; }); }
function escHtml(v){ return String(v||"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function englishOnly(v){ return String(v||"").replace(/[\u0980-\u09FF()]/g," ").replace(/\s+/g," ").trim(); }
function masterRowsFor(cls){ return cls === "__all__" ? allRows : allRows.filter(r => norm(r["class"]) === norm(cls)); }
function resultOverride(){ try{ return localStorage.getItem("sotota_result_override"); }catch(e){ return null; } }
function masterPublishText(){
  const cfg = typeof RESULT_PUBLISHED === "undefined" ? true : RESULT_PUBLISHED;
  const ov = resultOverride();
  const el = $("masterPublishState"); if(!el) return;
  el.textContent = "Config (সবার জন্য): " + (cfg ? "ON" : "OFF") + " | এই ডিভাইসে override: " + (ov === "on" ? "ON" : ov === "off" ? "OFF" : "নাই (config অনুযায়ী)");
}
function masterSummaryRender(){
  const box = $("masterSummary"); if(!box || !allRows.length) return;
  // ২০২৭ নতুন class অনুযায়ী count (GPA/ফেল/১ম আগের result থেকেই)
  box.innerHTML = PROMOTED_CLASSES.map(cls => {
    const rows = promotedRowsFor(cls);
    let gpa5 = 0, fail = 0, top = null;
    rows.forEach(r => { const s = computeStudent(r); if(!s.noMarks && s.avgGPA >= 5) gpa5++; if(s.failCount > 0) fail++;
      if(!s.noMarks && (!top || s.avgGPA > top.s.avgGPA || (s.avgGPA === top.s.avgGPA && s.totalObtained > top.s.totalObtained))) top = { r, s }; });
    return `<div class="master-sum-card"><b>${escHtml(classDisplay(cls))}</b><br>মোট ${rows.length} জন${rows.length ? ` · GPA 5.00: ${gpa5} জন · ফেল: ${fail} জন<br>১ম: ${top ? escHtml(englishOnly(top.r["name"])) + " (" + top.s.totalObtained + ")" : "-"}` : "<br>এখনো ছাত্র নাই"}</div>`;
  }).join("");
}
function masterMarkClass(){ const el = $("masterMarkClassSelect"); return el && el.value ? el.value : $("masterClassSelect").value; }
function masterFillStudents(){
  const cls = masterMarkClass();
  const rows = masterRowsFor(cls);
  $("masterStudentSelect").innerHTML = rows.map((r,i) => `<option value="${i}">Roll ${escHtml(r["roll"])} - ${escHtml(englishOnly(r["name"]))}</option>`).join("");
}
function masterOfficeRender(){
  const cls = $("masterClassSelect").value;
  const rows = masterRowsFor(cls).slice().sort((a,b) => (parseInt(a["roll"])||999) - (parseInt(b["roll"])||999));
  const body = rows.map(r => { const s = computeStudent(r);
    const mi = studentMeritData[norm(r["class"])] ? studentMeritData[norm(r["class"])][r["roll"]] : null;
    return `<tr><td>${escHtml(classDisplay(r["class"]))}</td><td>${escHtml(r["roll"])}</td><td>${escHtml(r["name"])}</td><td>${s.noMarks ? "-" : s.totalObtained}</td><td>${s.noMarks ? "-" : s.avgGPA.toFixed(2)}</td><td>${mi && mi.rank ? mi.rank : "-"}</td><td>${s.noMarks ? "নম্বর নাই" : (s.failCount ? "ফেল " + s.failCount + " বিষয়ে" : "পাস")}</td></tr>`; }).join("");
  return `<div class="office-copy"><h2>Sotota Pre-Cadet School — Office Copy</h2><p>${cls === "__all__" ? "All Classes" : escHtml(classDisplay(cls))} · মোট ${rows.length} জন</p><div class="table-scroll"><table class="office-table"><thead><tr><th>Class</th><th>Roll</th><th>Name</th><th>Total</th><th>GPA</th><th>Merit</th><th>Result</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
}
function masterPrintHTML(html, landscape){
  document.body.classList.toggle("landscape", !!landscape);
  $("masterPrintArea").innerHTML = html;
  fitReportsToA4($("masterPrintArea"));
  setTimeout(() => window.print(), 300);
}
// ---- ID Card ----
function idClassLabel(cls){ const m = {"play":"Play","nursery":"Nursery","cadet-1":"Cadet-1","cadet-2":"Cadet-2","cadet-3":"Cadet-3","cadet-4":"Cadet-4","cadet-5":"Cadet-5"}; return m[norm(cls)] || englishOnly(cls) || cls; }
function gateQrText(cls, roll){ return "SOTOTA|" + norm(cls) + "|" + String(roll || "").trim(); }
function gateQrImgHTML(cls, roll){
  const text = gateQrText(cls, roll);
  let src = "";
  try{
    if(typeof qrcode === "function"){
      const qr = qrcode(0, "M"); qr.addData(text); qr.make();
      src = qr.createDataURL(6, 4);
    }
  }catch(e){}
  if(!src) src = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=" + encodeURIComponent(text);
  return `<div class="id-qr"><img src="${src}" alt="QR"></div><div class="id-qr-label">GATE SCAN</div>`;
}
function idRows(){ return promotedRowsFor($("idClassSelect").value); }
function idCurrentRow(){ return idRows()[Number($("idStudentSelect").value || 0)] || null; }
function buildIdCardHTML(r, vals){
  const photo = idPhotoFor(r);
  const v = vals || {};
  const name = (v.name || englishOnly(r["name"])).toUpperCase();
  const father = v.father !== undefined ? v.father : englishOnly(r["father's name"] || r["father"] || "");
  const mother = v.mother !== undefined ? v.mother : englishOnly(r["mother's name"] || r["mother"] || "");
  const dob = v.dob !== undefined ? v.dob : ((r["dob"] && r["dob"] !== "N/A") ? r["dob"] : "");
  const address = v.address || "";
  const mobile = v.mobile || "";
  const session = v.session || $("idSession").value || "2027";
  return `<div class="id-card student-id-card">
    <div class="id-head"><div class="id-school">SOTOTA PRE-CADET SCHOOL</div><div class="id-addr">Nolin Bazar, Gopalpur, Tangail</div></div>
    <div class="id-strip"><span>Session: ${escHtml(session)}</span><span>Mobile: 01718-813251</span></div>
    <div class="id-photo-wrap"><div class="id-curve"></div><div class="id-photo">${photo ? `<img src="${photo}" alt="">` : `<span class="id-photo-empty">PHOTO</span>`}</div><img class="id-logo" src="logo-transparent.png" alt=""></div>
    <div class="id-class">Class: ${escHtml(idClassLabel(r["class"]))} &nbsp;|&nbsp; Roll: ${escHtml(r["roll"])}</div>
    <div class="id-name">${escHtml(name)}</div>
    <div class="id-details">
      <div><span>Father's Name</span><b>- ${escHtml(father)}</b></div>
      <div><span>Mother's Name</span><b>- ${escHtml(mother)}</b></div>
      <div><span>Date of Birth</span><b>- ${escHtml(dob)}</b></div>
      <div><span>Address</span><b>- ${escHtml(address)}</b></div>
      <div><span>Mobile</span><b>- ${escHtml(mobile)}</b></div>
    </div>
    <div class="id-foot"><div class="id-sign"><img src="sign-principal.png" alt=""><span>PRINCIPAL</span></div><div class="id-foot-bar"></div></div>
    ${gateQrImgHTML(r["class"], r["roll"])}
  </div>`;
}
function idFormVals(){ return { name:$("idName").value, father:$("idFather").value, mother:$("idMother").value, dob:$("idDob").value, address:$("idAddress").value, mobile:$("idMobile").value, session:$("idSession").value }; }
function idPreviewRender(){ const r = idCurrentRow(); $("idPreview").innerHTML = r ? buildIdCardHTML(r, idFormVals()) : ""; }
function idFillStudents(){
  const rows = idRows();
  $("idStudentSelect").innerHTML = rows.length
    ? rows.map((r,i) => `<option value="${i}">Roll ${escHtml(r["roll"])} - ${escHtml(englishOnly(r["name"]))}</option>`).join("")
    : `<option value="">এই ক্লাসে এখনো ছাত্র নাই</option>`;
  idPrefill();
}
function idPrefill(){
  const r = idCurrentRow(); if(!r){ idPreviewRender(); return; }
  $("idName").value = englishOnly(r["name"]).toUpperCase();
  $("idFather").value = englishOnly(r["father's name"] || r["father"] || "");
  $("idMother").value = englishOnly(r["mother's name"] || r["mother"] || "");
  $("idDob").value = (r["dob"] && r["dob"] !== "N/A") ? r["dob"] : "";
  idPreviewRender();
}
let masterCurrentTab = "summary";
function masterShowSection(key, scroll){
  masterCurrentTab = key;
  document.querySelectorAll(".master-section").forEach(sec => sec.classList.toggle("hidden", sec.id !== "masterSec-" + key));
  document.querySelectorAll("[data-master-tab]").forEach(btn => btn.classList.toggle("active", btn.getAttribute("data-master-tab") === key));
  if(key !== "gate" && typeof gateScannerStop === "function" && typeof gateScannerObj !== "undefined" && gateScannerObj) gateScannerStop();
  if(scroll){ const sec = $("masterSec-" + key); if(sec) sec.scrollIntoView({ behavior:"smooth", block:"start" }); }
}
document.querySelectorAll("[data-master-tab]").forEach(btn => btn.addEventListener("click", () => masterShowSection(btn.getAttribute("data-master-tab"), true)));
function masterInit(){
  masterShowSection(masterCurrentTab || "summary", false);
  if(!allRows.length){
    // অফলাইন: cache করা ছাত্র তালিকা থেকে গেট হাজিরার ক্লাস বসানো
    populatePromotedClasses($("gateClassSelect"));
    populatePromotedClasses($("idClassSelect"));
    const sum = $("masterSummary");
    if(sum && !sum.innerHTML) sum.innerHTML = "<p class='status-msg'>নেট নাই — ছাত্র তালিকা cache থেকে আসছে। গেট স্ক্যানার হাজিরা চলবে, বাকি কাজ নেট পেলে হবে।</p>";
    if(typeof gateReportRender === "function") gateReportRender();
    return;
  }
  populateClasses($("masterClassSelect"), true);
  if($("masterMarkClassSelect")){ populateClasses($("masterMarkClassSelect"), true); $("masterMarkClassSelect").value = $("masterClassSelect").value; }
  populatePromotedClasses($("idClassSelect"));
  populatePromotedClasses($("gateClassSelect"));
  gateCacheStudents();
  masterSummaryRender(); masterFillStudents(); idFillStudents(); masterPublishText();
  const rows = classFiveRows();
  $("masterTestiStudent").innerHTML = rows.map((r,i) => `<option value="${i}">Roll ${escHtml(r["roll"])} - ${escHtml(englishOnly(r["name"]))}</option>`).join("");
}
function masterLoginCheck(){
  if($("masterPassword").value.trim() === ADMIN_PASSWORD){
    $("masterLogin").classList.add("hidden");
    $("masterControls").classList.remove("hidden");
    $("masterLoginMsg").textContent = "";
    try{ sessionStorage.setItem("sotota_admin", "1"); }catch(e){}
    masterInit(); showPublishState();
  } else $("masterLoginMsg").textContent = "Wrong password / ভুল পাসওয়ার্ড";
}
$("masterBackBtn").addEventListener("click", () => { history.replaceState(null, "", location.pathname); goToPage("searchPage"); });
$("masterLoginBtn").addEventListener("click", masterLoginCheck);
$("masterPassword").addEventListener("keydown", e => { if(e.key === "Enter") masterLoginCheck(); });
$("masterClassSelect").addEventListener("change", () => { if($("masterMarkClassSelect")) $("masterMarkClassSelect").value = $("masterClassSelect").value; masterFillStudents(); });
if($("masterMarkClassSelect")) $("masterMarkClassSelect").addEventListener("change", () => { $("masterClassSelect").value = $("masterMarkClassSelect").value; masterFillStudents(); });
$("masterOfficeBtn").addEventListener("click", () => { $("masterOfficeArea").innerHTML = masterOfficeRender(); });
$("masterOfficePrintBtn").addEventListener("click", () => masterPrintHTML(masterOfficeRender(), true));
$("masterMarkSingleBtn").addEventListener("click", () => {
  const r = masterRowsFor(masterMarkClass())[Number($("masterStudentSelect").value || 0)];
  if(r) masterPrintHTML(`<div class="print-page">${buildReportCardHTML(r)}</div>`, false);
});
$("masterMarkAllBtn").addEventListener("click", () => {
  const rows = masterRowsFor(masterMarkClass());
  if(rows.length) masterPrintHTML(rows.map(r => `<div class="print-page">${buildReportCardHTML(r)}</div>`).join(""), false);
});
$("masterTestiBtn").addEventListener("click", () => {
  $("testiStudent").value = $("masterTestiStudent").value; testiPrefill();
  const r = classFiveRows()[Number($("masterTestiStudent").value || 0)];
  if(r) masterPrintHTML(buildTestimonialHTML(r, $("testiSerial").value || "2601"), false);
});
$("masterTestiAllBtn").addEventListener("click", () => {
  const rows = classFiveRows(); let serial = Number($("testiSerial").value || 2601);
  masterPrintHTML(rows.map(r => { $("testiStudent").value = classFiveRows().indexOf(r); testiPrefill(); return buildTestimonialHTML(r, String(serial++)); }).join(""), false);
});
$("masterResultOnBtn").addEventListener("click", () => { try{ localStorage.setItem("sotota_result_override", "on"); }catch(e){} masterPublishText(); showPublishState(); });
$("masterResultOffBtn").addEventListener("click", () => { try{ localStorage.setItem("sotota_result_override", "off"); }catch(e){} masterPublishText(); showPublishState(); });
$("idClassSelect").addEventListener("change", idFillStudents);
$("idStudentSelect").addEventListener("change", idPrefill);
["idName","idFather","idMother","idDob","idAddress","idMobile","idSession"].forEach(id => $(id).addEventListener("input", idPreviewRender));
$("idPhoto").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0]; const r = idCurrentRow();
  if(!file || !r) return;
  idPhotoStatus("ছবি save হচ্ছে...");
  try{ const dataUrl = await compressPhoto(file); const ok = await idPhotoSave(idPhotoKey(r), dataUrl); idPreviewRender();
    idPhotoStatus(ok ? ("✅ " + englishOnly(r["name"]) + " (Roll " + r["roll"] + ")-এর ছবি save হয়ে গেছে। পরে ID card বানালেই ছবি নিজে আসবে। মোট save: " + Object.keys(masterPhotos).length + " জন।") : "⚠️ ছবি দেখাচ্ছে কিন্তু save হয়নি (জায়গা শেষ)। Backup Download করে রাখুন।");
  }catch(err){ idPhotoStatus("⚠️ ছবিটা পড়া যায়নি, অন্য ছবি দিন।"); }
  e.target.value = "";
});
$("idPhotoBackupBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(masterPhotos)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sotota-id-photos-backup.json"; a.click(); URL.revokeObjectURL(a.href);
});
$("idPhotoRestore").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0]; if(!file) return;
  try{ const data = JSON.parse(await file.text()); let n=0;
    for(const k of Object.keys(data)){ if(typeof data[k]==="string" && data[k].startsWith("data:image/")){ await idPhotoSave(k, data[k]); n++; } }
    idPreviewRender(); idPhotoStatus("✅ Backup থেকে " + n + " জনের ছবি restore হয়েছে। মোট save: " + Object.keys(masterPhotos).length + " জন।");
  }catch(err){ idPhotoStatus("⚠️ Backup file-টা ঠিক নাই।"); }
  e.target.value = "";
});
idPhotosLoad();
$("idPrintSingleBtn").addEventListener("click", () => {
  const r = idCurrentRow(); if(r) masterPrintHTML(`<div class="id-grid">${buildIdCardHTML(r, idFormVals())}</div>`, false);
});
$("idPrintAllBtn").addEventListener("click", () => {
  const rows = idRows(); const cur = idCurrentRow(); const vals = idFormVals();
  if(!rows.length){ idPhotoStatus("এই ক্লাসে এখনো ছাত্র নাই, ID card print হবে না।"); return; }
  masterPrintHTML(`<div class="id-grid">${rows.map(r => buildIdCardHTML(r, r === cur ? vals : { session: vals.session })).join("")}</div>`, false);
});
if(isAdminSession()){ $("masterLogin").classList.add("hidden"); $("masterControls").classList.remove("hidden"); }

// ---- Teacher ID Card ----
let teacherPhotoData = "";
function teacherListLoad(){ try{ return JSON.parse(localStorage.getItem("sotota_teachers") || "[]"); }catch(e){ return []; } }
function teacherListSave(list){ try{ localStorage.setItem("sotota_teachers", JSON.stringify(list)); return true; }catch(e){ return false; } }
function teacherFormVals(){ return { name:$("teacherName").value, designation:$("teacherDesignation").value, subject:$("teacherSubject").value, idNo:$("teacherIdNo").value, mobile:$("teacherMobile").value, address:$("teacherAddress").value, dob:$("teacherDob").value, joining:$("teacherJoining").value, blood:$("teacherBlood").value, session:$("teacherSession").value || "2027", photo:teacherPhotoData }; }
function buildTeacherIdCardHTML(t){
  t = t || {};
  return `<div class="id-card teacher-id-card">
    <div class="id-head"><div class="id-school">SOTOTA PRE-CADET SCHOOL</div><div class="id-addr">Nolin Bazar, Gopalpur, Tangail</div></div>
    <div class="id-strip"><span>Session: ${escHtml(t.session || "2027")}</span><span>Mobile: 01718-813251</span></div>
    <div class="id-photo-wrap"><div class="id-curve"></div><div class="id-photo">${t.photo ? `<img src="${t.photo}" alt="">` : `<span class="id-photo-empty">PHOTO</span>`}</div><img class="id-logo" src="logo-transparent.png" alt=""></div>
    <div class="teacher-badge">TEACHER</div>
    <div class="id-name">${escHtml((t.name || "TEACHER NAME").toUpperCase())}</div>
    <div class="teacher-designation">${escHtml(t.designation || "Assistant Teacher")}${t.subject ? " | " + escHtml(t.subject) : ""}</div>
    <div class="id-details teacher-details">
      <div><span>ID No</span><b>- ${escHtml(t.idNo || "")}</b></div>
      <div><span>Mobile</span><b>- ${escHtml(t.mobile || "")}</b></div>
      <div><span>Blood Group</span><b>- ${escHtml(t.blood || "")}</b></div>
      <div><span>Joining Date</span><b>- ${escHtml(t.joining || "")}</b></div>
      <div><span>Address</span><b>- ${escHtml(t.address || "")}</b></div>
    </div>
    <div class="id-foot"><div class="id-sign"><img src="sign-principal.png" alt=""><span>PRINCIPAL</span></div><div class="id-foot-bar"></div></div>
  </div>`;
}
function teacherPreviewRender(){ if($("teacherPreview")) $("teacherPreview").innerHTML = buildTeacherIdCardHTML(teacherFormVals()); }
function teacherSelectFill(keep){
  const list = teacherListLoad(); const sel = $("teacherSelect"); if(!sel) return;
  sel.innerHTML = `<option value="">-- New Teacher --</option>` + list.map((t,i) => `<option value="${i}">${escHtml(t.name || "Teacher " + (i+1))}${t.designation ? " - " + escHtml(t.designation) : ""}</option>`).join("");
  if(keep !== undefined && keep !== "") sel.value = String(keep);
}
function teacherFormClear(){
  ["teacherName","teacherSubject","teacherIdNo","teacherMobile","teacherAddress","teacherDob","teacherJoining","teacherBlood"].forEach(id => $(id).value = "");
  $("teacherDesignation").value = "Assistant Teacher"; $("teacherSession").value = "2027";
  teacherPhotoData = ""; $("teacherPhoto").value = ""; $("teacherSelect").value = "";
  teacherPreviewRender();
}
function teacherFormFill(t){
  $("teacherName").value = t.name || ""; $("teacherDesignation").value = t.designation || "Assistant Teacher";
  $("teacherSubject").value = t.subject || ""; $("teacherIdNo").value = t.idNo || "";
  $("teacherMobile").value = t.mobile || ""; $("teacherAddress").value = t.address || "";
  $("teacherDob").value = t.dob || ""; $("teacherJoining").value = t.joining || "";
  $("teacherBlood").value = t.blood || ""; $("teacherSession").value = t.session || "2027";
  teacherPhotoData = t.photo || ""; teacherPreviewRender();
}
if($("teacherSelect")){
  teacherSelectFill(); teacherPreviewRender();
  $("teacherSelect").addEventListener("change", () => {
    const v = $("teacherSelect").value;
    if(v === "") teacherFormClear();
    else { const t = teacherListLoad()[Number(v)]; if(t) teacherFormFill(t); }
  });
  ["teacherName","teacherDesignation","teacherSubject","teacherIdNo","teacherMobile","teacherAddress","teacherDob","teacherJoining","teacherBlood","teacherSession"].forEach(id => $(id).addEventListener("input", teacherPreviewRender));
  $("teacherPhoto").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = () => { teacherPhotoData = reader.result; teacherPreviewRender(); };
    reader.readAsDataURL(file);
  });
  $("teacherSaveBtn").addEventListener("click", () => {
    const vals = teacherFormVals();
    if(!vals.name.trim()){ $("teacherMsg").textContent = "Teacher-এর নাম দিন।"; return; }
    const list = teacherListLoad(); const v = $("teacherSelect").value;
    let idx;
    if(v !== "" && list[Number(v)]){ idx = Number(v); list[idx] = vals; }
    else { list.push(vals); idx = list.length - 1; }
    if(teacherListSave(list)){ teacherSelectFill(idx); $("teacherMsg").textContent = "Save হয়েছে: " + vals.name + " (মোট " + list.length + " জন)"; }
    else $("teacherMsg").textContent = "Save হয় নাই — ছবি বড় হতে পারে, ছোট ছবি দিয়ে আবার চেষ্টা করুন।";
  });
  $("teacherNewBtn").addEventListener("click", () => { teacherFormClear(); $("teacherMsg").textContent = "নতুন Teacher-এর তথ্য দিন।"; });
  $("teacherDeleteBtn").addEventListener("click", () => {
    const v = $("teacherSelect").value; const list = teacherListLoad();
    if(v === "" || !list[Number(v)]){ $("teacherMsg").textContent = "আগে saved Teacher select করুন।"; return; }
    const removed = list.splice(Number(v), 1)[0];
    teacherListSave(list); teacherSelectFill(); teacherFormClear();
    $("teacherMsg").textContent = "Delete হয়েছে: " + (removed.name || "");
  });
  $("teacherPrintSingleBtn").addEventListener("click", () => masterPrintHTML(`<div class="id-grid">${buildTeacherIdCardHTML(teacherFormVals())}</div>`, false));
  $("teacherPrintAllBtn").addEventListener("click", () => {
    const list = teacherListLoad();
    if(!list.length){ $("teacherMsg").textContent = "আগে Teacher save করুন, তারপর সবার print হবে।"; return; }
    masterPrintHTML(`<div class="id-grid">${list.map(t => buildTeacherIdCardHTML(t)).join("")}</div>`, false);
  });
}

// ============ Gate Scanner হাজিরা (#master) ============
// QR format: SOTOTA|<class>|<roll>  (ID card-এর নিচে ছাপা থাকে)
// হাজিরা এই ডিভাইসের IndexedDB-তে থাকে; ছাত্র তালিকা localStorage-এ cache
// থাকে বলে page একবার load হওয়ার পর নেট ছাড়াও scan চলবে।
const gateRecords = {}; // "YYYY-MM-DD|class|roll" -> {date,class,roll,name,time,ts,method}
let gateScannerObj = null;
let gateLastScan = { text:"", at:0 };

function gateToday(d){
  d = d || new Date();
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function gateTimeText(ts){
  const d = new Date(ts);
  let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return h + ":" + String(d.getMinutes()).padStart(2, "0") + " " + ap;
}
function gateStudents(){
  if(allRows && allRows.length) return promotedRows();
  try{
    const cached = JSON.parse(localStorage.getItem("sotota_gate_students") || "[]");
    if(!cached.length || cached.some(r => r["_promoted"])) return cached;
    // পুরনো (v147) cache: class promoted করে নেওয়া, roll আগেরটাই (নেট পেলেই ঠিক cache হবে)
    return cached.filter(r => PROMOTION_MAP[canonicalClass(r["class"])]).map(r => Object.assign({}, r, {
      "class": PROMOTION_MAP[canonicalClass(r["class"])],
      "_oldClass": canonicalClass(r["class"]), "_oldClassRaw": r["class"], "_oldRoll": r["roll"], "_promoted": true
    }));
  }catch(e){ return []; }
}
function gateCacheStudents(){
  if(!allRows || !allRows.length) return;
  try{
    const slim = promotedRows().map(r => ({
      "class": r["class"], "roll": r["roll"], "name": r["name"], "dob": r["dob"] || "",
      "father's name": r["father's name"] || "", "mother's name": r["mother's name"] || "",
      "_oldClass": r["_oldClass"], "_oldClassRaw": r["_oldClassRaw"], "_oldRoll": r["_oldRoll"], "_promoted": true
    }));
    localStorage.setItem("sotota_gate_students", JSON.stringify(slim));
  }catch(e){}
}
function gateFindStudent(cls, roll){
  const c = norm(cls), rl = String(roll || "").trim();
  return gateStudents().find(r => norm(r["class"]) === c && String(r["roll"]).trim() === rl) || null;
}
function gateParseQr(text){
  const raw = String(text || "").trim();
  const parts = raw.split("|").map(s => s.trim());
  if(parts.length >= 3 && parts[0].toUpperCase() === "SOTOTA" && parts[1] && parts[2]){
    return { cls: norm(parts[1]), roll: parts[2] };
  }
  return null;
}
function gateIsBirthday(dob, today){
  if(!dob || dob === "N/A") return false;
  today = today || new Date();
  const s = String(dob).trim();
  let day = 0, month = 0, m;
  if((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))){ day = +m[1]; month = +m[2]; }
  else if((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))){ month = +m[2]; day = +m[3]; }
  else return false;
  return day === today.getDate() && month === today.getMonth() + 1;
}
function gateSpeak(text){
  try{
    if(!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "bn-BD"; u.rate = 0.95;
    const v = speechSynthesis.getVoices().find(v => /^bn/i.test(v.lang));
    if(v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }catch(e){}
}
function gateDbOpen(){
  return new Promise((res, rej) => {
    const q = indexedDB.open("sotota_attendance", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("records");
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
}
async function gateRecordsLoad(){
  try{
    const db = await gateDbOpen();
    await new Promise((res, rej) => {
      const tx = db.transaction("records", "readonly");
      const st = tx.objectStore("records");
      const keys = st.getAllKeys(), vals = st.getAll();
      tx.oncomplete = () => { keys.result.forEach((k, i) => gateRecords[k] = vals.result[i]); res(); };
      tx.onerror = () => rej(tx.error);
    });
  }catch(e){
    try{ Object.assign(gateRecords, JSON.parse(localStorage.getItem("sotota_attendance") || "{}")); }catch(_){}
  }
  gateReportRender();
  gateSyncStatusRender();
  gateSyncTry(); // page load-এই জমা হাজিরা পাঠানোর চেষ্টা
}
async function gateRecordSave(key, rec){
  gateRecords[key] = rec;
  try{
    const db = await gateDbOpen();
    await new Promise((res, rej) => {
      const tx = db.transaction("records", "readwrite");
      tx.objectStore("records").put(rec, key);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    return true;
  }catch(e){
    try{ localStorage.setItem("sotota_attendance", JSON.stringify(gateRecords)); return true; }catch(_){ return false; }
  }
}
function gateShowResult(r, rec, state){
  const box = $("gateResult"); if(!box) return;
  const photo = idPhotoFor(r);
  const birthday = gateIsBirthday(r["dob"]);
  box.className = "gate-result" + (state === "dup" ? " dup" : "");
  box.innerHTML =
    (photo ? `<img class="gate-photo" src="${photo}" alt="">` : `<div class="gate-photo-empty">PHOTO</div>`) +
    `<div class="gate-name">${escHtml(r["name"])}</div>` +
    `<div class="gate-meta">${escHtml(classDisplay(r["class"]))} · রোল ${digits(r["roll"])}</div>` +
    `<div class="gate-time">🕐 ${digits(gateTimeText(rec.ts))}</div>` +
    (state === "dup"
      ? `<div class="gate-note">⚠️ আজ আগেই হাজিরা হয়ে গেছে (${digits(gateTimeText(rec.ts))})</div>`
      : `<div class="gate-note">✅ হাজিরা হয়ে গেছে। ধন্যবাদ!</div>`) +
    (birthday ? `<div class="gate-note">🎂 শুভ জন্মদিন!</div>` : "") +
    gateMissingButtonsHTML(rec);
  box.classList.remove("hidden");
}
// ড্রেস/জুতা/প্যান্ট/মোজা না থাকলে গোল দাগ ⭕
const GATE_MISSING_ITEMS = ["ড্রেস", "জুতা", "প্যান্ট", "মোজা"];
function gateMissingButtonsHTML(rec){
  const missing = rec.missing || [];
  return `<div class="gate-missing-title">কিছু না থাকলে tap করুন (গোল দাগ হবে ⭕):</div>` +
    `<div class="gate-missing-btns">` +
    GATE_MISSING_ITEMS.map(item =>
      `<button type="button" class="gate-missing-btn${missing.includes(item) ? " active" : ""}" data-gate-missing="${item}" data-gate-key="${rec.date}|${rec["class"]}|${rec.roll}">${item} নাই</button>`
    ).join("") + `</div>` +
    (missing.length ? `<div class="gate-note gol-dag-note">⭕ গোল দাগ: ${escHtml(missing.join(", "))} নাই</div>` : "");
}
async function gateToggleMissing(key, item){
  const rec = gateRecords[key];
  if(!rec) return;
  rec.missing = rec.missing || [];
  const i = rec.missing.indexOf(item);
  if(i >= 0) rec.missing.splice(i, 1); else rec.missing.push(item);
  rec.synced = false; // বদলটা আবার Google Sheet-এ যাবে
  await gateRecordSave(key, rec);
  const r = gateFindStudent(rec["class"], rec.roll) || { name: rec.name, "class": rec["class"], roll: rec.roll };
  gateShowResult(r, rec, "ok");
  gateReportRender();
  gateSyncStatusRender();
  gateSyncTry();
}
function gateShowError(msg){
  const box = $("gateResult"); if(!box) return;
  box.className = "gate-result err";
  box.innerHTML = `<div class="gate-note">⚠️ ${escHtml(msg)}</div>`;
  box.classList.remove("hidden");
}
async function gateMarkPresent(cls, roll, method){
  const r = gateFindStudent(cls, roll);
  if(!r){ gateShowError("এই ছাত্র পাওয়া যায়নি (Class: " + cls + ", Roll: " + roll + ")। কার্ডটা ঠিক আছে কিনা দেখুন।"); gateSpeak("দুঃখিত, ছাত্র পাওয়া যায়নি"); return null; }
  const now = new Date();
  const date = gateToday(now);
  const key = date + "|" + norm(r["class"]) + "|" + String(r["roll"]).trim();
  const nameBn = String(r["name"] || "").replace(/[A-Za-z()]/g, " ").replace(/\s+/g, " ").trim();
  const speakName = nameBn || englishOnly(r["name"]);
  if(gateRecords[key]){
    gateShowResult(r, gateRecords[key], "dup");
    gateSpeak("আজ আগেই হাজিরা হয়ে গেছে, " + speakName);
    gateSyncStatusRender();
    await gateSyncTry(); // আগেরটা Sheet-এ না গিয়ে থাকলে manual/scan আবার দিলেই পাঠাবে
    return { rec: gateRecords[key], duplicate: true };
  }
  const rec = { date, "class": norm(r["class"]), roll: String(r["roll"]).trim(), name: r["name"], time: gateTimeText(now.getTime()), ts: now.getTime(), method: method || "qr", synced: false, missing: [] };
  const ok = await gateRecordSave(key, rec);
  gateShowResult(r, rec, "ok");
  if(!ok) $("gateMsg").textContent = "⚠️ হাজিরা দেখাচ্ছে কিন্তু save হয়নি (জায়গা শেষ)। Backup Download করে রাখুন।";
  gateSpeak((gateIsBirthday(r["dob"], now) ? "শুভ জন্মদিন, " : "ধন্যবাদ, ") + speakName);
  gateReportRender();
  gateSyncStatusRender();
  await gateSyncTry(); // manual হোক বা QR, নেট থাকলে সাথে সাথে Google Sheet-এ যাবে
  return { rec, duplicate: false };
}
async function gateHandleScan(text){
  const now = Date.now();
  if(text === gateLastScan.text && now - gateLastScan.at < 4000) return; // একই কার্ড বারবার পড়া আটকানো
  gateLastScan = { text, at: now };
  const parsed = gateParseQr(text);
  if(!parsed){ gateShowError("এই QR-টা স্কুলের ID card-এর না।"); return; }
  await gateMarkPresent(parsed.cls, parsed.roll, "qr");
}
async function gateScannerStart(){
  const msg = $("gateMsg");
  if(typeof Html5Qrcode === "undefined"){
    msg.textContent = "⚠️ Scanner load হয়নি (নেট লাগতে পারে)। নিচে হাতে Class + Roll দিয়ে হাজিরা দিন।";
    return;
  }
  try{
    $("gateScanner").classList.remove("hidden");
    gateScannerObj = new Html5Qrcode("gateScanner");
    await gateScannerObj.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      decoded => { gateHandleScan(decoded); },
      () => {}
    );
    $("gateStartBtn").classList.add("hidden");
    $("gateStopBtn").classList.remove("hidden");
    msg.textContent = "📷 ক্যামেরা চালু আছে — ID card-এর QR ধরুন।";
  }catch(e){
    $("gateScanner").classList.add("hidden");
    msg.textContent = "⚠️ ক্যামেরা চালু হয়নি। ক্যামেরার অনুমতি দিন, না হলে নিচে হাতে Class + Roll দিয়ে হাজিরা দিন।";
  }
}
async function gateScannerStop(){
  try{ if(gateScannerObj) await gateScannerObj.stop(); }catch(e){}
  gateScannerObj = null;
  $("gateScanner").classList.add("hidden");
  $("gateStartBtn").classList.remove("hidden");
  $("gateStopBtn").classList.add("hidden");
  $("gateMsg").textContent = "স্ক্যানার বন্ধ আছে।";
}

// ---- Google Sheet sync (Apps Script web app) ----
// config.js-এর GATE_SYNC_URL-এ Apps Script-এর URL বসালে sync চালু হবে।
// নেট না থাকলে হাজিরা IndexedDB queue-তে থাকে (synced:false), নেট পেলেই যায়।
let gateSyncing = false;
let gateSyncLastError = "";
function gateSyncUrl(){ return (typeof GATE_SYNC_URL !== "undefined" && GATE_SYNC_URL) ? String(GATE_SYNC_URL).trim() : ""; }
function gatePendingKeys(){ return Object.keys(gateRecords).filter(k => gateRecords[k] && !gateRecords[k].synced); }
function gateSyncStatusRender(){
  const pending = gatePendingKeys().length;
  const online = navigator.onLine !== false;
  let text;
  if(!gateSyncUrl()) text = "☁️ Sync URL এখনো বসানো নাই — হাজিরা ফোনেই জমা হচ্ছে" + (pending ? " (অপেক্ষা করতেছে " + digits(pending) + "টা)" : "") + "।";
  else if(gateSyncing) text = "🔄 Online-এ পাঠানো হচ্ছে...";
  else if(!online) text = "📴 নেট নাই — হাজিরা ফোনে জমা হচ্ছে" + (pending ? ", অপেক্ষা করতেছে " + digits(pending) + "টা" : "") + "। নেট পেলেই নিজে যাবে।";
  else if(pending) text = "⏳ অপেক্ষা করতেছে " + digits(pending) + "টা" + (gateSyncLastError ? " (" + gateSyncLastError + ")" : "") + " — নেট পেলেই যাবে।";
  else text = "✅ সব হাজিরা online-এ গেছে।";
  ["gateSyncStatus", "masterSyncPill"].forEach(id => { const el = $(id); if(el) el.textContent = (id === "masterSyncPill" ? "হাজিরা sync: " : "Sync অবস্থা: ") + text; });
}
async function gateSyncTry(){
  gateSyncStatusRender();
  if(gateSyncing || !gateSyncUrl() || navigator.onLine === false) return false;
  const keys = gatePendingKeys();
  if(!keys.length) return true;
  gateSyncing = true; gateSyncStatusRender();
  try{
    const records = keys.map(k => { const r = gateRecords[k]; return { date: r.date, "class": r["class"], roll: r.roll, name: r.name, time: r.time, missing: (r.missing || []).join(", ") }; });
    // text/plain = simple request, CORS preflight লাগে না (Apps Script-এর জন্য)
    const res = await fetch(gateSyncUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ records }) });
    if(!res.ok) throw new Error("HTTP " + res.status);
    let data = null;
    try{ data = await res.json(); }catch(e){}
    if(data && data.ok === false) throw new Error(data.error || "Sheet থেকে ok আসেনি");
    for(const k of keys){ gateRecords[k].synced = true; gateRecords[k].syncedAt = Date.now(); await gateRecordSave(k, gateRecords[k]); }
    gateSyncLastError = "";
    gateSyncing = false; gateSyncStatusRender();
    return true;
  }catch(e){
    gateSyncLastError = "পাঠানো যায়নি, আবার চেষ্টা হবে";
    gateSyncing = false; gateSyncStatusRender();
    return false;
  }
}
window.addEventListener("online", () => { gateSyncStatusRender(); gateSyncTry(); });
window.addEventListener("offline", gateSyncStatusRender);

function gateReportData(date){
  const students = gateStudents();
  return PROMOTED_CLASSES.map(cls => {
    const rows = students.filter(r => norm(r["class"]) === cls);
    const present = rows
      .map(r => gateRecords[date + "|" + cls + "|" + String(r["roll"]).trim()])
      .filter(Boolean)
      .sort((a, b) => a.ts - b.ts);
    return { cls, total: rows.length, present, absent: rows.length - present.length };
  });
}
function gateReportRender(){
  const box = $("gateReport"); if(!box) return;
  const date = ($("gateDateInput") && $("gateDateInput").value) || gateToday();
  const data = gateReportData(date);
  if(!data.length){ box.innerHTML = "<p class='status-msg'>ছাত্র তালিকা এখনো load হয়নি।</p>"; return; }
  const totalPresent = data.reduce((s, d) => s + d.present.length, 0);
  const totalStudents = data.reduce((s, d) => s + d.total, 0);
  box.innerHTML = `<p class="status-msg"><b>${digits(date)}</b> · উপস্থিত ${digits(totalPresent)} / ${digits(totalStudents)} জন</p>` +
    data.map(d => `<div class="gate-report-class"><h3>${escHtml(classDisplay(d.cls))} — উপস্থিত ${digits(d.present.length)} জন, অনুপস্থিত ${digits(d.absent)} জন (মোট ${digits(d.total)})</h3>` +
      (d.present.length
        ? `<div class="table-scroll"><table class="office-table"><thead><tr><th>রোল</th><th>নাম</th><th>সময়</th></tr></thead><tbody>` +
          d.present.map(rec => {
            const missing = rec.missing || [];
            const key = date + "|" + d.cls + "|" + rec.roll;
            return `<tr><td>${digits(rec.roll)}</td><td>${missing.length ? `<span class="gol-dag">⭕</span> ` : ""}${escHtml(rec.name)}${missing.length ? `<br><small class="gol-dag-note">${escHtml(missing.join(", "))} নাই</small>` : ""}</td><td>${digits(rec.time)}${date === gateToday() ? ` <button type="button" class="gate-edit-btn" data-gate-edit="${key}" title="ড্রেস/জুতা/প্যান্ট/মোজা ঠিক করুন">✏️</button>` : ""}</td></tr>`;
          }).join("") +
          `</tbody></table></div>`
        : `<p class="status-msg">এই তারিখে কেউ হাজিরা দেয়নি।</p>`) +
      `</div>`).join("");
}
function gateCsvDownload(){
  const date = ($("gateDateInput") && $("gateDateInput").value) || gateToday();
  const students = gateStudents();
  const lines = [["Date", "Class", "Roll", "Name", "Status", "Time", "Gol Dag", "Missing"]];
  students.slice()
    .sort((a, b) => PROMOTED_CLASSES.indexOf(norm(a["class"])) - PROMOTED_CLASSES.indexOf(norm(b["class"])) || (parseInt(a["roll"]) || 999) - (parseInt(b["roll"]) || 999))
    .forEach(r => {
      const rec = gateRecords[date + "|" + norm(r["class"]) + "|" + String(r["roll"]).trim()];
      const missing = (rec && rec.missing) || [];
      lines.push([date, idClassLabel(r["class"]), r["roll"], r["name"], rec ? "Present" : "Absent", rec ? rec.time : "", missing.length ? "⭕" : "", missing.join(", ")]);
    });
  const csv = "﻿" + lines.map(row => row.map(v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "sotota-hajira-" + date + ".csv"; a.click();
  URL.revokeObjectURL(a.href);
}
if($("gateStartBtn")){
  $("gateDateInput").value = gateToday();
  populatePromotedClasses($("gateClassSelect"));
  gateRecordsLoad();
  gateSyncStatusRender();
  if($("gateResult")) $("gateResult").addEventListener("click", e => {
    const btn = e.target.closest("[data-gate-missing]");
    if(btn) gateToggleMissing(btn.getAttribute("data-gate-key"), btn.getAttribute("data-gate-missing"));
  });
  if($("gateReport")) $("gateReport").addEventListener("click", e => {
    const btn = e.target.closest("[data-gate-edit]");
    if(!btn) return;
    const rec = gateRecords[btn.getAttribute("data-gate-edit")];
    if(!rec) return;
    const r = gateFindStudent(rec["class"], rec.roll) || { name: rec.name, "class": rec["class"], roll: rec.roll };
    gateShowResult(r, rec, "ok");
    $("gateResult").scrollIntoView({ behavior:"smooth", block:"center" });
  });
  if($("gateSyncBtn")) $("gateSyncBtn").addEventListener("click", async () => { const ok = await gateSyncTry(); if(!gateSyncUrl()) $("gateMsg").textContent = "⚠️ Sync URL এখনো বসানো নাই (config.js-এর GATE_SYNC_URL)। হাজিরা ফোনে জমা আছে।"; else if(ok && !gatePendingKeys().length) $("gateMsg").textContent = "✅ সব হাজিরা online-এ গেছে।"; });
  $("gateStartBtn").addEventListener("click", gateScannerStart);
  $("gateStopBtn").addEventListener("click", gateScannerStop);
  $("gateManualBtn").addEventListener("click", async () => {
    const cls = $("gateClassSelect").value, roll = $("gateRollInput").value.trim();
    if(!cls || !roll){ gateShowError("Class আর Roll দিন।"); return; }
    const out = await gateMarkPresent(cls, roll, "manual");
    if(out && !out.duplicate) $("gateRollInput").value = "";
    if(out) $("gateMsg").textContent = out.rec.synced ? "✅ হাজিরা Google Sheet-এ উঠে গেছে।" : "⏳ হাজিরা জমা আছে, নেট পেলেই Google Sheet-এ যাবে।";
  });
  $("gateRollInput").addEventListener("keydown", e => { if(e.key === "Enter") $("gateManualBtn").click(); });
  $("gateReportBtn").addEventListener("click", gateReportRender);
  $("gateDateInput").addEventListener("change", gateReportRender);
  $("gateCsvBtn").addEventListener("click", gateCsvDownload);
  $("gateBackupBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(gateRecords)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "sotota-hajira-backup.json"; a.click();
    URL.revokeObjectURL(a.href);
    $("gateBackupMsg").textContent = "Backup download হয়েছে: মোট " + Object.keys(gateRecords).length + "টা হাজিরা।";
  });
  $("gateRestoreInput").addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0]; if(!file) return;
    try{
      const data = JSON.parse(await file.text()); let n = 0;
      for(const k of Object.keys(data)){
        const rec = data[k];
        if(rec && rec.date && rec["class"] && rec.roll && !gateRecords[k]){ await gateRecordSave(k, rec); n++; }
      }
      gateReportRender(); gateSyncStatusRender(); gateSyncTry();
      $("gateBackupMsg").textContent = "✅ Backup থেকে " + n + "টা নতুন হাজিরা যোগ হয়েছে। মোট: " + Object.keys(gateRecords).length + "টা।";
    }catch(err){ $("gateBackupMsg").textContent = "⚠️ Backup file-টা ঠিক নাই।"; }
    e.target.value = "";
  });
}
