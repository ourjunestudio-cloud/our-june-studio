import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, setDoc } from "firebase/firestore";

const pad2 = (n) => String(n).padStart(2, "0");

const formatDateDMY = (input) => {
  if (!input) return "";
  if (input instanceof Date && !isNaN(input)) {
    return `${pad2(input.getDate())}/${pad2(input.getMonth() + 1)}/${input.getFullYear()}`;
  }
  const str = String(input).trim();
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return `${pad2(isoMatch[3])}/${pad2(isoMatch[2])}/${isoMatch[1]}`;
  }
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return `${pad2(dmyMatch[1])}/${pad2(dmyMatch[2])}/${dmyMatch[3]}`;
  }
  const parsed = new Date(str);
  if (!isNaN(parsed)) {
    return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
  }
  return str;
};

const formatDateTimeDMY = (input) => {
  if (!input) return "";
  if (input instanceof Date && !isNaN(input)) {
    return `${pad2(input.getHours())}:${pad2(input.getMinutes())} ${pad2(input.getDate())}/${pad2(input.getMonth() + 1)}/${input.getFullYear()}`;
  }
  const str = String(input).trim();
  const hmDmMatch = str.match(/^(\d{1,2}:\d{2})\s+(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?$/);
  if (hmDmMatch) {
    let year = hmDmMatch[4];
    if (!year) year = String(new Date().getFullYear());
    else if (year.length === 2) year = "20" + year;
    return `${hmDmMatch[1]} ${pad2(hmDmMatch[2])}/${pad2(hmDmMatch[3])}/${year}`;
  }
  const parsed = new Date(str);
  if (!isNaN(parsed)) {
    return `${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())} ${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
  }
  return formatDateDMY(str);
};


const firebaseConfig = {
  apiKey: "AIzaSyDnFRaxtiIjchf8OSkLW566DeIlCmPoML0",
  authDomain: "ourjunestudio-95727.firebaseapp.com",
  projectId: "ourjunestudio-95727",
  storageBucket: "ourjunestudio-95727.firebasestorage.app",
  messagingSenderId: "233758306433",
  appId: "1:233758306433:web:ebd17a24e2dc87e8521d80",
  measurementId: "G-J3TW4NP7TG"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const GOOGLE_CLIENT_ID = "83206256640-mdhtk892f3vimvegdfm2jgm63ebp0a1r.apps.googleusercontent.com";
const SCOPES = "https://www.googleapis.com/auth/calendar.events";

const getLunarInfoVN = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const [yy, mm, dd] = parts;

  const INT = (d) => Math.floor(d);
  const jdFromDate = (d, m, y) => {
    const a = INT((14 - m) / 12);
    const y1 = y + 4800 - a;
    const m1 = m + 12 * a - 3;
    let jd = d + INT((153 * m1 + 2) / 5) + 365 * y1 + INT(y1 / 4) - INT(y1 / 100) + INT(y1 / 400) - 32045;
    if (jd < 2299161) {
      jd = d + INT((153 * m1 + 2) / 5) + 365 * y1 + INT(y1 / 4) - 32083;
    }
    return jd;
  };
  const getNewMoonDay = (k, timeZone) => {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const dr = Math.PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (Mpr + 2 * M));
    let deltat;
    if (T < -11) {
      deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
      deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    const JdNew = Jd1 + C1 - deltat;
    return INT(JdNew + 0.5 + timeZone / 24);
  };
  const getSunLongitude = (dayNumber, timeZone) => {
    const T = (dayNumber - 2415021.076998695 - timeZone / 24) / 36525;
    const T2 = T * T;
    const dr = Math.PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L = L - Math.PI * 2 * INT(L / (Math.PI * 2));
    return INT(L / Math.PI * 6);
  };
  const getLunarMonth11 = (yy, timeZone) => {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = INT(off / 29.530588853);
    let nm = getNewMoonDay(k, timeZone);
    const sunLong = getSunLongitude(nm, timeZone);
    if (sunLong >= 9) nm = getNewMoonDay(k - 1, timeZone);
    return nm;
  };
  const getLeapMonthOffset = (a11, timeZone) => {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0;
    let i = 1;
    let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do {
      last = arc;
      i++;
      arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    } while (arc !== last && i < 14);
    return i - 1;
  };

  const tz = 7;
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, tz);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
  let a11 = getLunarMonth11(yy, tz);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, tz);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, tz);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, tz);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) lunarLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth = lunarMonth - 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  return { lunarDay, lunarMonth, lunarLeap };
};

const formatLunarCompactLabel = (dateStr) => {
  const info = getLunarInfoVN(dateStr);
  if (!info) return '';
  if (info.lunarDay === 1) {
    return `1/${info.lunarMonth}${info.lunarLeap ? 'N' : ''}`;
  }
  return `${info.lunarDay}`;
};

const getVietnamTodayStr = () => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(new Date());
};
const parseYearMonth = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-');
  if (parts.length < 2) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!year || !month) return null;
  return { year, month };
};
const sanitizeTelHref = (phoneStr) => {
  if (!phoneStr) return '';
  return String(phoneStr).replace(/[^0-9+]/g, '');
};
const splitTimeRange = (timeRangeStr) => {
  if (!timeRangeStr || typeof timeRangeStr !== 'string') {
    return { startTime: '', endTime: '' };
  }
  const parts = timeRangeStr.split('-').map(s => s.trim()).filter(Boolean);
  return {
    startTime: parts[0] || '',
    endTime: parts[1] || ''
  };
};
const formatTimeRange = (startTime, endTime) => {
  const s = (startTime || '').trim();
  const e = (endTime || '').trim();
  if (s && e) return `${s} - ${e}`;
  return s || e || '';
};
const getLeadPackageBadgeClass = (interestedPackage) => {
  const normalized = (interestedPackage || '').trim().toLowerCase();
  if (!normalized) {
    return 'bg-[#f2ede6] border-[#dcd2c4] text-[#4a4036]';
  }
  if (normalized.includes('makeup') || normalized.includes('make up')) {
    return 'bg-rose-50 border-rose-200 text-rose-900';
  }
  return 'bg-emerald-50 border-emerald-200 text-emerald-900';
};
const compareLeadsByExpectedShootTime = (a, b) => {
  const dateA = (a.expectedDate || '').trim();
  const dateB = (b.expectedDate || '').trim();
  if (dateA && !dateB) return -1;
  if (!dateA && dateB) return 1;
  if (!dateA && !dateB) {
    return Number(b.createdAt || 0) - Number(a.createdAt || 0);
  }
  const dateCmp = dateA.localeCompare(dateB);
  if (dateCmp !== 0) return dateCmp;
  const startA = splitTimeRange(a.expectedTime || '').startTime;
  const startB = splitTimeRange(b.expectedTime || '').startTime;
  if (startA && !startB) return -1;
  if (!startA && startB) return 1;
  if (startA && startB) {
    const timeCmp = startA.localeCompare(startB);
    if (timeCmp !== 0) return timeCmp;
  }
  const endDateA = (a.expectedEndDate || dateA).trim();
  const endDateB = (b.expectedEndDate || dateB).trim();
  const endDateCmp = endDateA.localeCompare(endDateB);
  if (endDateCmp !== 0) return endDateCmp;
  return Number(b.createdAt || 0) - Number(a.createdAt || 0);
};
const Icons = {
  Sun: (props) => (
    <svg className={props.className || "w-4 h-4"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  Moon: (props) => (
    <svg className={props.className || "w-4 h-4"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  ),
  Calendar: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Users: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  TrendingUp: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  ),
  Bell: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  Plus: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
    </svg>
  ),
  Edit: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  ),
  Trash2: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  ChevronLeft: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  ),
  ChevronRight: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  ),
  Download: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  ),
  Search: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  ),
  Clock: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  X: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  UserCheck: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  Phone: (props) => (
    <svg className={props.className || "w-4 h-4"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  )
};
const PACKAGES = [
  'Ngày nghỉ',
  'Đợi khách',
  'Gặp khách',
  'Tiệc cưới',
  'Đính hôn',
  'Psc',
  'Tiệc thân mật',
  'Prewedding',
  'Photoshoot',
  'Makeup',
  'Freelance'
];
const PAYMENT_STATUSES = ['Chưa cọc', 'Đã cọc', 'Đã thanh toán'];
const normalizePackageName = (pkg) => {
  if (!pkg) return pkg;
  if (pkg === 'Có khách hỏi') return 'Đợi khách';
  if (pkg === 'Thử váy và trao đổi với khách') return 'Gặp khách';
  if (pkg === 'Tiệc báo hỷ') return 'Tiệc cưới';
  if (pkg === 'Thành hôn') return 'Psc';
  return pkg;
};
const isNonCommercialPackage = (pkgType) => pkgType === 'Gặp khách' || pkgType === 'Đợi khách' || pkgType === 'Ngày nghỉ';
const computeTotalRevenueFromParts = (pkgType, baseAmount, revenuesArr) => {
  if (isNonCommercialPackage(pkgType)) return 0;
  const otherSum = (Array.isArray(revenuesArr) ? revenuesArr : []).reduce(
    (sum, item) => sum + Number(item?.amount || 0),
    0
  );
  return Number(baseAmount || 0) + otherSum;
};
const sanitizeForFirestore = (obj) => JSON.parse(JSON.stringify(obj));

const QUOTE_2027_SWITCH_AT = Date.parse("01/01/2027T00:00:00+07:00");
const resolveViewerPdfUrl = (targetUrl) => {
  if (!targetUrl) return targetUrl;
  if (
    targetUrl.includes("/baogia/introduction-en.html") ||
    targetUrl.includes("/baogia/introduction-en.pdf") ||
    targetUrl.includes("/baogia/Our-June-Selected-Photographs-EN.pdf")
  ) {
    return "/baogia/Our-June-Selected-Photographs-EN.pdf";
  }
  return targetUrl;
};

const resolveQuoteUrl = (currentUrl, url2027) => {
  if (!url2027) return currentUrl;
  return Date.now() >= QUOTE_2027_SWITCH_AT ? url2027 : currentUrl;
};

const QUICK_QUOTES_VI = [
{
    id: "loi-ngo",
    label: "Lời ngỏ",
    url: "/baogia/loi-ngo.html",
    intro: "Gửi bạn đôi lời giới thiệu và chia sẻ từ tụi mình, trước khi xem các gói chi tiết nhé:"
  },
  {
    id: "ngay-cuoi",
    label: "1. Ngày cưới",
    url: "/baogia/ngay-cuoi.html",
    url2027: "/baogia/2027/ngay-cuoi.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết gói Chụp & Quay Ngày cưới của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "dinh-hon",
    label: "2. Lễ Đính hôn",
    url: "/baogia/dinh-hon.html",
    url2027: "/baogia/2027/dinh-hon.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết gói Chụp & Quay Lễ Đính hôn của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "tiec-bao-hy",
    label: "3. Tiệc báo hỷ",
    url: "/baogia/tiec-bao-hy.html",
    url2027: "/baogia/2027/tiec-bao-hy.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết gói Chụp & Quay Tiệc báo hỷ của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "intimate-wedding",
    label: "4. Intimate Wedding",
    url: "/baogia/intimate-wedding.html",
    url2027: "/baogia/2027/intimate-wedding.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết gói Intimate Wedding của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "pre-wedding",
    label: "5. Pre-Wedding",
    url: "/baogia/pre-wedding.html",
    url2027: "/baogia/2027/pre-wedding.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết các gói chụp Pre-Wedding của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "moments-stories",
    label: "6. Moments & Stories",
    url: "/baogia/moments-stories.html",
    url2027: "/baogia/2027/moments-stories.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết các gói chụp Moments & Stories của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  },
  {
    id: "makeup",
    label: "7. Makeup & Tóc",
    url: "/baogia/makeup.html",
    url2027: "/baogia/2027/makeup.pdf",
    intro: "Gửi bạn bảng thông tin chi tiết dịch vụ Makeup & Làm tóc của Our june nhé. Bạn tham khảo qua rồi nhắn tụi mình tư vấn kỹ hơn nha:"
  }
];

const QUICK_QUOTES_EN = [
{
    id: "intro-en",
    label: "Introduction",
    url: "/baogia/introduction-en.html",
    intro: "Here is a brief introduction and note from us before you explore the detailed packages:"
  },
  {
    id: "wedding-day-en",
    label: "1. Wedding Day",
    url: "/baogia/wedding-day-en.html",
    url2027: "/baogia/2027/wedding-day-en.pdf",
    intro: "Here are the detailed Wedding Day package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "engagement-en",
    label: "2. Engagement",
    url: "/baogia/engagement-en.html",
    url2027: "/baogia/2027/engagement-en.pdf",
    intro: "Here are the detailed Engagement package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "reception-party-en",
    label: "3. Reception Party",
    url: "/baogia/reception-party-en.html",
    url2027: "/baogia/2027/reception-party-en.pdf",
    intro: "Here are the detailed Reception Party package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "intimate-wedding-en",
    label: "4. Intimate Wedding",
    url: "/baogia/intimate-wedding-en.html",
    url2027: "/baogia/2027/intimate-wedding-en.pdf",
    intro: "Here are the detailed Intimate Wedding package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "pre-wedding-en",
    label: "5. Pre-Wedding",
    url: "/baogia/pre-wedding-en.html",
    url2027: "/baogia/2027/pre-wedding-en.pdf",
    intro: "Here are the detailed Pre-Wedding package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "moments-stories-en",
    label: "6. Moments & Stories",
    url: "/baogia/moments-stories-en.html",
    url2027: "/baogia/2027/moments-stories-en.pdf",
    intro: "Here are the detailed Moments & Stories package details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  },
  {
    id: "makeup-en",
    label: "7. Makeup & Hair",
    url: "/baogia/makeup-en.html",
    url2027: "/baogia/2027/makeup-en.pdf",
    intro: "Here are the detailed Makeup & Hair service details from Our june. Feel free to take a look and let us know if you'd like us to share more:"
  }
];

function PdfPagesViewer({ pdfUrl, title, onBack, onClose }) {
  const viewerPdfUrl = resolveViewerPdfUrl(pdfUrl);
  const containerRef = React.useRef(null);
  const [status, setStatus] = React.useState("loading");

  React.useEffect(() => {
    let cancelled = false;

    async function loadPdfjs() {
      if (window.pdfjsLib) return window.pdfjsLib;
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
        script.async = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
      return window.pdfjsLib;
    }

    async function renderAllPages() {
      try {
        setStatus("loading");
        const pdfjsLib = await loadPdfjs();
        if (cancelled) return;
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

        const loadingTask = pdfjsLib.getDocument(viewerPdfUrl);
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        const host = containerRef.current;
        if (!host) return;
        host.innerHTML = "";

        const isDesktop = window.innerWidth >= 768;
        const maxReadableWidth = isDesktop ? 540 : host.clientWidth - 24;
        const hostWidth = Math.max(Math.min(host.clientWidth - 24, maxReadableWidth), 280);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const unscaledViewport = page.getViewport({ scale: 1 });
          const scale = (hostWidth / unscaledViewport.width) * dpr;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = hostWidth + "px";
          canvas.style.height = "auto";
          canvas.style.display = "block";
          canvas.style.margin = "0 auto 18px auto";
          canvas.style.maxWidth = "100%";
          canvas.style.borderRadius = "10px";
          canvas.style.backgroundColor = "#ffffff";
          canvas.style.boxShadow = "0 8px 24px rgba(0,0,0,0.25)";

          await page.render({ canvasContext: ctx, viewport }).promise;
          if (!cancelled) {
            host.appendChild(canvas);
          }
        }

        if (!cancelled) {
          setStatus("ready");
        }
      } catch (e) {
        console.error("Lỗi hiển thị PDF:", e);
        if (!cancelled) {
          setStatus("error");
        }
      }
    }

    renderAllPages();
    return () => {
      cancelled = true;
    };
  }, [viewerPdfUrl]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        backgroundColor: "#141312",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "10px 12px",
          backgroundColor: "#1c1a18",
          borderBottom: "1px solid #2e2a26",
          color: "#f5f2ec",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            padding: "7px 11px",
            borderRadius: "8px",
            border: "1px solid #3a3530",
            backgroundColor: "#2a2724",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          ← Quay lại
        </button>

        <div
          style={{
            flex: 1,
            fontSize: "13px",
            fontWeight: 600,
            color: "#f5f2ec",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            textAlign: "center",
          }}
        >
          {title}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <a
            href={resolveViewerPdfUrl(pdfUrl)}
            download
            style={{
              padding: "7px 9px",
              borderRadius: "8px",
              border: "1px solid #3a3530",
              backgroundColor: "#25221f",
              color: "#f5f2ec",
              fontSize: "11px",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Tải PDF
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Thoát hẳn"
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              border: "1px solid #3a3530",
              backgroundColor: "#f7f4ef",
              color: "#1c1815",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>
      </div>

      <div
        data-pdf-viewer-scroll="true"
        style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch",
          padding: "12px",
        }}
      >
        {status === "loading" && (
          <div style={{ textAlign: "center", color: "#d8cfc3", padding: "24px", fontSize: "13px" }}>
            Đang tải đầy đủ các trang báo giá...
          </div>
        )}
        {status === "error" && (
          <div style={{ textAlign: "center", padding: "24px", color: "#f5f2ec" }}>
            <div style={{ marginBottom: "12px", fontSize: "13px" }}>
              Không tải được khung xem trên trình duyệt này.
            </div>
            <a
              href={resolveViewerPdfUrl(pdfUrl)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                padding: "8px 14px",
                borderRadius: "8px",
                backgroundColor: "#f7f4ef",
                color: "#1c1815",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Mở file PDF trực tiếp
            </a>
          
              <div style={{ marginTop: "12px", width: "100%", height: "72vh", borderRadius: "8px", overflow: "hidden", border: "1px solid #3a3530" }}>
                <iframe data-testid="fallback-pdf-iframe" src={viewerPdfUrl} title={title} style={{ width: "100%", height: "100%", border: "none" }} />
              </div>
          </div>)}
        <div ref={containerRef} />
      </div>
    </div>
  );
}

function QuickQuoteModal({ open, onClose, darkMode }) {
  const [copiedKey, setCopiedKey] = React.useState(null);
  const [previewPkg, setPreviewPkg] = React.useState(null);
  React.useEffect(() => {
    if (!open || typeof window === "undefined" || typeof document === "undefined") return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const isInsideAllowedScroll = (target) => {
      if (!target || typeof target.closest !== "function") return false;
      if (previewPkg) {
        return Boolean(target.closest("[data-pdf-viewer-scroll=\"true\"]"));
      }
      return Boolean(target.closest("[data-quote-modal-scroll=\"true\"]"));
    };

    const onWheelCapture = (e) => {
      if (!isInsideAllowedScroll(e.target)) {
        e.preventDefault();
      }
    };

    const onTouchMoveCapture = (e) => {
      if (!isInsideAllowedScroll(e.target)) {
        e.preventDefault();
      }
    };

    const opts = { capture: true, passive: false };
    window.addEventListener("wheel", onWheelCapture, opts);
    window.addEventListener("touchmove", onTouchMoveCapture, opts);

    return () => {
      window.removeEventListener("wheel", onWheelCapture, opts);
      window.removeEventListener("touchmove", onTouchMoveCapture, opts);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [open, previewPkg]);

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (previewPkg) {
          setPreviewPkg(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, previewPkg, onClose]);
  const [isDark, setIsDark] = React.useState(Boolean(darkMode));

  React.useEffect(() => {
    if (typeof darkMode === "boolean") {
      setIsDark(darkMode);
      return;
    }
    if (typeof window === "undefined") return;
    const htmlDark =
      document.documentElement.classList.contains("dark") ||
      document.body.classList.contains("dark") ||
      document.documentElement.getAttribute("data-theme") === "dark" ||
      document.body.getAttribute("data-theme") === "dark";
    const bg = window.getComputedStyle(document.body).backgroundColor || "";
    const rgb = bg.match(/\d+/g);
    const lowLuminance =
      rgb && rgb.length >= 3 && (Number(rgb[0]) + Number(rgb[1]) + Number(rgb[2])) / 3 < 90;
    setIsDark(Boolean(htmlDark || lowLuminance));
  }, [open, darkMode]);

  if (!open) return null;

  if (previewPkg) {
    const pdfUrl = resolveViewerPdfUrl(resolveQuoteUrl(previewPkg.url, previewPkg.url2027)).replace(/\.html$/, ".pdf");
    return (
      <PdfPagesViewer
        pdfUrl={pdfUrl}
        title={previewPkg.label}
        onBack={() => setPreviewPkg(null)}
        onClose={() => {
          setPreviewPkg(null);
          onClose();
        }}
      />
    );
  }

  const palette = isDark
    ? {
        backdrop: "rgba(0, 0, 0, 0.72)",
        panelBg: "#141312",
        panelBorder: "#2d2925",
        titleColor: "#f5f2ec",
        subColor: "#a89f94",
        divider: "#262320",
        rowBg: "#1c1a18",
        rowBorder: "#2e2a26",
        itemText: "#f3efe8",
        closeBg: "#1f1d1b",
        closeBorder: "#342f2b",
        closeText: "#f5f2ec",
        linkBg: "#25221f",
        linkBorder: "#35302b",
        linkText: "#e6dfd5",
        viewBg: "#181614",
        viewBorder: "#302b27",
        viewText: "#d8cfc3",
      }
    : {
        backdrop: "rgba(28, 23, 19, 0.45)",
        panelBg: "#f7f4ef",
        panelBorder: "#e2d9cb",
        titleColor: "#1c1815",
        subColor: "#5e544b",
        divider: "#e3dbd0",
        rowBg: "#ffffff",
        rowBorder: "#e2d8c8",
        itemText: "#1c1815",
        closeBg: "#ffffff",
        closeBorder: "#d4c8b6",
        closeText: "#1c1815",
        linkBg: "#f2ece2",
        linkBorder: "#d8cebe",
        linkText: "#2c2621",
        viewBg: "#faf7f2",
        viewBorder: "#d8cebe",
        viewText: "#2c2621",
      };

  const renderQuoteGroup = (items, sectionTitle) => (
    <div style={{ marginBottom: "8px" }}>
      <div
        style={{
          fontSize: "10px", fontWeight: 700, letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: palette.subColor,
          marginBottom: "4px", paddingLeft: "2px",
        }}
      >
        {sectionTitle}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        {items.map((item) => {
          const msgOk = copiedKey === item.id + "-msg";
          const linkOk = copiedKey === item.id + "-link";
          return (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "4px",
                backgroundColor: palette.rowBg,
                border: "1px solid " + palette.rowBorder,
                borderRadius: "8px", padding: "3px 6px",
              }}
            >
              <button
                type="button"
                onClick={() => copyItem(item, false)}
                style={{
                  flex: 1,
                  textAlign: "left",
                  padding: "4px 6px", borderRadius: "6px",
                  border: "none",
                  backgroundColor: msgOk ? "#2f5d3a" : "transparent",
                  color: msgOk ? "#ffffff" : palette.itemText,
                  fontSize: "12px", fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>

              <button
                type="button"
                onClick={() => copyItem(item, true)}
                style={{
                  padding: "3.5px 7px", borderRadius: "6px",
                  border: "1px solid " + palette.linkBorder,
                  backgroundColor: linkOk ? "#2f5d3a" : palette.linkBg,
                  borderColor: linkOk ? "#2f5d3a" : palette.linkBorder,
                  color: linkOk ? "#ffffff" : palette.linkText,
                  fontSize: "10.5px", fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {"Link"}
              </button>

              <button
                type="button"
                onClick={() => setPreviewPkg(item)}
                style={{
                  padding: "3.5px 7px", borderRadius: "6px",
                  border: "1px solid " + palette.viewBorder,
                  backgroundColor: palette.viewBg,
                  color: palette.viewText,
                  fontSize: "10.5px", fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Xem
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const copyItem = async (item, linkOnly = false) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const fullLink = origin + resolveQuoteUrl(item.url, item.url2027);
    const text = linkOnly ? fullLink : item.intro + "\n" + fullLink;
    await navigator.clipboard.writeText(text);
    setCopiedKey(item.id + (linkOnly ? "-link" : "-msg"));
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: isDark ? "rgba(0, 0, 0, 0.78)" : "rgba(28, 23, 19, 0.55)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-quote-modal-scroll="true"
        style={{
          backgroundColor: palette.panelBg,
          color: palette.titleColor,
          border: "1px solid " + palette.panelBorder,
          borderRadius: "14px", padding: "12px",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: "10px",
            marginBottom: "8px",
            borderBottom: "1px solid " + palette.divider,
          }}
        >
          <div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: palette.titleColor }}>
              Báo giá nhanh (14 gói)
            </div>
            <div style={{ fontSize: "11px", color: palette.subColor, marginTop: "1px" }}>
              Bấm tên gói để copy lời dẫn + link
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              width: "28px", height: "28px",
              borderRadius: "8px",
              border: "1px solid " + palette.closeBorder,
              backgroundColor: palette.closeBg,
              color: palette.closeText,
              fontSize: "14px", fontWeight: 700,
              lineHeight: 1,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        {renderQuoteGroup(QUICK_QUOTES_VI, "Tiếng Việt")}
        {renderQuoteGroup(QUICK_QUOTES_EN, "English")}
      </div>
    </div>
  );
}

export default function App() {
  const [showQuoteModal, setShowQuoteModal] = React.useState(false);
  const currentVNDate = getVietnamTodayStr();
  const currentVNParts = parseYearMonth(currentVNDate) || { year: 2026, month: 12 };
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('ojs_dark_mode') === 'true');
  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedMonth, setSelectedMonth] = useState(currentVNParts.month);
  const [selectedYear, setSelectedYear] = useState(currentVNParts.year);
  const [leadSearchTerm, setLeadSearchTerm] = useState('');
  const [isAuditingWaitingLeads, setIsAuditingWaitingLeads] = useState(false);
  const OJS_SHOWS_CACHE_V1 = "ojs_shows_cache_v1";
const loadCachedShows = () => {
  try {
    const raw = window.localStorage.getItem(OJS_SHOWS_CACHE_V1);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
const saveCachedShows = (items) => {
  try {
    if (Array.isArray(items) && items.length > 0) {
      window.localStorage.setItem(OJS_SHOWS_CACHE_V1, JSON.stringify(items));
    }
  } catch {}
};

const [shows, setShows] = useState(() => loadCachedShows());
  const [leads, setLeads] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [returnToNotifAfterShowDetail, setReturnToNotifAfterShowDetail] = useState(false);
  const [hasShownDetailFromLog, setHasShownDetailFromLog] = useState(false);
  const [lastSeenLogAt, setLastSeenLogAt] = useState(() => Number(localStorage.getItem('ojs_last_seen_log_at') || 0));
  const [restoringLogId, setRestoringLogId] = useState(null);
  const auditedPaidShowIdsRef = useRef(new Set());
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [tokenClient, setTokenClient] = useState(null);
  const [syncDeletePrompt, setSyncDeletePrompt] = useState({
    isOpen: false,
    candidates: [],
    addedCount: 0,
    isExecuting: false
  });
  useEffect(() => {
    localStorage.setItem('ojs_dark_mode', String(isDarkMode));
    const bgHex = isDarkMode ? '#141210' : '#f7f4ef';
    const fgHex = isDarkMode ? '#f4efe8' : '#2c2621';
    document.documentElement.style.backgroundColor = bgHex;
    document.body.style.backgroundColor = bgHex;
    document.body.style.color = fgHex;
    const rootEl = document.getElementById('root');
    if (rootEl) {
      rootEl.style.backgroundColor = bgHex;
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', bgHex);
    }
  }, [isDarkMode]);
  const checkTokenStatus = () => {
    const savedToken = localStorage.getItem('google_access_token');
    const expiresAt = localStorage.getItem('google_token_expires_at');
    if (savedToken && expiresAt && new Date().getTime() < Number(expiresAt)) {
      setIsGoogleConnected(true);
    } else {
      setIsGoogleConnected(false);
    }
  };
  useEffect(() => {
    const unsubShows = onSnapshot(collection(db, "shows"), (snapshot) => {
      const items = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          packageType: normalizePackageName(data.packageType),
          revenues: Array.isArray(data.revenues) ? data.revenues : [],
          expenses: Array.isArray(data.expenses) ? data.expenses : []
        };
      });
      setShows(items);
    saveCachedShows(items);
      items.forEach((showItem) => {
        if (isNonCommercialPackage(showItem.packageType)) return;
        if (showItem.status !== 'Đã thanh toán') return;
        if (auditedPaidShowIdsRef.current.has(showItem.id)) return;
        const expectedTotal = computeTotalRevenueFromParts(
          showItem.packageType,
          showItem.totalAmount,
          showItem.revenues
        );
        const currentDeposit = Number(showItem.depositAmount || 0);
        if (currentDeposit < expectedTotal) {
          auditedPaidShowIdsRef.current.add(showItem.id);
          updateDoc(doc(db, "shows", showItem.id), { depositAmount: expectedTotal }).catch((err) => {
            auditedPaidShowIdsRef.current.delete(showItem.id);
            console.error("Lỗi rà soát cập nhật tiền cọc cho show đã thanh toán:", err);
          });
        } else {
          auditedPaidShowIdsRef.current.add(showItem.id);
        }
      });
    });
    const unsubLeads = onSnapshot(collection(db, "leads"), (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        interestedPackage: normalizePackageName(doc.data().interestedPackage || '')
      }));
      items.sort(compareLeadsByExpectedShootTime);
      setLeads(items);
    });
    const unsubStaff = onSnapshot(collection(db, "staff"), (snapshot) => {
      const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      setStaffList(items);
    });
    const unsubLogs = onSnapshot(collection(db, "activity_logs"), (snapshot) => {
      const items = snapshot.docs
        .map(doc => ({ ...doc.data(), id: doc.id }))
        .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
      setActivityLogs(items.slice(0, 100));
    });
    const script = document.createElement('script');
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: SCOPES,
          callback: (response) => {
            if (response && response.access_token) {
              const expiresAt = new Date().getTime() + (response.expires_in || 3600) * 1000;
              localStorage.setItem('google_access_token', response.access_token);
              localStorage.setItem('google_token_expires_at', expiresAt);
              setIsGoogleConnected(true);
            }
          },
        });
        setTokenClient(client);
        const savedTok = localStorage.getItem("google_access_token");
        const expAt = Number(localStorage.getItem("google_token_expires_at") || 0);
        if (savedTok && expAt && Date.now() < expAt) {
          setIsGoogleConnected(true);
        } else {
          try { client.requestAccessToken({ prompt: "none" }); } catch (e) {}
        }
        checkTokenStatus();
      }
    };
    document.body.appendChild(script);
    window.addEventListener('focus', checkTokenStatus);
    return () => {
      unsubShows();
      unsubLeads();
      unsubStaff();
      unsubLogs();
      window.removeEventListener('focus', checkTokenStatus);
    };
  }, []);
  const staffPhoneMap = useMemo(() => {
    const map = new Map();
    staffList.forEach(st => {
      if (st.name && st.phone) {
        map.set(st.name.trim().toLowerCase(), st.phone);
      }
    });
    return map;
  }, [staffList]);
  const getStaffPhoneByName = (name) => {
    if (!name) return '';
    return staffPhoneMap.get(String(name).trim().toLowerCase()) || '';
  };
  
const toDMY = (val) => {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val)) {
    const d = String(val.getDate()).padStart(2, "0");
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const y = val.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const s = String(val).trim();
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (iso) {
    return `${iso[3].padStart(2, "0")}/${iso[2].padStart(2, "0")}/${iso[1]}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    return `${dmy[1].padStart(2, "0")}/${dmy[2].padStart(2, "0")}/${dmy[3]}`;
  }
  return s;
};

const formatLogTimeDMY = (timeLabel, timestamp) => {
  const src = timestamp ? new Date(Number(timestamp)) : null;
  if (src && !isNaN(src.getTime())) {
    const hh = String(src.getHours()).padStart(2, "0");
    const mm = String(src.getMinutes()).padStart(2, "0");
    const dd = String(src.getDate()).padStart(2, "0");
    const mo = String(src.getMonth() + 1).padStart(2, "0");
    const yy = src.getFullYear();
    return `${hh}:${mm} ${dd}/${mo}/${yy}`;
  }
  if (!timeLabel) return "";
  const str = String(timeLabel).trim();
  const m = str.match(/^(\d{1,2}:\d{2})\s+(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?$/);
  if (m) {
    const dd = m[2].padStart(2, "0");
    const mo = m[3].padStart(2, "0");
    let yy = m[4] || String(new Date().getFullYear());
    if (yy.length === 2) yy = "20" + yy;
    return `${m[1]} ${dd}/${mo}/${yy}`;
  }
  return str.replace(/(?<!\d)(\d{4})[-/](\d{2})[-/](\d{2})(?!\d)/g, "$3/$2/$1");
};

const normalizeDisplayDates = (text) => {
  if (!text) return "";
  return String(text)
    .replace(/(?<!\d)(\d{4})[-/](\d{2})[-/](\d{2})(?!\d)/g, "$3/$2/$1")
    .replace(/\b(\d{1,2}:\d{2})\s+(\d{1,2})-(\d{1,2})(?:-(\d{2,4}))?\b/g, (_, hm, d, m, y) => {
      const yy = y ? (y.length === 2 ? "20" + y : y) : String(new Date().getFullYear());
      return `${hm} ${d.padStart(2, "0")}/${m.padStart(2, "0")}/${yy}`;
    });
};

const writeActivityLog = async ({ actionType, targetType, summary, detail = '', previousData = null, targetId = null }) => {
    try {
      const now = Date.now();
      const timeLabel = formatLogTimeDMY(null, now);
      await addDoc(collection(db, "activity_logs"), {
        actionType,
        targetType,
        targetId: targetId || null,
        summary,
        detail,
        timeLabel,
        timestamp: now,
        previousData: previousData ? sanitizeForFirestore(previousData) : null
      });
    } catch (err) {
      console.error("Lỗi ghi nhật ký thông báo:", err);
    }
  };
  const handleOpenNotifications = () => {
    const latestTs = activityLogs.length > 0 ? Number(activityLogs[0].timestamp || Date.now()) : Date.now();
    setLastSeenLogAt(latestTs);
    localStorage.setItem('ojs_last_seen_log_at', String(latestTs));
    setIsNotificationOpen(true);
  };
  const unreadLogsCount = useMemo(() => {
    return activityLogs.filter(log => Number(log.timestamp || 0) > lastSeenLogAt).length;
  }, [activityLogs, lastSeenLogAt]);
  const [isShowModalOpen, setIsShowModalOpen] = useState(false);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingShow, setEditingShow] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [convertingLead, setConvertingLead] = useState(null);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);
  const [openStatusMenuShowId, setOpenStatusMenuShowId] = useState(null);
  const [expandedAnalyticsMonth, setExpandedAnalyticsMonth] = useState(null);
  const [selectedStaffForModal, setSelectedStaffForModal] = useState(null);
  const [modalOriginTab, setModalOriginTab] = useState('calendar');
  const [editingStaff, setEditingStaff] = useState(null);
  const [staffFormData, setStaffFormData] = useState({ name: '', role: 'Photo', phone: '' });
  const [leadFormData, setLeadFormData] = useState({
    clientName: '',
    clientPhone: '',
    interestedPackage: '',
    expectedDate: '',
    expectedEndDate: '',
    expectedStartTime: '',
    expectedEndTime: '',
    expectedLocation: '',
    requirementsNote: '',
    promoOffer: '',
    status: 'Đang tư vấn',
    waitingShowId: null
  });
  
const buildCrewConfirmationText = (show, singleMember = null) => {
  if (!show) return "";
  const isMakeupShow = show.packageType === "Makeup";
  const msgBrandHeader = isMakeupShow ? "DO ANH THI MAKEUP" : "OUR JUNE STUDIO";
  const timeStrText = typeof formatTimeRange === "function" ? formatTimeRange(show.startTime, show.endTime) : "";
  const locationStrText = (show.location || "").trim();
  const phoneStrText = (show.clientPhone || "").trim();
  const notesStrText = (show.notes || "").trim();
  const dateStrText = show.endDate && show.endDate !== show.date
    ? `${new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB")} đến ${new Date(`${show.endDate}T00:00:00`).toLocaleDateString("en-GB")}`
    : new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB");

  const rawCrew = typeof getNormalizeCrewList === "function"
    ? getNormalizeCrewList(show.assignedStaff)
    : (Array.isArray(show?.assignedStaff?.crewList) ? show.assignedStaff.crewList : []);

  const targetCrew = singleMember
    ? rawCrew.filter((c) => c === singleMember || (c.name === singleMember.name && c.role === singleMember.role && (c.note || "") === (singleMember.note || "")))
    : rawCrew;

  const effectiveCrew = singleMember && targetCrew.length === 0 ? [singleMember] : targetCrew;

  const crewText = effectiveCrew
    .map((c) => {
      const baseLine = `+ ${c.role || "Nhân sự"}: ${c.name || ""}`;
      return c.note ? `${baseLine} (${c.note})` : baseLine;
    })
    .join("\n");

  return `[${msgBrandHeader}] LỊCH PHÂN CÔNG EKIP\n` +
    `- Gói dịch vụ: ${show.packageType || ""}\n` +
    `- Khách hàng: ${show.clientName || ""}${phoneStrText ? ` (SĐT: ${phoneStrText})` : ""}\n` +
    `- Ngày: ${dateStrText}\n` +
    (timeStrText ? `- Khung giờ: ${timeStrText}\n` : "") +
    (locationStrText ? `- Địa điểm: ${locationStrText}\n` : "") +
    (crewText ? `- Ekip phụ trách:\n${crewText}\n` : "") +
    (notesStrText ? `- Ghi chú: ${notesStrText}\n` : "") +
    `Mọi người chú ý thời gian chuẩn bị nhé!`;
};

const copyTextToClipboard = (text, successMsg) => {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => alert(successMsg));
  } else {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    alert(successMsg);
  }
};

  const [confirmationModal, setConfirmationModal] = useState({ isOpen: false, type: 'client', show: null });
const hasOpenModal = Boolean(
selectedCalendarDay ||
isShowModalOpen ||
isLeadModalOpen ||
isStaffModalOpen ||
selectedStaffForModal ||
confirmationModal.isOpen ||
isNotificationOpen ||
syncDeletePrompt.isOpen
);
useEffect(() => {
if (!hasOpenModal) return;
const prevBodyOverflow = document.body.style.overflow;
const prevHtmlOverflow = document.documentElement.style.overflow;
const prevBodyTouchAction = document.body.style.touchAction;
document.documentElement.style.overflow = "hidden";
document.body.style.overflow = "hidden";
document.body.style.touchAction = "none";
return () => {
  document.documentElement.style.overflow = prevHtmlOverflow;
  document.body.style.overflow = prevBodyOverflow;
  document.body.style.touchAction = prevBodyTouchAction;
};
}, [hasOpenModal]);
  useEffect(() => {
    if (!selectedCalendarDay) {
      setOpenStatusMenuShowId(null);
    }
  }, [selectedCalendarDay]);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (openStatusMenuShowId) {
          setOpenStatusMenuShowId(null);
        } else if (isNotificationOpen) {
          setIsNotificationOpen(false);
        } else if (syncDeletePrompt.isOpen && !syncDeletePrompt.isExecuting) {
          setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false });
        } else if (confirmationModal.isOpen) {
          setConfirmationModal({ isOpen: false, type: 'client', show: null });
        } else if (isShowModalOpen) {
          setIsShowModalOpen(false);
          setConvertingLead(null);
        } else if (isLeadModalOpen) {
          setIsLeadModalOpen(false);
        } else if (isStaffModalOpen) {
          setIsStaffModalOpen(false);
        } else if (selectedStaffForModal) {
          setSelectedStaffForModal(null);
        } else if (selectedCalendarDay) {
          setSelectedCalendarDay(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openStatusMenuShowId, isNotificationOpen, syncDeletePrompt.isOpen, syncDeletePrompt.isExecuting, confirmationModal.isOpen, isShowModalOpen, isLeadModalOpen, isStaffModalOpen, selectedStaffForModal, selectedCalendarDay]);
  const handleConnectGoogle = () => {
    if (tokenClient) {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  };
  const getVerifiedAccessToken = (allowInteractive = true) => {
    return new Promise((resolve) => {
      const savedToken = localStorage.getItem('google_access_token');
      const expiresAt = localStorage.getItem('google_token_expires_at');
      if (savedToken && expiresAt && new Date().getTime() < Number(expiresAt)) {
        setIsGoogleConnected(true);
        resolve(savedToken);
        return;
      }
      setIsGoogleConnected(false);
      if (!allowInteractive || !tokenClient) {
        resolve(null);
        return;
      }
      tokenClient.callback = (response) => {
        if (response && response.access_token) {
          const newExpiresAt = new Date().getTime() + (response.expires_in || 3600) * 1000;
          localStorage.setItem('google_access_token', response.access_token);
          localStorage.setItem('google_token_expires_at', newExpiresAt);
          setIsGoogleConnected(true);
          resolve(response.access_token);
        } else {
          setIsGoogleConnected(false);
          resolve(null);
        }
      };
      tokenClient.requestAccessToken({ prompt: '' });
    });
  };
  const syncShowToGoogleCalendar = async (showData, providedToken = null) => {
    const accessToken = providedToken || await getVerifiedAccessToken(false);
    if (!accessToken) {
      return false;
    }
    const startDate = showData.date;
    const endDateObj = showData.endDate ? new Date(`${showData.endDate}T00:00:00`) : new Date(`${showData.date}T00:00:00`);
    endDateObj.setDate(endDateObj.getDate() + 1);
    const endDateStr = endDateObj.toISOString().split('T')[0];
    let colorId = '2';
    if (showData.packageType === 'Ngày nghỉ') colorId = '3';
    else if (showData.packageType === 'Đợi khách') colorId = '5';
    else if (showData.packageType === 'Gặp khách') colorId = '9';
    else if (showData.packageType === 'Makeup') colorId = '4';
    else if (['Prewedding', 'Photoshoot', 'Tiệc cưới', 'Đính hôn', 'Psc', 'Tiệc thân mật'].includes(showData.packageType)) colorId = '10';
    const expectedSummary = `[${showData.packageType}] ${showData.clientName}`;
    try {
      const checkRes = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=2500', {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!checkRes.ok) return false;
      const checkData = await checkRes.json();
      const existingEvents = checkData.items || [];
      const existingMatchingCount = existingEvents.filter(event =>
        event.summary === expectedSummary &&
        event.start &&
        event.start.date === startDate &&
        event.status !== 'cancelled'
      ).length;
      const webMatchingCount = (typeof shows !== 'undefined' && Array.isArray(shows))
        ? shows.filter(s => `[${s.packageType}] ${s.clientName}` === expectedSummary && s.date === startDate).length
        : 1;
      if (existingMatchingCount >= Math.max(1, webMatchingCount)) return true;
      const eventDetails = {
        summary: expectedSummary,
        description: showData.packageType === 'Ngày nghỉ'
          ? `Ghi chú: ${showData.notes || ''}`
          : `SĐT: ${showData.clientPhone || ''}\nĐịa điểm: ${showData.location || ''}\nGhi chú: ${showData.notes || ''}`,
        location: showData.packageType === 'Ngày nghỉ' ? '' : (showData.location || ''),
        start: { date: startDate },
        end: { date: endDateStr },
        colorId: colorId,
      };
      const createRes = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventDetails),
      });
      return createRes.ok;
    } catch (err) {
      console.error("Lỗi đồng bộ Google Calendar:", err);
      return false;
    }
  };
  const deleteShowFromGoogleCalendar = async (showData, providedToken = null) => {
    const accessToken = providedToken || await getVerifiedAccessToken(false);
    if (!accessToken) return;
    try {
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=2500', {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.items) {
        const expectedSummary = `[${showData.packageType}] ${showData.clientName}`;
        const matchingEvents = data.items.filter(event =>
          event.summary === expectedSummary &&
          event.start && event.start.date === showData.date
        );
        for (const eventMatch of matchingEvents) {
          await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventMatch.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${accessToken}` },
          });
        }
      }
    } catch (err) {
      console.error("Lỗi xóa sự kiện trên Google Calendar:", err);
    }
  };
  const handleSmartSyncWithGoogle = async () => {
    const accessToken = await getVerifiedAccessToken(true);
    if (!accessToken) {
      alert("Vui lòng kết nối Google trước!");
      return;
    }
    try {
      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=2500', {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      const gData = await res.json();
      const googleEvents = gData.items || [];
      let addedCount = 0;
      const deleteCandidates = [];
      const webCountByKey = new Map();
    for (const show of shows) {
      if (show.date) {
        const expectedSummary = `[${show.packageType}] ${show.clientName}`;
        const k = `${expectedSummary}__${show.date}`;
        webCountByKey.set(k, (webCountByKey.get(k) || 0) + 1);
      }
    }
    const seenCountByKey = new Map();

    for (const gEvent of googleEvents) {
      if (!gEvent.summary || !gEvent.start || gEvent.status === 'cancelled') continue;
      const startStr = gEvent.start.date || (gEvent.start.dateTime ? gEvent.start.dateTime.slice(0, 10) : '');
      const key = `${gEvent.summary}__${startStr}`;
      const nextSeenCount = (seenCountByKey.get(key) || 0) + 1;
      seenCountByKey.set(key, nextSeenCount);

      const allowedWebCount = webCountByKey.get(key) || 0;
      if (allowedWebCount === 0) {
        deleteCandidates.push({
          id: gEvent.id,
          summary: gEvent.summary,
          startStr: startStr || 'Không rõ ngày',
          reason: 'Không có trên danh sách web',
          selected: false
        });
        continue;
      }

      if (nextSeenCount > allowedWebCount) {
        deleteCandidates.push({
          id: gEvent.id,
          summary: gEvent.summary,
          startStr: startStr || 'Không rõ ngày',
          reason: 'Lịch trùng lặp vượt quá số ca trên web',
          selected: false
        });
      }
    }

    const claimedGoogleEventIds = new Set();
    for (const show of shows) {
      if (show.date) {
        const expectedSummary = `[${show.packageType}] ${show.clientName}`;
        const matchedEvent = googleEvents.find(gEvent => {
          if (!gEvent.id || claimedGoogleEventIds.has(gEvent.id)) return false;
          if (!gEvent.summary || !gEvent.start || gEvent.status === 'cancelled') return false;
          const gStart = gEvent.start.date || (gEvent.start.dateTime ? gEvent.start.dateTime.slice(0, 10) : '');
          return gEvent.summary === expectedSummary && gStart === show.date;
        });
        if (matchedEvent) {
          claimedGoogleEventIds.add(matchedEvent.id);
        }
        const alreadyExistsOnGoogle = Boolean(matchedEvent);
        if (!alreadyExistsOnGoogle) {
            await syncShowToGoogleCalendar(show, accessToken);
            addedCount++;
          }
        }
      }
      if (deleteCandidates.length > 0) {
        setSyncDeletePrompt({
          isOpen: true,
          candidates: deleteCandidates,
          addedCount,
          isExecuting: false
        });
      } else {
        alert(`Đồng bộ hoàn tất!\n- Đã thêm mới: ${addedCount} lịch.\n- Không có lịch thừa nào cần xóa.`);
      }
    } catch (err) {
      console.error("Lỗi đồng bộ thông minh:", err);
      alert("Có lỗi xảy ra khi đồng bộ với Google Calendar.");
    }
  };
  const handleConfirmDeleteSyncEvents = async () => {
    const selectedItems = syncDeletePrompt.candidates.filter(item => item.selected);
    const addedCount = syncDeletePrompt.addedCount;
    if (selectedItems.length === 0) {
      setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false });
      alert(`Đã thêm mới ${addedCount} lịch. Không có lịch nào bị xóa.`);
      return;
    }
    const accessToken = await getVerifiedAccessToken(true);
    if (!accessToken) {
      alert("Phiên kết nối Google đã hết hạn. Vui lòng kết nối lại!");
      return;
    }
    setSyncDeletePrompt(prev => ({ ...prev, isExecuting: true }));
    let deletedCount = 0;
    try {
      for (const item of selectedItems) {
        const delRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${item.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${accessToken}` },
        });
        if (delRes.ok || delRes.status === 404 || delRes.status === 410) {
          deletedCount++;
        }
      }
      setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false });
      alert(`Đồng bộ thành công!\n- Đã thêm mới: ${addedCount} lịch.\n- Đã xóa: ${deletedCount} lịch đã chọn.`);
    } catch (err) {
      console.error("Lỗi khi xóa lịch đã xác nhận:", err);
      setSyncDeletePrompt(prev => ({ ...prev, isExecuting: false }));
      alert("Có lỗi xảy ra khi xóa một số lịch trên Google Calendar.");
    }
  };
  const toggleSyncCandidate = (id) => {
    setSyncDeletePrompt(prev => ({
      ...prev,
      candidates: prev.candidates.map(c => c.id === id ? { ...c, selected: !c.selected } : c)
    }));
  };
  const toggleAllSyncCandidates = (nextSelected) => {
    setSyncDeletePrompt(prev => ({
      ...prev,
      candidates: prev.candidates.map(c => ({ ...c, selected: nextSelected }))
    }));
  };
  const [isDateRangePickerOpen, setIsDateRangePickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(selectedMonth);
  const [pickerYear, setPickerYear] = useState(selectedYear);
  const [isLeadDatePickerOpen, setIsLeadDatePickerOpen] = useState(false);
  const [leadPickerMonth, setLeadPickerMonth] = useState(selectedMonth);
  const [leadPickerYear, setLeadPickerYear] = useState(selectedYear);
  const [showFormData, setShowFormData] = useState({
    clientName: '',
    clientPhone: '',
    date: '',
    endDate: '',
    startTime: '',
    endTime: '',
    packageType: '',
    location: '',
    assignedStaff: { crewList: [] },
    totalAmount: 0,
    depositAmount: 0,
    status: 'Chưa cọc',
    revenues: [],
    expenses: [],
    notes: '',
        privateNotes: ''
  });
  const [newRevenueTitle, setNewRevenueTitle] = useState('');
  const [newRevenueAmount, setNewRevenueAmount] = useState('');
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const getBrandName = (pkgType) => {
    if (pkgType === 'Makeup') return 'DO ANH THI MAKEUP';
    return 'OUR JUNE STUDIO';
  };
  const getNormalizeCrewList = (assignedStaff) => {
    if (!assignedStaff) return [];
    if (assignedStaff.crewList && Array.isArray(assignedStaff.crewList)) {
      return assignedStaff.crewList.map(item => ({
        ...item,
        note: item.note || ''
      }));
    }
    return [];
  };
  const calculateShowOtherRevenues = (show) => {
    if (isNonCommercialPackage(show.packageType)) return 0;
    return (show.revenues || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  };
  const calculateShowTotalRevenue = (show) => {
    return computeTotalRevenueFromParts(show.packageType, show.totalAmount, show.revenues);
  };
  const calculateShowStaffPay = (show) => {
    if (isNonCommercialPackage(show.packageType)) return 0;
    const crewList = getNormalizeCrewList(show.assignedStaff);
    return crewList.reduce((sum, item) => sum + Number(item.pay || 0), 0);
  };
  const calculateShowOtherExpenses = (show) => {
    if (isNonCommercialPackage(show.packageType)) return 0;
    return (show.expenses || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  };
  const calculateShowTotalExpenses = (show) => {
    if (isNonCommercialPackage(show.packageType)) return 0;
    return calculateShowStaffPay(show) + calculateShowOtherExpenses(show);
  };
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
      .format(val || 0)
      .replace('₫', 'đ');
  };
  const formatCurrencyCompact = (val) => {
    if (!val) return '0 đ';
    if (val >= 1000000) {
      const formatted = (val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1);
      return `${formatted} tr`;
    }
    return formatCurrency(val);
  };
  const isShowOnDate = (show, dateStr) => {
    if (!show.date) return false;
    const start = show.date;
    const end = show.endDate || show.date;
    return dateStr >= start && dateStr <= end;
  };
  const isShowInSelectedYearMonth = (show, targetYear, targetMonth) => {
    const startYM = parseYearMonth(show.date);
    if (!startYM) return false;
    const endYM = show.endDate ? parseYearMonth(show.endDate) : startYM;
    const matchStart = startYM.year === targetYear && startYM.month === targetMonth;
    const matchEnd = Boolean(endYM && endYM.year === targetYear && endYM.month === targetMonth);
    return matchStart || matchEnd;
  };
  const consultingLeads = useMemo(() => {
    return leads
      .filter((lead) => (lead.status || 'Đang tư vấn') === 'Đang tư vấn')
      .sort(compareLeadsByExpectedShootTime);
  }, [leads]);
  const filteredLeads = useMemo(() => {
    return consultingLeads
      .filter((lead) => {
        const q = leadSearchTerm.trim().toLowerCase();
        if (!q) return true;
        return (
          (lead.clientName || '').toLowerCase().includes(q) ||
          (lead.clientPhone || '').toLowerCase().includes(q) ||
          (lead.interestedPackage || '').toLowerCase().includes(q) ||
          (lead.expectedLocation || '').toLowerCase().includes(q) ||
          (lead.requirementsNote || '').toLowerCase().includes(q) ||
          (lead.promoOffer || '').toLowerCase().includes(q)
        );
      })
      .sort(compareLeadsByExpectedShootTime);
  }, [consultingLeads, leadSearchTerm]);
  const leadSummaryStats = useMemo(() => {
    const consultingCount = consultingLeads.length;
    const scheduledCount = consultingLeads.filter(l => Boolean(l.expectedDate)).length;
    const promoCount = consultingLeads.filter(l => Boolean((l.promoOffer || '').trim())).length;
    return { consultingCount, scheduledCount, promoCount };
  }, [consultingLeads]);
  const handleAuditWaitingShowsToLeads = async () => {
    if (isAuditingWaitingLeads) return;
    setIsAuditingWaitingLeads(true);
    try {
      const waitingShows = shows.filter(s => s.packageType === 'Đợi khách');
      if (waitingShows.length === 0) {
        alert("Hiện không có lịch Đợi khách nào trên tab Lịch.");
        return;
      }
      let addedCount = 0;
      let linkedCount = 0;
      const baseCreatedAt = Date.now();
      for (let i = 0; i < waitingShows.length; i++) {
        const wShow = waitingShows[i];
        const linkedById = leads.find(l => l.waitingShowId === wShow.id);
        if (linkedById) {
          linkedCount++;
          continue;
        }
        const matchedLead = leads.find(l =>
          (l.clientName || '').trim().toLowerCase() === (wShow.clientName || '').trim().toLowerCase() &&
          (l.expectedDate || '') === (wShow.date || '')
        );
        const timeLabel = formatTimeRange(wShow.startTime, wShow.endTime);
        if (matchedLead) {
          await updateDoc(doc(db, "leads", matchedLead.id), {
            waitingShowId: wShow.id,
            expectedEndDate: matchedLead.expectedEndDate || wShow.endDate || wShow.date || '',
            expectedTime: matchedLead.expectedTime || timeLabel,
            expectedLocation: matchedLead.expectedLocation || wShow.location || ''
          });
          linkedCount++;
          continue;
        }
        const newLeadPayload = {
          clientName: (wShow.clientName || '').trim(),
          clientPhone: (wShow.clientPhone || '').trim(),
          interestedPackage: '',
          expectedDate: wShow.date || '',
          expectedEndDate: wShow.endDate || wShow.date || '',
          expectedTime: timeLabel,
          expectedLocation: (wShow.location || '').trim(),
          requirementsNote: (wShow.notes || '').trim(),
          promoOffer: '',
          status: 'Đang tư vấn',
          waitingShowId: wShow.id,
          createdAt: baseCreatedAt - i * 1000,
          updatedAt: Date.now()
        };
        await addDoc(collection(db, "leads"), newLeadPayload);
        addedCount++;
      }
      if (addedCount > 0) {
        await writeActivityLog({
          actionType: 'create',
          targetType: 'lead',
          summary: `Rà soát nhập ${addedCount} lịch Đợi khách vào tab Khách Hàng`,
          detail: `Tổng lịch Đợi khách quét được: ${waitingShows.length} · Đã khớp/liên kết: ${linkedCount}`
        });
      }
      setLeadSearchTerm('');
      alert(`Rà soát hoàn tất!\n- Tổng lịch Đợi khách: ${waitingShows.length}\n- Đã list thêm mới vào tab Khách Hàng: ${addedCount}\n- Đã có / liên kết sẵn: ${linkedCount}`);
    } catch (err) {
      console.error("Lỗi rà soát lịch Đợi khách sang tab Khách Hàng:", err);
      alert(`Có lỗi khi rà soát lịch Đợi khách: ${err?.message || err}`);
    } finally {
      setIsAuditingWaitingLeads(false);
    }
  };
  const monthStats = useMemo(() => {
    let totalRevenue = 0;
    let totalDeposit = 0;
    let totalExpenses = 0;
    let completedShowsCount = 0;
    let commercialShowsCount = 0;
    shows.forEach((show) => {
      if (!show.date) return;
      if (isShowInSelectedYearMonth(show, selectedYear, selectedMonth)) {
        if (!isNonCommercialPackage(show.packageType)) {
          commercialShowsCount++;
          const showRev = calculateShowTotalRevenue(show);
          totalRevenue += showRev;
          const effectiveDeposit = show.status === 'Đã thanh toán'
            ? Math.max(Number(show.depositAmount || 0), showRev)
            : Number(show.depositAmount || 0);
          totalDeposit += effectiveDeposit;
          totalExpenses += calculateShowTotalExpenses(show);
          if (show.status === 'Đã thanh toán') completedShowsCount++;
        }
      }
    });
    const netProfit = totalRevenue - totalExpenses;
    const remainingToCollect = totalRevenue - totalDeposit;
    return { totalRevenue, totalDeposit, remainingToCollect, totalExpenses, netProfit, count: commercialShowsCount, completedShowsCount };
  }, [shows, selectedMonth, selectedYear]);
  const yearlyStats = useMemo(() => {
    const monthlyBreakdown = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      let revenue = 0, expenses = 0, staffPayExpenses = 0, otherExpenses = 0, otherRevenues = 0, count = 0;
      let makeupRevenue = 0, makeupExpenses = 0, makeupCount = 0;
      let photoRevenue = 0, photoExpenses = 0, photoCount = 0;
      const staffEarnings = {}, staffShowCounts = {};
      const monthShows = [];
      shows.forEach((s) => {
        if (!s.date) return;
        const ym = parseYearMonth(s.date);
        if (ym && ym.year === selectedYear && ym.month === monthNum) {
          if (isNonCommercialPackage(s.packageType)) return;
          const totalAmt = calculateShowTotalRevenue(s);
          const oRev = calculateShowOtherRevenues(s);
          revenue += totalAmt;
          otherRevenues += oRev;
          const sPay = calculateShowStaffPay(s);
          const oExp = calculateShowOtherExpenses(s);
          const sExp = sPay + oExp;
          staffPayExpenses += sPay;
          otherExpenses += oExp;
          expenses += sExp;
          count++;
          if (s.packageType === 'Makeup') {
            makeupRevenue += totalAmt;
            makeupExpenses += sExp;
            makeupCount++;
          } else {
            photoRevenue += totalAmt;
            photoExpenses += sExp;
            photoCount++;
          }
          const profit = totalAmt - sExp;
          monthShows.push({
            ...s,
            contractAmt: Number(s.totalAmount || 0),
            otherRev: oRev,
            totalRev: totalAmt,
            staffPay: sPay,
            otherExp: oExp,
            totalExp: sExp,
            profit
          });
          const crewList = getNormalizeCrewList(s.assignedStaff);
          crewList.forEach((c) => {
            if (c.name && Number(c.pay) > 0) {
              staffEarnings[c.name] = (staffEarnings[c.name] || 0) + Number(c.pay);
              staffShowCounts[c.name] = (staffShowCounts[c.name] || 0) + 1;
            }
          });
        }
      });
      return {
        month: monthNum, revenue, otherRevenues, expenses, staffPayExpenses, otherExpenses,
        profit: revenue - expenses, count,
        photoRevenue, photoExpenses, photoProfit: photoRevenue - photoExpenses, photoCount,
        makeupRevenue, makeupExpenses, makeupProfit: makeupRevenue - makeupExpenses, makeupCount,
        staffEarnings, staffShowCounts,
        monthShows: monthShows.sort((a, b) => a.date.localeCompare(b.date))
      };
    });
    const annualSummary = monthlyBreakdown.reduce(
      (acc, curr) => ({
        totalRevenue: acc.totalRevenue + curr.revenue,
        totalOtherRevenues: acc.totalOtherRevenues + curr.otherRevenues,
        totalExpenses: acc.totalExpenses + curr.expenses,
        totalStaffPay: acc.totalStaffPay + curr.staffPayExpenses,
        totalOtherExpenses: acc.totalOtherExpenses + curr.otherExpenses,
        totalProfit: acc.totalProfit + curr.profit,
        totalShows: acc.totalShows + curr.count,
        totalPhotoShows: acc.totalPhotoShows + curr.photoCount,
        totalMakeupShows: acc.totalMakeupShows + curr.makeupCount
      }),
      {
        totalRevenue: 0, totalOtherRevenues: 0, totalExpenses: 0, totalStaffPay: 0,
        totalOtherExpenses: 0, totalProfit: 0, totalShows: 0, totalPhotoShows: 0, totalMakeupShows: 0
      }
    );
    return { monthlyBreakdown, annualSummary };
  }, [shows, selectedYear]);
  const handleExportYearlyExcel = () => {
    try {
      let csvContent = "\uFEFF";
      csvContent += `BÁO CÁO TỔNG KẾT TÀI CHÍNH NĂM ${selectedYear} - OUR JUNE STUDIO\n\n`;
      csvContent += `--- TỔNG HỢP CÁC THÁNG TRONG NĂM ---\n`;
      csvContent += `Tháng,Số lượng Show,Số Show Chụp,Số Show Makeup,Tổng Doanh Thu (VNĐ),Khoản Thu Khác (VNĐ),Chi Phí Lương Thợ (VNĐ),Chi Phí Khác (VNĐ),Tổng Chi Phí (VNĐ),Lợi Nhuận Ròng (VNĐ),Lợi Nhuận Chụp Ảnh,Lợi Nhuận Makeup\n`;
      yearlyStats.monthlyBreakdown.forEach((item) => {
        csvContent += `Tháng ${item.month},${item.count},${item.photoCount},${item.makeupCount},${item.revenue},${item.otherRevenues},${item.staffPayExpenses},${item.otherExpenses},${item.expenses},${item.profit},${item.photoProfit},${item.makeupProfit}\n`;
      });
      csvContent += `TỔNG CẢ NĂM,${yearlyStats.annualSummary.totalShows},${yearlyStats.annualSummary.totalPhotoShows},${yearlyStats.annualSummary.totalMakeupShows},${yearlyStats.annualSummary.totalRevenue},${yearlyStats.annualSummary.totalOtherRevenues},${yearlyStats.annualSummary.totalStaffPay},${yearlyStats.annualSummary.totalOtherExpenses},${yearlyStats.annualSummary.totalExpenses},${yearlyStats.annualSummary.totalProfit},,\n\n\n`;
      csvContent += `--- DANH SÁCH CHI TIẾT SHOW THEO TỪNG THÁNG TRONG NĂM ---\n\n`;
      yearlyStats.monthlyBreakdown.forEach((item) => {
        if (item.monthShows.length > 0) {
          csvContent += `THÁNG ${item.month} (${item.count} show)\n`;
          csvContent += `Ngày,Gói dịch vụ,Tên khách hàng,Trạng thái,Hợp đồng (VNĐ),Thu khác (VNĐ),Tổng doanh thu (VNĐ),Lương ekip (VNĐ),Chi phí phát sinh (VNĐ),Tổng chi phí (VNĐ),Lợi nhuận ròng (VNĐ)\n`;
          item.monthShows.forEach((show) => {
            const dateStr = show.endDate && show.endDate !== show.date ? `${show.date} -> ${show.endDate}` : show.date;
            const clientClean = (show.clientName || '').replace(/,/g, ' ');
            csvContent += `${dateStr},${show.packageType},"${clientClean}",${show.status},${show.contractAmt},${show.otherRev},${show.totalRev},${show.staffPay},${show.otherExp},${show.totalExp},${show.profit}\n`;
          });
          csvContent += `\n`;
        }
      });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `OurJune_Studio_BaoCaoNam_${selectedYear}_ChiTietShow.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Lỗi xuất Excel:", err);
    }
  };
  const getStaffYearlyShows = (staffName) => {
    if (!staffName) return [];
    const matchedShows = [];
    shows.forEach((s) => {
      if (!s.date || isNonCommercialPackage(s.packageType)) return;
      const ym = parseYearMonth(s.date);
      if (ym && ym.year === selectedYear) {
        const crewList = getNormalizeCrewList(s.assignedStaff);
        const memberItem = crewList.find(c => c.name === staffName && Number(c.pay || 0) > 0);
        if (memberItem) {
          matchedShows.push({
            id: s.id, date: s.date, endDate: s.endDate, packageType: s.packageType || 'Chụp hình',
            clientName: s.clientName || '', memberId: memberItem.id || memberItem.name,
            pay: memberItem.pay || 0, paid: !!memberItem.paid
          });
        }
      }
    });
    return matchedShows.sort((a, b) => a.date.localeCompare(b.date));
  };
  const handleToggleStaffPaid = async (showId, memberIdentifier, currentPaidStatus) => {
    const nextPaidStatus = !currentPaidStatus;
    if (selectedCalendarDay) {
      const updatedDayShows = selectedCalendarDay.shows.map(s => {
        if (s.id === showId) {
          const crewList = getNormalizeCrewList(s.assignedStaff);
          const updatedCrewList = crewList.map(c => {
            const identifier = c.id || c.name;
            if (identifier === memberIdentifier) return { ...c, paid: nextPaidStatus };
            return c;
          });
          return { ...s, assignedStaff: { crewList: updatedCrewList } };
        }
        return s;
      });
      setSelectedCalendarDay(prev => ({ ...prev, shows: updatedDayShows }));
    }
    try {
      const showObj = shows.find(s => s.id === showId);
      if (!showObj) return;
      const crewList = getNormalizeCrewList(showObj.assignedStaff);
      const updatedCrewList = crewList.map((c) => {
        const identifier = c.id || c.name;
        if (identifier === memberIdentifier) return { ...c, paid: nextPaidStatus };
        return c;
      });
      await updateDoc(doc(db, "shows", showId), { assignedStaff: { crewList: updatedCrewList } });
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái thanh toán lương:", error);
    }
  };
  const handleChangeShowPaymentStatus = async (showObj, nextStatus) => {
    if (!showObj || !nextStatus) return;
    setOpenStatusMenuShowId(null);
    const prevStatus = showObj.status || 'Chưa cọc';
    if (prevStatus === nextStatus) return;
    const totalRevenueAmt = calculateShowTotalRevenue(showObj);
    const currentDeposit = Number(showObj.depositAmount || 0);
    let nextDeposit = currentDeposit;
    if (nextStatus === 'Đã thanh toán') {
      nextDeposit = Math.max(currentDeposit, totalRevenueAmt);
      auditedPaidShowIdsRef.current.add(showObj.id);
    } else if (prevStatus === 'Đã thanh toán' && currentDeposit >= totalRevenueAmt) {
      nextDeposit = 0;
    }
    const previousSnapshot = { ...showObj };
    delete previousSnapshot.id;
    const updatedFields = {
      status: nextStatus,
      depositAmount: nextDeposit
    };
    if (selectedCalendarDay) {
      setSelectedCalendarDay(prev => {
        if (!prev) return null;
        return {
          ...prev,
          shows: prev.shows.map(s => s.id === showObj.id ? { ...s, ...updatedFields } : s)
        };
      });
    }
    try {
      await updateDoc(doc(db, "shows", showObj.id), updatedFields);
      await writeActivityLog({
        actionType: 'update',
        targetType: 'show',
        targetId: showObj.id,
        summary: `Đổi trạng thái [${showObj.packageType}] - ${showObj.clientName}`,
        detail: `Từ "${prevStatus}" → "${nextStatus}" · Ngày ${toDMY(showObj.date)}`,
        previousData: previousSnapshot
      });
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái thanh toán:", error);
    }
  };
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(selectedYear, selectedMonth - 1, 1);
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    let startDayOfWeek = firstDayOfMonth.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;
    const daysArr = [];
    const totalCells = Math.ceil((startDayOfWeek + daysInMonth) / 7) * 7;
    for (let i = 0; i < totalCells; i++) {
      if (i < startDayOfWeek) {
        const prevMonthLastDay = new Date(selectedYear, selectedMonth - 1, 0).getDate();
        const prevDayNum = prevMonthLastDay - (startDayOfWeek - i - 1);
        const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
        const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
        const dateStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(prevDayNum).padStart(2, '0')}`;
        const dayShows = shows.filter((s) => isShowOnDate(s, dateStr)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
        daysArr.push({ dayNum: prevDayNum, dateStr, isCurrentMonth: false, shows: dayShows });
      } else if (i >= startDayOfWeek + daysInMonth) {
        const nextDayNum = i - (startDayOfWeek + daysInMonth) + 1;
        const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
        const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
        const dateStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(nextDayNum).padStart(2, '0')}`;
        const dayShows = shows.filter((s) => isShowOnDate(s, dateStr)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
        daysArr.push({ dayNum: nextDayNum, dateStr, isCurrentMonth: false, shows: dayShows });
      } else {
        const dayNum = i - startDayOfWeek + 1;
        const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        const dayShows = shows.filter((s) => isShowOnDate(s, dateStr)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
        daysArr.push({ dayNum, dateStr, isCurrentMonth: true, shows: dayShows });
      }
    }
    return daysArr;
  }, [selectedMonth, selectedYear, shows]);
  const handlePrevMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(selectedYear - 1); }
    else { setSelectedMonth(selectedMonth - 1); }
  };
  const handleNextMonth = () => {
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(selectedYear + 1); }
    else { setSelectedMonth(selectedMonth + 1); }
  };
  const handlePrevYear = () => setSelectedYear((y) => y - 1);
  const handleNextYear = () => setSelectedYear((y) => y + 1);
  const buildWaitingNotes = (leadObj) => {
    const parts = [];
    if (leadObj.interestedPackage) parts.push(`Gói quan tâm: ${leadObj.interestedPackage}`);
    if ((leadObj.requirementsNote || '').trim()) parts.push(`Yêu cầu: ${leadObj.requirementsNote.trim()}`);
    if ((leadObj.promoOffer || '').trim()) parts.push(`Ưu đãi: ${leadObj.promoOffer.trim()}`);
    return parts.join(' | ');
  };
  const removeWaitingShowById = async (waitingShowId, providedToken = null) => {
    if (!waitingShowId) return;
    const existingWaiting = shows.find(s => s.id === waitingShowId);
    if (existingWaiting) {
      await deleteShowFromGoogleCalendar(existingWaiting, providedToken);
    }
    try {
      await deleteDoc(doc(db, "shows", waitingShowId));
    } catch (err) {
      console.error("Lỗi xóa lịch đợi khách:", err);
    }
  };
  const upsertWaitingShowForLead = async (leadObj, existingWaitingId = null, providedToken = null) => {
    const startDate = (leadObj.expectedDate || '').trim();
    const endDate = (leadObj.expectedEndDate || startDate).trim();
    const shouldHaveWaiting = Boolean(startDate) && (leadObj.status || 'Đang tư vấn') === 'Đang tư vấn';
    if (!shouldHaveWaiting) {
      if (existingWaitingId) {
        await removeWaitingShowById(existingWaitingId, providedToken);
      }
      return { waitingShowId: null, gCalSynced: true };
    }
    const parsedTimes = splitTimeRange(leadObj.expectedTime || '');
    const startHour = parsedTimes.startTime || '';
    const endHour = parsedTimes.endTime || '';
    const waitingPayload = {
      clientName: leadObj.clientName.trim(),
      clientPhone: (leadObj.clientPhone || '').trim(),
      date: startDate,
      endDate: endDate || startDate,
      startTime: startHour,
      endTime: endHour,
      packageType: 'Đợi khách',
      location: (leadObj.expectedLocation || '').trim(),
      assignedStaff: { crewList: [] },
      totalAmount: 0,
      depositAmount: 0,
      status: 'Chưa cọc',
      revenues: [],
      expenses: [],
      notes: buildWaitingNotes(leadObj)
    };
    let savedWaitingId = existingWaitingId;
    if (existingWaitingId) {
      const oldShow = shows.find(s => s.id === existingWaitingId);
      if (oldShow) {
        await deleteShowFromGoogleCalendar(oldShow, providedToken);
      }
      await updateDoc(doc(db, "shows", existingWaitingId), waitingPayload);
    } else {
      const docRef = await addDoc(collection(db, "shows"), waitingPayload);
      savedWaitingId = docRef.id;
      auditedPaidShowIdsRef.current.add(docRef.id);
    }
    const gCalSynced = await syncShowToGoogleCalendar(waitingPayload, providedToken);
    return { waitingShowId: savedWaitingId, gCalSynced };
  };
  const handleOpenLeadModal = (leadToEdit = null) => {
    if (leadToEdit) {
      const parsedTimes = splitTimeRange(leadToEdit.expectedTime || '');
      setEditingLead(leadToEdit);
      setLeadFormData({
        clientName: leadToEdit.clientName || '',
        clientPhone: leadToEdit.clientPhone || '',
        interestedPackage: leadToEdit.interestedPackage || '',
        expectedDate: leadToEdit.expectedDate || '',
        expectedEndDate: leadToEdit.expectedEndDate || leadToEdit.expectedDate || '',
        expectedStartTime: parsedTimes.startTime,
        expectedEndTime: parsedTimes.endTime,
        expectedLocation: leadToEdit.expectedLocation || '',
        requirementsNote: leadToEdit.requirementsNote || '',
        promoOffer: leadToEdit.promoOffer || '',
        status: leadToEdit.status || 'Đang tư vấn',
        waitingShowId: leadToEdit.waitingShowId || null
      });
    } else {
      setEditingLead(null);
      setLeadFormData({
        clientName: '',
        clientPhone: '',
        interestedPackage: '',
        expectedDate: '',
        expectedEndDate: '',
        expectedStartTime: '',
        expectedEndTime: '',
        expectedLocation: '',
        requirementsNote: '',
        promoOffer: '',
        status: 'Đang tư vấn',
        waitingShowId: null
      });
    }
    setIsLeadDatePickerOpen(false);
    setLeadPickerMonth(selectedMonth);
    setLeadPickerYear(selectedYear);
    setIsLeadModalOpen(true);
  };
  const handleSaveLead = async (e) => {
    e.preventDefault();
    if (!leadFormData.clientName.trim()) return;
    const formattedTimeRange = formatTimeRange(leadFormData.expectedStartTime, leadFormData.expectedEndTime);
    const normalizedLead = {
      clientName: leadFormData.clientName.trim(),
      clientPhone: (leadFormData.clientPhone || "").trim(),
      interestedPackage: leadFormData.interestedPackage || "",
      expectedDate: (leadFormData.expectedDate || "").trim(),
      expectedEndDate: (leadFormData.expectedEndDate || leadFormData.expectedDate || "").trim(),
      expectedTime: formattedTimeRange,
      expectedLocation: (leadFormData.expectedLocation || "").trim(),
      requirementsNote: (leadFormData.requirementsNote || "").trim(),
      promoOffer: (leadFormData.promoOffer || "").trim(),
      status: leadFormData.status || "Đang tư vấn",
      waitingShowId: editingLead?.waitingShowId || leadFormData.waitingShowId || null,
      createdAt: editingLead?.createdAt || Date.now(),
      updatedAt: Date.now()
    };
    const prevLeads = leads;
    const prevEditingLead = editingLead;
    const optimisticId = editingLead ? editingLead.id : ("temp-lead-" + Date.now());
    setLeads((prev) => {
      const next = editingLead
        ? prev.map((item) => item.id === editingLead.id ? { ...item, ...normalizedLead, id: editingLead.id } : item)
        : [{ ...normalizedLead, id: optimisticId }, ...prev];
      return [...next].sort(compareLeadsByExpectedShootTime);
    });
    setIsLeadModalOpen(false);
    setEditingLead(null);
    setLeadSearchTerm("");
    setActiveTab("leads");

    try {
      let savedLeadId = prevEditingLead ? prevEditingLead.id : null;
      if (prevEditingLead) {
        await updateDoc(doc(db, "leads", prevEditingLead.id), normalizedLead);
      } else {
        const docRef = await addDoc(collection(db, "leads"), normalizedLead);
        savedLeadId = docRef.id;
      }
      Promise.resolve().then(async () => {
        try {
          const googleToken = await getVerifiedAccessToken(false);
          const { waitingShowId: nextWaitingId, gCalSynced } = await upsertWaitingShowForLead(
            normalizedLead,
            normalizedLead.waitingShowId,
            googleToken
          );
          if (nextWaitingId !== normalizedLead.waitingShowId && savedLeadId) {
            await updateDoc(doc(db, "leads", savedLeadId), { waitingShowId: nextWaitingId });
          }
          await writeActivityLog({
            actionType: prevEditingLead ? "update" : "create",
            targetType: "lead",
            targetId: savedLeadId,
            summary: prevEditingLead
              ? `Cập nhật khách tư vấn: ${normalizedLead.clientName}`
              : `Thêm khách tư vấn: ${normalizedLead.clientName}`,
            detail: normalizedLead.expectedDate
              ? `Dự kiến: ${toDMY(normalizedLead.expectedDate)} · Đã thêm lịch Đợi khách`
              : `Gói quan tâm: ${normalizedLead.interestedPackage || ""}`
          });
          if (normalizedLead.expectedDate && !gCalSynced) {
            console.warn("Chưa đồng bộ Google Calendar cho lịch Đợi khách.");
          }
        } catch (bgErr) {
          console.error("Lỗi đồng bộ nền khách tư vấn:", bgErr);
        }
      });
    } catch (err) {
      console.error("Lỗi lưu khách hàng theo dõi:", err);
      setLeads(prevLeads);
      alert(`Có lỗi xảy ra khi lưu thông tin khách hàng: ${err?.message || err}`);
    }
  };
  const handleDeleteLead = async (leadObj) => {
    if (!leadObj) return;
    if (!window.confirm(`Xóa khách hàng "${leadObj.clientName}" khỏi danh sách theo dõi?`)) return;
    try {
      const googleToken = leadObj.waitingShowId ? await getVerifiedAccessToken(false) : null;
      if (leadObj.waitingShowId) {
        await removeWaitingShowById(leadObj.waitingShowId, googleToken);
      }
      await deleteDoc(doc(db, "leads", leadObj.id));
      await writeActivityLog({
        actionType: 'delete',
        targetType: 'lead',
        targetId: leadObj.id,
        summary: `Xóa khách tư vấn: ${leadObj.clientName}`,
        detail: leadObj.expectedDate ? `Ngày dự kiến: ${toDMY(leadObj.expectedDate)}` : ''
      });
    } catch (err) {
      console.error("Lỗi xóa khách hàng theo dõi:", err);
    }
  };
  const handleConvertLeadToShow = (leadObj) => {
    setModalOriginTab('leads');
    setEditingShow(null);
    setConvertingLead(leadObj);
    const isDirectCommercialPkg = PACKAGES.includes(leadObj.interestedPackage) && !isNonCommercialPackage(leadObj.interestedPackage);
    const parsedTimes = splitTimeRange(leadObj.expectedTime || '');
    const noteLines = [];
    if ((leadObj.requirementsNote || '').trim()) {
      noteLines.push(`Yêu cầu khách: ${leadObj.requirementsNote.trim()}`);
    }
    if ((leadObj.promoOffer || '').trim()) {
      noteLines.push(`Ưu đãi đã báo: ${leadObj.promoOffer.trim()}`);
    }
    const startDatePrefill = leadObj.expectedDate || getVietnamTodayStr();
    const endDatePrefill = leadObj.expectedEndDate || startDatePrefill;
    setShowFormData({
      clientName: leadObj.clientName || '',
      clientPhone: leadObj.clientPhone || '',
      date: startDatePrefill,
      endDate: endDatePrefill,
      startTime: parsedTimes.startTime,
      endTime: parsedTimes.endTime,
      packageType: isDirectCommercialPkg ? leadObj.interestedPackage : '',
      location: leadObj.expectedLocation || '',
      assignedStaff: { crewList: [] },
      totalAmount: 0,
      depositAmount: 0,
      status: 'Chưa cọc',
      revenues: [],
      expenses: [],
      notes: noteLines.join('\n')
    });
    const ym = parseYearMonth(startDatePrefill);
    setPickerMonth(ym ? ym.month : selectedMonth);
    setPickerYear(ym ? ym.year : selectedYear);
    setNewRevenueTitle('');
    setNewRevenueAmount('');
    setNewExpenseTitle('');
    setNewExpenseAmount('');
    setIsDateRangePickerOpen(false);
    setIsShowModalOpen(true);
  };
  const autoResizeTextarea = (el) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.max(el.scrollHeight, 54) + "px";
  };

  const handleOpenShowModal = (showToEdit = null, defaultDate = null) => {
    setModalOriginTab(activeTab);
    setConvertingLead(null);
    if (showToEdit) {
      setEditingShow(showToEdit);
      setShowFormData({
        clientName: showToEdit.clientName || '', clientPhone: showToEdit.clientPhone || '',
        date: showToEdit.date || '', endDate: showToEdit.endDate || '',
        startTime: showToEdit.startTime || '', endTime: showToEdit.endTime || '',
        packageType: showToEdit.packageType || '', location: showToEdit.location || '',
        assignedStaff: { crewList: getNormalizeCrewList(showToEdit.assignedStaff) },
        totalAmount: showToEdit.totalAmount || 0, depositAmount: showToEdit.depositAmount || 0,
        status: showToEdit.status || 'Chưa cọc',
        revenues: Array.isArray(showToEdit.revenues) ? showToEdit.revenues : [],
        expenses: Array.isArray(showToEdit.expenses) ? showToEdit.expenses : [],
        notes: showToEdit.notes || '',
        privateNotes: showToEdit.privateNotes || ''
      });
    } else {
      setEditingShow(null);
      const todayStr = defaultDate || getVietnamTodayStr();
      setShowFormData({
        clientName: '', clientPhone: '', date: todayStr, endDate: '',
        startTime: '', endTime: '', packageType: '', location: '',
        assignedStaff: { crewList: [] }, totalAmount: 0, depositAmount: 0,
        status: 'Chưa cọc', revenues: [], expenses: [], notes: '',
        privateNotes: ''
      });
    }
    setNewRevenueTitle('');
    setNewRevenueAmount('');
    setNewExpenseTitle('');
    setNewExpenseAmount('');
    setIsDateRangePickerOpen(false);
    setPickerMonth(selectedMonth);
    setPickerYear(selectedYear);
    setIsShowModalOpen(true);
  };
  const openSingleShowDetail = (targetShowId, fallbackDateStr = null, updatedShowsList = shows) => {
    const matchedShow = updatedShowsList.find(s => s.id === targetShowId);
    const effectiveDateStr = matchedShow?.date || fallbackDateStr;
    if (!effectiveDateStr) return;
    const ym = parseYearMonth(effectiveDateStr);
    if (ym) {
      setSelectedMonth(ym.month);
      setSelectedYear(ym.year);
    }
    const dayShows = updatedShowsList
      .filter((s) => isShowOnDate(s, effectiveDateStr))
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    setSelectedCalendarDay({
      dateStr: effectiveDateStr,
      shows: dayShows,
      focusedShowId: matchedShow ? matchedShow.id : null
    });
    setActiveTab('calendar');
  };
  const handleSaveShow = async (e) => {
    e.preventDefault();
    const targetDate = showFormData.date;
    const isNonComm = isNonCommercialPackage(showFormData.packageType);
    let finalRevenues = [...(showFormData.revenues || [])];
    const pendingRevTitle = (newRevenueTitle || "").trim();
    const pendingRevAmount = Number(newRevenueAmount || 0);
    if (!isNonComm && (pendingRevTitle !== "" || pendingRevAmount > 0)) {
      finalRevenues.push({
        id: "rev-" + Date.now(),
        title: pendingRevTitle || "Khoản thu khác",
        amount: pendingRevAmount
      });
    }
    let finalExpenses = [...(showFormData.expenses || [])];
    const pendingExpTitle = (newExpenseTitle || "").trim();
    const pendingExpAmount = Number(newExpenseAmount || 0);
    if (!isNonComm && (pendingExpTitle !== "" || pendingExpAmount > 0)) {
      finalExpenses.push({
        id: "exp-" + Date.now(),
        title: pendingExpTitle || "Chi phí phát sinh",
        amount: pendingExpAmount
      });
    }
    const cleanedCrewList = isNonComm
      ? []
      : getNormalizeCrewList(showFormData.assignedStaff).map((m) => ({
          ...m,
          note: (m.note || "").trim()
        }));
    const baseContractAmt = isNonComm ? 0 : Number(showFormData.totalAmount || 0);
    const computedTotalRev = isNonComm
      ? 0
      : computeTotalRevenueFromParts(showFormData.packageType, baseContractAmt, finalRevenues);
    const rawDepositAmt = isNonComm ? 0 : Number(showFormData.depositAmount || 0);
    const finalDepositAmt = !isNonComm && showFormData.status === "Đã thanh toán"
      ? Math.max(rawDepositAmt, computedTotalRev)
      : rawDepositAmt;
    const payload = {
      ...showFormData,
      clientName: (showFormData.clientName || "").trim(),
      clientPhone: (showFormData.clientPhone || "").trim(),
      startTime: (showFormData.startTime || "").trim(),
      endTime: (showFormData.endTime || "").trim(),
      location: (showFormData.location || "").trim(),
      notes: (showFormData.notes || "").trim(),
        privateNotes: (showFormData.privateNotes || "").trim(),
      totalAmount: baseContractAmt,
      depositAmount: finalDepositAmt,
      revenues: isNonComm ? [] : finalRevenues,
      expenses: isNonComm ? [] : finalExpenses,
      assignedStaff: { crewList: cleanedCrewList }
    };
    try {
      const accessToken = await getVerifiedAccessToken(true);
      if (!accessToken) {
        alert("⚠️ Phiên kết nối Google đã hết hạn. Vui lòng bấm đồng ý đăng nhập Google để hoàn tất việc lưu và đồng bộ lịch!");
        return;
      }
      const prevShows = shows;
      const prevEditingShow = editingShow;
      const prevConvertingLead = convertingLead;
      const optimisticId = prevEditingShow ? prevEditingShow.id : ("temp-show-" + Date.now());
      let updatedShows = [...shows];
      if (prevConvertingLead?.waitingShowId) {
        updatedShows = updatedShows.filter((s) => s.id !== prevConvertingLead.waitingShowId);
      }
      if (prevEditingShow) {
        auditedPaidShowIdsRef.current.add(prevEditingShow.id);
        updatedShows = updatedShows.map((s) => s.id === prevEditingShow.id ? { ...payload, id: prevEditingShow.id } : s);
      } else {
        updatedShows = [...updatedShows, { ...payload, id: optimisticId }];
      }
      setShows(updatedShows);
      setNewRevenueTitle("");
      setNewRevenueAmount("");
      setNewExpenseTitle("");
      setNewExpenseAmount("");
      setConvertingLead(null);
      setIsShowModalOpen(false);
      const activeDetailId = prevEditingShow ? prevEditingShow.id : optimisticId;
      openSingleShowDetail(activeDetailId, targetDate, updatedShows);

      let savedShowId = prevEditingShow ? prevEditingShow.id : null;
      const previousSnapshot = prevEditingShow ? { ...prevEditingShow } : null;
      if (previousSnapshot) delete previousSnapshot.id;

      if (prevEditingShow) {
        await updateDoc(doc(db, "shows", prevEditingShow.id), payload);
      } else {
        const docRef = await addDoc(collection(db, "shows"), payload);
        savedShowId = docRef.id;
        auditedPaidShowIdsRef.current.add(docRef.id);
        setShows((curr) => curr.map((s) => s.id === optimisticId ? { ...s, id: docRef.id } : s));
        setSelectedCalendarDay((prev) => {
          if (!prev) return null;
          const nextShows = prev.shows.map((s) => s.id === optimisticId ? { ...s, id: docRef.id } : s);
          const nextFocused = prev.focusedShowId === optimisticId ? docRef.id : prev.focusedShowId;
          return { ...prev, shows: nextShows, focusedShowId: nextFocused };
        });
      }

      Promise.resolve().then(async () => {
        try {
          if (prevConvertingLead?.waitingShowId) {
            await removeWaitingShowById(prevConvertingLead.waitingShowId, accessToken);
          }
          if (prevEditingShow) {
            await deleteShowFromGoogleCalendar(prevEditingShow, accessToken);
          }
          if (prevConvertingLead) {
            await updateDoc(doc(db, "leads", prevConvertingLead.id), {
              status: "Đã chốt show",
              interestedPackage: payload.packageType || prevConvertingLead.interestedPackage || "",
              expectedDate: payload.date || prevConvertingLead.expectedDate || "",
              expectedEndDate: payload.endDate || payload.date || prevConvertingLead.expectedEndDate || "",
              waitingShowId: null
            });
          }
          const syncSuccess = await syncShowToGoogleCalendar(payload, accessToken);
          if (!syncSuccess) {
            console.warn("Chưa thể đẩy lịch lên Google Calendar.");
          }
          await writeActivityLog({
            actionType: prevEditingShow ? "update" : "create",
            targetType: "show",
            targetId: savedShowId,
            summary: prevEditingShow
              ? `Sửa lịch [${payload.packageType}] - ${payload.clientName}`
              : `Thêm lịch [${payload.packageType}] - ${payload.clientName}`,
            detail: prevEditingShow
              ? `Ngày ${toDMY(payload.date)}${payload.endDate && payload.endDate !== payload.date ? ` → ${toDMY(payload.endDate)}` : ""} · Trạng thái: ${payload.status}`
              : `Ngày ${toDMY(payload.date)}${payload.endDate && payload.endDate !== payload.date ? ` → ${toDMY(payload.endDate)}` : ""}${payload.location ? ` · ${payload.location}` : ""}`,
            ...(previousSnapshot ? { previousData: previousSnapshot } : {})
          });
        } catch (bgErr) {
          console.error("Lỗi đồng bộ nền show:", bgErr);
        }
      });
      return prevShows;
    } catch (error) {
      console.error("Lỗi lưu show:", error);
      alert(`Có lỗi xảy ra khi lưu lịch: ${error?.message || error}`);
    }
  };
  const handleDeleteShow = async (id, targetDate = null) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa lịch này?")) return;
    const prevShows = shows;
    const prevSelectedDay = selectedCalendarDay;
    const showToDelete = shows.find((s) => s.id === id);
    const snapshot = showToDelete ? { ...showToDelete } : null;
    if (snapshot) delete snapshot.id;

    const remainingShows = shows.filter((s) => s.id !== id);
    setShows(remainingShows);
    if (selectedCalendarDay) {
      if (selectedCalendarDay.focusedShowId === id) {
        setSelectedCalendarDay(null);
      } else if (targetDate) {
        const remainingDayShows = remainingShows
          .filter((s) => isShowOnDate(s, targetDate))
          .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
        setSelectedCalendarDay((prev) => prev ? { ...prev, shows: remainingDayShows } : null);
      }
    }

    try {
      await deleteDoc(doc(db, "shows", id));
      Promise.resolve().then(async () => {
        try {
          if (showToDelete) {
            await deleteShowFromGoogleCalendar(showToDelete);
            await writeActivityLog({
              actionType: "delete",
              targetType: "show",
              targetId: id,
              summary: `Xóa lịch [${showToDelete.packageType}] - ${showToDelete.clientName}`,
              detail: `Ngày ${toDMY(showToDelete.date)}${showToDelete.endDate && showToDelete.endDate !== showToDelete.date ? ` → ${toDMY(showToDelete.endDate)}` : ""} · HĐ: ${formatCurrency(calculateShowTotalRevenue(showToDelete))}`,
              previousData: snapshot
            });
          }
        } catch (bgErr) {
          console.error("Lỗi đồng bộ nền khi xóa show:", bgErr);
        }
      });
    } catch (error) {
      console.error("Lỗi xóa show:", error);
      setShows(prevShows);
      setSelectedCalendarDay(prevSelectedDay);
      alert(`Có lỗi xảy ra khi xóa lịch: ${error?.message || error}`);
    }
  };
  
  useEffect(() => {
    if (!returnToNotifAfterShowDetail) return;
    if (selectedCalendarDay || isShowModalOpen) {
      if (!hasShownDetailFromLog) setHasShownDetailFromLog(true);
      return;
    }
    if (hasShownDetailFromLog) {
      setHasShownDetailFromLog(false);
      setReturnToNotifAfterShowDetail(false);
      setIsNotificationOpen(true);
    }
  }, [selectedCalendarDay, isShowModalOpen, returnToNotifAfterShowDetail, hasShownDetailFromLog]);

  const handleOpenShowFromLog = (logItem) => {
    if (!logItem || logItem.targetType !== "show" || logItem.actionType === "delete") return;
    const list = Array.isArray(shows) ? shows : [];
    const matchedShow = list.find(
      (s) => s && (s.id === logItem.targetId || (logItem.previousData && s.id === logItem.previousData.id))
    );
    if (!matchedShow) {
      alert("Không tìm thấy show này trong danh sách hiện tại (có thể đã bị xóa).");
      return;
    }
    setReturnToNotifAfterShowDetail(true);
    setHasShownDetailFromLog(false);
    setIsNotificationOpen(false);
    openSingleShowDetail(matchedShow.id, matchedShow.date || matchedShow.startDate || null);
  };

  const handleRestoreShowFromLog = async (logItem) => {
    if (logItem == null || logItem.previousData == null || logItem.targetType !== "show") return;
    setRestoringLogId(logItem.id);
    try {
      const restoredPayload = sanitizeForFirestore(logItem.previousData);
      if (logItem.targetId) { await setDoc(doc(db, "shows", logItem.targetId), restoredPayload); } else { await addDoc(collection(db, "shows"), restoredPayload); }
      if (restoredPayload.date) { await syncShowToGoogleCalendar(restoredPayload); }
      await writeActivityLog({ actionType: "restore", targetType: "show", targetId: logItem.targetId || null, summary: "Khôi phục lịch [" + restoredPayload.packageType + "] - " + restoredPayload.clientName, detail: "Khôi phục về bản ngày " + toDMY(restoredPayload.date) + " (" + logItem.timeLabel + ")" });
      alert("Đã khôi phục lịch \"" + restoredPayload.clientName + "\" (" + toDMY(restoredPayload.date) + ") thành công!");
    } catch (err) { console.error("Lỗi khôi phục lịch:", err); alert("Không thể khôi phục lịch này. Vui lòng thử lại."); } finally { setRestoringLogId(null); }
  };
  const handleAddRevenue = () => {
    const trimmedTitle = (newRevenueTitle || '').trim();
    const parsedAmount = Number(newRevenueAmount || 0);
    if (!trimmedTitle && parsedAmount <= 0) return;
    const newRev = {
      id: 'rev-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      title: trimmedTitle || 'Khoản thu khác',
      amount: parsedAmount
    };
    setShowFormData(prev => ({ ...prev, revenues: [...(prev.revenues || []), newRev] }));
    setNewRevenueTitle('');
    setNewRevenueAmount('');
  };
  const handleRemoveRevenue = (id) => {
    setShowFormData(prev => ({ ...prev, revenues: (prev.revenues || []).filter((item) => item.id !== id) }));
  };
  const handleAddExpense = () => {
    const trimmedTitle = (newExpenseTitle || '').trim();
    const parsedAmount = Number(newExpenseAmount || 0);
    if (!trimmedTitle && parsedAmount <= 0) return;
    const newExp = {
      id: 'exp-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      title: trimmedTitle || 'Chi phí phát sinh',
      amount: parsedAmount
    };
    setShowFormData(prev => ({ ...prev, expenses: [...(prev.expenses || []), newExp] }));
    setNewExpenseTitle('');
    setNewExpenseAmount('');
  };
  const handleRemoveExpense = (id) => {
    setShowFormData(prev => ({ ...prev, expenses: (prev.expenses || []).filter((item) => item.id !== id) }));
  };
  const handleOpenStaffModal = (staffToEdit = null) => {
    if (staffToEdit) {
      setEditingStaff(staffToEdit);
      setStaffFormData({ name: staffToEdit.name || '', role: staffToEdit.role || 'Photo', phone: staffToEdit.phone || '' });
    } else {
      setEditingStaff(null);
      setStaffFormData({ name: '', role: 'Photo', phone: '' });
    }
    setIsStaffModalOpen(true);
  };
  const handleSaveStaff = async (e) => {
    e.preventDefault();
    if (!staffFormData.name.trim()) return;
    const prevStaff = staffList;
    const prevEditingStaff = editingStaff;
    const staffPayload = {
      name: staffFormData.name.trim(),
      role: staffFormData.role || "Photo",
      phone: (staffFormData.phone || "").trim()
    };
    const optimisticId = prevEditingStaff ? prevEditingStaff.id : ("temp-staff-" + Date.now());
    setStaffList((prev) => prevEditingStaff
      ? prev.map((st) => st.id === prevEditingStaff.id ? { ...st, ...staffPayload, id: prevEditingStaff.id } : st)
      : [...prev, { ...staffPayload, id: optimisticId }]
    );
    setStaffFormData({ name: "", role: "Photo", phone: "" });
    setEditingStaff(null);
    setIsStaffModalOpen(false);

    try {
      let savedId = prevEditingStaff ? prevEditingStaff.id : null;
      if (prevEditingStaff) {
        await updateDoc(doc(db, "staff", prevEditingStaff.id), staffPayload);
      } else {
        const docRef = await addDoc(collection(db, "staff"), staffPayload);
        savedId = docRef.id;
      }
      writeActivityLog({
        actionType: prevEditingStaff ? "update" : "create",
        targetType: "staff",
        targetId: savedId,
        summary: prevEditingStaff ? `Sửa nhân sự: ${staffPayload.name}` : `Thêm nhân sự: ${staffPayload.name}`,
        detail: `Vị trí: ${staffPayload.role} · SĐT: ${staffPayload.phone || ""}`
      }).catch((err) => console.error("Lỗi ghi log nhân sự:", err));
    } catch (error) {
      console.error("Lỗi lưu nhân sự:", error);
      setStaffList(prevStaff);
      alert(`Có lỗi xảy ra khi lưu nhân sự: ${error?.message || error}`);
    }
  };
  const handleDeleteStaff = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa nhân sự này?")) return;
    const prevStaff = staffList;
    const targetStaff = staffList.find((s) => s.id === id);
    setStaffList((prev) => prev.filter((s) => s.id !== id));
    try {
      await deleteDoc(doc(db, "staff", id));
      if (targetStaff) {
        writeActivityLog({
          actionType: "delete",
          targetType: "staff",
          targetId: id,
          summary: `Xóa nhân sự: ${targetStaff.name}`,
          detail: `Vị trí: ${targetStaff.role}`
        }).catch((err) => console.error("Lỗi ghi log xóa nhân sự:", err));
      }
    } catch (error) {
      console.error("Lỗi xóa nhân sự:", error);
      setStaffList(prevStaff);
      alert(`Có lỗi xảy ra khi xóa nhân sự: ${error?.message || error}`);
    }
  };
  const getStatusBadgeClasses = (status) => {
    switch (status) {
      case 'Chưa cọc':
        return 'bg-[#f0eae1] text-[#7a6e62] border-[#dcd2c4]';
      case 'Đã cọc':
        return 'bg-[#e8dfd2] text-[#4a4036] border-[#d0c4b4]';
      case 'Đã thanh toán':
        return 'bg-[#e6f4ea] text-[#137333] border-[#ceead6]';
      default:
        return 'bg-[#f0eae1] text-[#7a6e62] border-[#dcd2c4]';
    }
  };
  const renderCalendarStatusIndicator = (status) => {
    switch (status) {
      case 'Chưa cọc': return <span className="text-[8px] px-1.5 py-0.2 bg-[#f0eae1] text-[#7a6e62] rounded font-semibold border border-[#dcd2c4]">Chưa cọc</span>;
      case 'Đã cọc': return <span className="text-[8px] px-1.5 py-0.2 bg-[#e8dfd2] text-[#4a4036] rounded font-semibold border border-[#d0c4b4]">Đã cọc</span>;
      case 'Đã thanh toán': return <span className="text-[8px] px-1.5 py-0.2 bg-[#e6f4ea] text-[#137333] rounded font-semibold border border-[#ceead6]">Đã thanh toán</span>;
      default: return null;
    }
  };
  const mediaStaffList = useMemo(() => {
    return staffList.filter(st => {
      const r = (st.role || '').toLowerCase();
      return r.includes('photo') || r.includes('quay') || r.includes('film') || r.includes('media');
    });
  }, [staffList]);
  const makeupStaffList = useMemo(() => {
    return staffList.filter(st => {
      const r = (st.role || '').toLowerCase();
      return r.includes('makeup') || r.includes('tóc') || r.includes('hair') || r.includes('trang điểm');
    });
  }, [staffList]);
  const otherStaffList = useMemo(() => {
    const mediaIds = new Set(mediaStaffList.map(s => s.id));
    const makeupIds = new Set(makeupStaffList.map(s => s.id));
    return staffList.filter(st => !mediaIds.has(st.id) && !makeupIds.has(st.id));
  }, [staffList, mediaStaffList, makeupStaffList]);
  const selectedSyncDeleteCount = useMemo(
    () => syncDeletePrompt.candidates.filter(c => c.selected).length,
    [syncDeletePrompt.candidates]
  );
  const visibleDetailShows = useMemo(() => {
    if (!selectedCalendarDay) return [];
    if (selectedCalendarDay.focusedShowId) {
      const exactShow = shows.find(s => s.id === selectedCalendarDay.focusedShowId)
        || selectedCalendarDay.shows.find(s => s.id === selectedCalendarDay.focusedShowId);
      return exactShow ? [exactShow] : [];
    }
    return selectedCalendarDay.shows || [];
  }, [selectedCalendarDay, shows]);
  return (
    <div
      style={{ backgroundColor: isDarkMode ? '#141210' : '#f7f4ef' }}
      className={`${isDarkMode ? 'ojs-dark' : ''} min-h-dvh w-full bg-[#f7f4ef] text-[#2c2621] font-sans pb-24 selection:bg-[#e0d6c8] transition-colors duration-200`} style={activeTab === 'calendar' ? { backgroundColor: '#ffffff', borderColor: '#dcd2c4' } : undefined}
    >
      <style>{`
        .ojs-scroll {
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
        }
        .ojs-dark,
        .ojs-dark .bg-\\[\\#f7f4ef\\] {
          background-color: #141210 !important;
        }
        .ojs-dark .bg-\\[\\#f7f4ef\\]\\/60 {
          background-color: rgba(20, 18, 16, 0.72) !important;
        }
        .ojs-dark .bg-\\[\\#f7f4ef\\]\\/70 {
          background-color: rgba(20, 18, 16, 0.8) !important;
        }
        .ojs-dark .bg-\\[\\#f7f4ef\\]\\/50 {
          background-color: rgba(20, 18, 16, 0.65) !important;
        }
        .ojs-dark .bg-\\[\\#f7f4ef\\]\\/40 {
          background-color: rgba(20, 18, 16, 0.55) !important;
        }
        .ojs-dark .bg-\\[\\#ffffff\\] {
          background-color: #1e1b18 !important;
        }
        .ojs-dark .bg-\\[\\#f2ede6\\] {
          background-color: #27231f !important;
        }
        .ojs-dark .bg-\\[\\#f0eae1\\] {
          background-color: #2c2722 !important;
        }
        .ojs-dark .bg-\\[\\#e8dfd2\\] {
          background-color: #352f29 !important;
        }
        .ojs-dark .bg-\\[\\#e2dbd0\\] {
          background-color: #3c352e !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#faf8f5\\]:hover,
        .ojs-dark .hover\\:bg-\\[\\#fcfbf9\\]:hover {
          background-color: #26221e !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#f2ede6\\]:hover {
          background-color: #312c27 !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#e8dfd2\\]:hover {
          background-color: #3b342e !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#f7f4ef\\]:hover {
          background-color: #25211d !important;
        }
        .ojs-dark .border-\\[\\#e6dfd5\\] {
          border-color: #302b26 !important;
        }
        .ojs-dark .border-\\[\\#dcd2c4\\] {
          border-color: #3d3630 !important;
        }
        .ojs-dark .border-\\[\\#d0c4b4\\] {
          border-color: #4b423b !important;
        }
        .ojs-dark .border-\\[\\#f2ede6\\] {
          border-color: #2b2622 !important;
        }
        .ojs-dark .text-\\[\\#1c1815\\],
        .ojs-dark .text-\\[\\#2c2621\\] {
          color: #f4efe8 !important;
        }
        .ojs-dark .text-\\[\\#4a4036\\] {
          color: #d6cdc2 !important;
        }
        .ojs-dark .text-\\[\\#635950\\],
        .ojs-dark .text-\\[\\#7a6e62\\],
        .ojs-dark .text-\\[\\#85786c\\] {
          color: #a69b8e !important;
        }
        .ojs-dark .text-\\[\\#a89f91\\] {
          color: #776d62 !important;
        }
        .ojs-dark .hover\\:text-\\[\\#1c1815\\]:hover {
          color: #ffffff !important;
        }
        .ojs-dark .bg-\\[\\#2c2621\\] {
          background-color: #e7dfd4 !important;
          color: #181512 !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#4a4036\\]:hover {
          background-color: #d5c9ba !important;
        }
        .ojs-dark .text-\\[\\#f9f6f0\\] {
          color: #181512 !important;
        }
        .ojs-dark .text-\\[\\#137333\\] {
          color: #4ade80 !important;
        }
        .ojs-dark .bg-\\[\\#e6f4ea\\] {
          background-color: rgba(22, 101, 52, 0.28) !important;
        }
        .ojs-dark .bg-\\[\\#e6f4ea\\]\\/50,
        .ojs-dark .bg-\\[\\#e6f4ea\\]\\/40 {
          background-color: rgba(22, 101, 52, 0.2) !important;
        }
        .ojs-dark .border-\\[\\#ceead6\\] {
          border-color: rgba(74, 222, 128, 0.35) !important;
        }
        .ojs-dark .hover\\:bg-\\[\\#ceead6\\]:hover {
          background-color: rgba(22, 101, 52, 0.42) !important;
        }
        .ojs-dark .text-\\[\\#a51d24\\],
        .ojs-dark .text-rose-700,
        .ojs-dark .text-rose-800 {
          color: #fda4af !important;
        }
        .ojs-dark .bg-\\[\\#fdf2f2\\] {
          background-color: rgba(153, 27, 27, 0.28) !important;
        }
        .ojs-dark .border-\\[\\#fecaca\\] {
          border-color: rgba(252, 165, 165, 0.35) !important;
        }
        .ojs-dark .bg-purple-100 {
          background-color: rgba(126, 34, 206, 0.28) !important;
          color: #e9d5ff !important;
          border-color: rgba(192, 132, 252, 0.35) !important;
        }
        .ojs-dark .bg-amber-100,
        .ojs-dark .bg-amber-50 {
          background-color: rgba(180, 83, 9, 0.28) !important;
          color: #fde68a !important;
          border-color: rgba(251, 191, 36, 0.35) !important;
        }
        .ojs-dark .text-amber-800,
        .ojs-dark .text-amber-900 {
          color: #fcd34d !important;
        }
        .ojs-dark .bg-blue-50 {
          background-color: rgba(29, 78, 216, 0.28) !important;
          color: #bfdbfe !important;
          border-color: rgba(96, 165, 250, 0.35) !important;
        }
        .ojs-dark .text-blue-900 {
          color: #bfdbfe !important;
        }
        .ojs-dark .bg-rose-50 {
          background-color: rgba(159, 18, 57, 0.28) !important;
          color: #fecdd3 !important;
          border-color: rgba(251, 113, 133, 0.35) !important;
        }
        .ojs-dark .bg-rose-50\\/60 {
          background-color: rgba(159, 18, 57, 0.2) !important;
        }
        .ojs-dark .text-rose-900 {
          color: #fecdd3 !important;
        }
        .ojs-dark .border-rose-200 {
          border-color: rgba(251, 113, 133, 0.35) !important;
        }
        .ojs-dark .bg-emerald-50 {
          background-color: rgba(6, 95, 70, 0.3) !important;
          color: #a7f3d0 !important;
          border-color: rgba(52, 211, 153, 0.35) !important;
        }
        .ojs-dark .text-emerald-900 {
          color: #a7f3d0 !important;
        }
        .ojs-dark .border-emerald-200 {
          border-color: rgba(52, 211, 153, 0.35) !important;
        }
                .ojs-dark .text-\[\#1c1815\] span,
     .ojs-dark .font-bold.text-\[\#1c1815\] + span {
       color: #f4efe8 !important;
     }
     .ojs-dark button svg {
       color: currentColor;
     }
             .ojs-dark .truncate,
     .ojs-dark .truncate span,
     .ojs-dark .font-bold.text-\[\#1c1815\],
     .ojs-dark .font-bold.text-\[\#1c1815\] * {
       color: #f4efe8 !important;
     }
     .ojs-dark .bg-\[\#2c2621\] svg,
     .ojs-dark .bg-\[\#2c2621\] span {
       color: #181512 !important;
     }
             .ojs-dark .ojs-crew-name,
     .ojs-dark .ojs-crew-name * {
       color: #f4efe8 !important;
     }
     .ojs-dark input,
        .ojs-dark select,
        .ojs-dark textarea {
          color-scheme: dark;
      `}
   </style>
      <header className="bg-[#ffffff] border-b border-[#e6dfd5] sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-3 py-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 shrink-0">
 <span className="shrink-0 whitespace-nowrap font-sans font-bold text-sm sm:text-base tracking-tight text-[#1c1815] ">OUR JUNE</span>
              <span className="hidden xs:inline-block text-[9px] sm:text-[10px] bg-[#f0eae1] text-[#635950] font-semibold px-1.5 sm:px-2 py-0.5 rounded-md uppercase tracking-wider border border-[#dcd2c4] shrink-0">STUDIO</span>
            </div>
 <div className="flex items-center justify-end gap-2 shrink-0 py-0.5">
          <button
                type="button"
                onClick={() => setIsDarkMode(prev => !prev)}
                aria-label={isDarkMode ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                title={isDarkMode ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#f7f4ef] text-[#635950] border border-[#dcd2c4] hover:bg-[#e8dfd2] hover:text-[#1c1815] transition shrink-0"
              >
                {isDarkMode ? (
                  <Icons.Sun className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Icons.Moon className="w-3.5 h-3.5 text-[#4a4036]" />
                )}
              </button>
              <button
                type="button"
                onClick={handleOpenNotifications}
                className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#f7f4ef] text-[#635950] border border-[#dcd2c4] hover:bg-[#e8dfd2] hover:text-[#1c1815] transition shrink-0"
                title="Xem lịch sử thêm, sửa, xóa trên web và khôi phục nếu cần"
              >
                <Icons.Bell className="w-3.5 h-3.5 text-[#635950] stroke-[1.75] shrink-0" />
                {unreadLogsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 inline-flex items-center justify-center rounded-full bg-rose-600 text-white text-[9px] font-bold leading-none">
                    {unreadLogsCount > 99 ? '99+' : unreadLogsCount}
                  </span>
                )}
              </button>
              {isGoogleConnected ? (
                <button
                  type="button"
                  onClick={handleSmartSyncWithGoogle}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#e6f4ea] text-[#137333] border border-[#ceead6] hover:bg-[#ceead6] transition text-xs font-bold shrink-0"
                  title="Đã kết nối Google Calendar — bấm để đồng bộ lịch ngay"
                >
                  <span><span className="leading-none">↻</span></span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#fdf2f2] text-[#991b1b] border border-[#fecaca] animate-pulse transition text-xs font-bold shrink-0"
                  title="Chưa kết nối Google Calendar — bấm để kết nối ngay"
                >
                  <span><span className="leading-none">!</span></span>
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 bg-[#f2ede6] p-1.5 rounded-xl border border-[#e6dfd5]">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              <button onClick={() => setActiveTab('calendar')} className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium ${activeTab === 'calendar' ? 'bg-[#ffffff] text-[#1c1815] font-semibold border border-[#dcd2c4] shadow-2xs' : 'text-[#635950] hover:text-[#1c1815]'}`}>
                <Icons.Calendar className="w-3.5 h-3.5 text-[#85786c]" />
                <span>Lịch</span>
              </button>
              <button onClick={() => setActiveTab('leads')} className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium ${activeTab === 'leads' ? 'bg-[#ffffff] text-[#1c1815] font-semibold border border-[#dcd2c4] shadow-2xs' : 'text-[#635950] hover:text-[#1c1815]'}`} style={activeTab === 'leads' ? { backgroundColor: '#ffffff', borderColor: '#dcd2c4' } : undefined}>
                <Icons.UserCheck className="w-3.5 h-3.5 text-[#85786c]" />
                <span>Khách Hàng</span>
              </button>
              <button onClick={() => setActiveTab('analytics')} className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium ${activeTab === 'analytics' ? 'bg-[#ffffff] text-[#1c1815] font-semibold border border-[#dcd2c4] shadow-2xs' : 'text-[#635950] hover:text-[#1c1815]'}`} style={activeTab === 'analytics' ? { backgroundColor: '#ffffff', borderColor: '#dcd2c4' } : undefined}>
                <Icons.TrendingUp className="w-3.5 h-3.5 text-[#137333]" />
                <span>Thống Kê</span>
              </button>
              <button onClick={() => setActiveTab('staff')} className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium ${activeTab === 'staff' ? 'bg-[#ffffff] text-[#1c1815] font-semibold border border-[#dcd2c4] shadow-2xs' : 'text-[#635950] hover:text-[#1c1815]'}`} style={activeTab === 'staff' ? { backgroundColor: '#ffffff', borderColor: '#dcd2c4' } : undefined}>
                <Icons.Users className="w-3.5 h-3.5 text-[#85786c]" />
                <span>Ekip</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1 pt-1 border-t border-[#e6dfd5]">
              <button
    type="button"
    onClick={() => setShowQuoteModal(true)}
    className="py-1 px-2 rounded-md bg-[#ffffff] border border-[#dcd2c4] text-[#635950] hover:text-[#1c1815] hover:bg-[#faf8f5] transition-all flex items-center justify-center gap-1 text-[11px] font-semibold text-center truncate cursor-pointer"
    title="Mở bảng copy Báo giá nhanh"
  >
    <span>💰 Báo giá</span>
  </button>
              <a
                href="https://shotpik.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="py-1 px-2 rounded-md bg-[#ffffff] border border-[#dcd2c4] text-[#635950] hover:text-[#1c1815] hover:bg-[#faf8f5] transition-all flex items-center justify-center gap-1 text-[11px] font-semibold text-center truncate"
                title="Mở Album trả khách"
              >
                <span>📂 Album</span>
              </a>
              <a
                href="https://www.ourjunestudio.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="py-1 px-2 rounded-md bg-[#ffffff] border border-[#dcd2c4] text-[#635950] hover:text-[#1c1815] hover:bg-[#faf8f5] transition-all flex items-center justify-center gap-1 text-[11px] font-semibold text-center truncate"
                title="Mở Web chính thức"
              >
                <span>🌐 Web chính</span>
              </a>
              <a
                href="https://ourjunestudio.shotpik.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="py-1 px-2 rounded-md bg-[#ffffff] border border-[#dcd2c4] text-[#635950] hover:text-[#1c1815] hover:bg-[#faf8f5] transition-all flex items-center justify-center gap-1 text-[11px] font-semibold text-center truncate"
                title="Mở Portfolio Ảnh Film"
              >
                <span>🎞️ Film</span>
              </a>
            </div>
            {activeTab !== 'leads' && (
              <div className="pt-1 border-t border-[#e6dfd5] flex items-center justify-between gap-2">
                {activeTab === 'calendar' ? (
                  <div className="flex-1 flex items-center justify-between bg-[#ffffff] px-2 py-1 rounded-lg border border-[#dcd2c4]">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="p-1 rounded-md hover:bg-[#f2ede6] text-[#4a4036] transition"
                      title="Tháng trước"
                    >
                      <Icons.ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-[#1c1815] text-center select-none">
                      Tháng {selectedMonth} / {selectedYear}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="p-1 rounded-md hover:bg-[#f2ede6] text-[#4a4036] transition"
                      title="Tháng sau"
                    >
                      <Icons.ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-between bg-[#ffffff] px-2 py-1 rounded-lg border border-[#dcd2c4]">
                    <button
                      type="button"
                      onClick={handlePrevYear}
                      className="p-1 rounded-md hover:bg-[#f2ede6] text-[#4a4036] transition"
                      title="Năm trước"
                    >
                      <Icons.ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-[#1c1815] text-center select-none">
                      Năm {selectedYear}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextYear}
                      className="p-1 rounded-md hover:bg-[#f2ede6] text-[#4a4036] transition"
                      title="Năm sau"
                    >
                      <Icons.ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-2.5 sm:px-6 pt-3 space-y-3">
        {activeTab === 'calendar' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <div className="bg-[#ffffff] px-2.5 py-2 rounded-lg border border-[#e6dfd5] shadow-2xs flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#635950] uppercase tracking-wider shrink-0">Show T{selectedMonth}</span>
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <span className="text-sm sm:text-base font-bold text-[#1c1815]">{monthStats.count}</span>
                <span className="text-[10px] whitespace-nowrap font-semibold bg-[#e6f4ea] text-[#137333] px-1.5 py-0.5 rounded border border-[#ceead6]">{monthStats.completedShowsCount} xong</span>
              </div>
            </div>
          <div className="bg-[#ffffff] px-2.5 py-2 rounded-lg border border-[#e6dfd5] shadow-2xs flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#635950] uppercase tracking-wider">Doanh thu</span>
              <div>
                <span className="text-xs sm:text-sm whitespace-nowrap font-bold text-[#1c1815] text-right whitespace-nowrap">{formatCurrencyCompact(monthStats.totalRevenue)}</span>
                
              </div>
            </div>
          <div className="bg-[#ffffff] px-2.5 py-2 rounded-lg border border-[#e6dfd5] shadow-2xs flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#a51d24] uppercase tracking-wider">Chi phí</span>
              <div>
                <span className="text-xs sm:text-sm whitespace-nowrap font-bold text-[#a51d24] text-right whitespace-nowrap">{formatCurrencyCompact(monthStats.totalExpenses)}</span>
              </div>
            </div>
          <div className="bg-[#ffffff] px-2.5 py-2 rounded-lg border border-[#e6dfd5] shadow-2xs flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#137333] uppercase tracking-wider">Lợi nhuận</span>
              <div>
                <span className="text-xs sm:text-sm whitespace-nowrap font-bold text-[#137333] text-right whitespace-nowrap">{formatCurrencyCompact(monthStats.netProfit)}</span>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'calendar' && (
          <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-3 sm:p-2.5 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
              <h2 className="text-sm font-bold text-[#1c1815]">Tháng {selectedMonth} / {selectedYear}</h2>
              <div className="hidden sm:flex items-center gap-3 text-xs font-normal text-[#635950] flex-wrap">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Ngày nghỉ</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Đợi khách</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#1d4ed8]"></span> Gặp khách</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#9f1239]"></span> Makeup</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#166534]"></span> Show Chụp Hình</span>
              </div>
            </div>
            <div className="w-full overflow-x-auto md:overflow-y-visible ojs-scroll" style={{ overflowY: "visible" }}>
              <div className="grid grid-cols-7 border-b border-[#e6dfd5] text-center pb-2 min-w-[320px]">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((dayName, idx) => (<div key={idx} className="text-xs font-semibold text-[#635950]">{dayName}</div>))}
              </div>
              <div className="grid grid-cols-7 border-l border-t border-[#e6dfd5] min-w-[320px]" style={{ touchAction: "pan-x pan-y" }} onWheel={(e) => {
            if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && typeof window !== "undefined") {
              window.scrollBy({ top: e.deltaY, left: 0, behavior: "auto" });
            }
          }}>
                {calendarDays.map((cell, idx) => {
                  const todayStr = getVietnamTodayStr();
                  const isToday = cell.dateStr === todayStr;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (cell.dateStr) {
                          setSelectedCalendarDay({ dateStr: cell.dateStr, shows: cell.shows, focusedShowId: null });
                        }
                      }}
                      className={`min-h-[105px] sm:min-h-[135px] p-1 border-r border-b border-[#e6dfd5] flex flex-col justify-start transition ${cell.isCurrentMonth ? 'bg-[#ffffff] hover:bg-[#fcfbf9] font-normal' : 'bg-[#f7f4ef]/60'} cursor-pointer`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className={`w-6 h-6 sm:w-5.5 sm:h-5.5 flex items-center justify-center rounded-full text-[11px] sm:text-xs font-medium ${isToday ? 'bg-[#2c2621] text-[#f9f6f0] font-bold shadow-2xs' : cell.isCurrentMonth ? 'text-[#1c1815]' : 'text-[#a89f91]'} cursor-pointer`}>{cell.dayNum}</span>
                        {(() => {
                          const lunarInfo = getLunarInfoVN(cell.dateStr);
                          if (!lunarInfo) return null;
                          const label = formatLunarCompactLabel(cell.dateStr);
                          const isFirstLunarDay = lunarInfo.lunarDay === 1;
                          return (
                            <span
                              className={`text-[9px] sm:text-[10px] leading-none px-1 py-0.5 rounded ${isFirstLunarDay ? 'font-semibold text-[#9f1239] bg-rose-50/90' : cell.isCurrentMonth ? 'text-[#8c7f72]' : 'text-[#b8b0a4]'}`}
                              title={`Âm lịch: ${lunarInfo.lunarDay}/${lunarInfo.lunarMonth}${lunarInfo.lunarLeap ? ' (nhuận)' : ''}`}
                            >
                              {label}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="space-y-1 overflow-hidden">
                        {cell.shows.map((show) => {
                          const isOff = show.packageType === 'Ngày nghỉ';
                          const isAsk = show.packageType === 'Đợi khách';
                          const isTryDress = isNonCommercialPackage(show.packageType) && !isOff;
                          const isMakeupOnly = show.packageType === 'Makeup';
                          const bgStyle = isOff ? 'bg-purple-100 text-purple-900 font-bold border border-purple-300' : isAsk ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300' : isTryDress ? 'bg-blue-50 text-blue-900 font-semibold border border-blue-200' : isMakeupOnly ? 'bg-rose-50 text-rose-900 font-semibold border border-rose-200' : 'bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200';
                          const hasMultiDays = show.endDate && show.endDate !== show.date;
                          const isStartDate = show.date === cell.dateStr;
                          const isEndDate = show.endDate === cell.dateStr;
                          return (
                            <div
                              key={show.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCalendarDay({
                                  dateStr: cell.dateStr,
                                  shows: cell.shows,
                                  focusedShowId: show.id
                                });
                              }}
                              className={`px-1.5 py-1 text-[9px] sm:text-[10px] leading-tight ${bgStyle} ${hasMultiDays ? (isStartDate ? 'rounded-l-md ml-0.5' : isEndDate ? 'rounded-r-md mr-0.5' : 'rounded-none mx-[-4px]') : 'rounded-md'} space-y-0.5 hover:brightness-95 transition`}
                              title={`${show.clientName} (${show.packageType}) - ${show.status || 'Chưa cọc'}`}
                            >
                              {isStartDate || !hasMultiDays ? (
                                <>
                                  <div className="font-bold uppercase tracking-tighter opacity-95 break-words flex items-center justify-between gap-1">
                                    <span>{show.packageType} {hasMultiDays && `(Ngày đầu)`}</span>
                                  </div>
                                  <div className="font-medium break-words whitespace-normal">{show.clientName}</div>
                                  {!isNonCommercialPackage(show.packageType) && (
                                    <div className="pt-0.5">
                                      {renderCalendarStatusIndicator(show.status)}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-center opacity-85 font-bold truncate">{isEndDate ? '➔ Hết' : '...'}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'leads' && (
          <div className="space-y-3">
            <div className="bg-[#ffffff] p-3 rounded-xl border border-[#e6dfd5] shadow-2xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[#635950] uppercase tracking-wider">Đang tư vấn:</span>
                <span className="text-sm font-bold text-[#1c1815]">{leadSummaryStats.consultingCount}</span>
              </div>
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
                <div className="relative flex-1 max-w-md">
                  <Icons.Search className="w-4 h-4 absolute left-3 top-2.5 text-[#635950]" />
                  <input
                    type="text"
                    placeholder="Tìm tên khách, SĐT, gói quan tâm, lưu ý, ưu đãi..."
                    value={leadSearchTerm}
                    onChange={(e) => setLeadSearchTerm(e.target.value)}
                    style={{ fontSize: '16px' }}
                    className="w-full pl-9 pr-3 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg text-xs font-medium focus:outline-none text-[#1c1815]"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isAuditingWaitingLeads}
                    onClick={handleAuditWaitingShowsToLeads}
                    className="bg-[#f7f4ef] hover:bg-[#e8dfd2] text-[#1c1815] border border-[#dcd2c4] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50 whitespace-nowrap"
                    title="Quét toàn bộ lịch Đợi khách trên tab Lịch và nhập vào tab Khách Hàng"
                  >
                    <span>{isAuditingWaitingLeads ? 'Đang rà soát...' : '↻ Rà soát'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenLeadModal(null)}
                    className="bg-[#2c2621] hover:bg-[#4a4036] text-[#f9f6f0] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <Icons.Plus className="w-4 h-4 text-[#dcd2c4]" /> Thêm khách
                  </button>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {filteredLeads.length === 0 ? (
                <div className="bg-[#ffffff] p-8 rounded-xl border border-[#e6dfd5] text-center space-y-2">
                  <p className="text-[#635950] font-medium text-xs">Chưa có khách hàng đang tư vấn nào trong danh sách.</p>
                  <button
                    type="button"
                    onClick={() => handleOpenLeadModal(null)}
                    className="text-xs font-semibold text-[#1c1815] hover:underline whitespace-nowrap"
                  >
                    + Thêm khách tư vấn mới ngay
                  </button>
                </div>
              ) : (
                filteredLeads.map((lead) => {
                  const clientTel = sanitizeTelHref(lead.clientPhone);
                  const badgeClass = getLeadPackageBadgeClass(lead.interestedPackage);
                  const dateRangeText = lead.expectedDate
                    ? (lead.expectedEndDate && lead.expectedEndDate !== lead.expectedDate
                      ? `${new Date(`${lead.expectedDate}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${lead.expectedEndDate}T00:00:00`).toLocaleDateString("en-GB")}`
                      : new Date(`${lead.expectedDate}T00:00:00`).toLocaleDateString("en-GB"))
                    : '';
                  return (
                    <div key={lead.id} className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 shadow-2xs space-y-3 hover:border-[#dcd2c4] transition">
              <div className="flex items-center justify-between gap-2 border-b border-[#e6dfd5] pb-2.5">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <h3 className="font-bold text-sm sm:text-base text-[#1c1815] truncate">{lead.clientName}</h3>
                          {lead.interestedPackage && (
                            <span className={`font-bold text-[11px] border px-2 py-0.5 rounded-md ${badgeClass}`}>
                              {lead.interestedPackage}
                            </span>
                          )}
                        </div>
                <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConvertLeadToShow(lead)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-semibold transition flex items-center gap-1"
                            title="Chuyển thông tin khách sang mẫu tạo Show mới"
                          >
                            <span className="leading-none">✓</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenLeadModal(lead)}
                            className="p-1.5 bg-[#f7f4ef] hover:bg-[#e8dfd2] rounded-lg text-[#635950] text-xs font-medium flex items-center gap-1 border border-[#dcd2c4]"
                          >
                            <Icons.Edit className="w-3.5 h-3.5" /> Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead)}
                            className="p-1.5 bg-[#f7f4ef] hover:bg-rose-50 rounded-lg text-rose-700 text-xs font-medium border border-rose-200"
                          >
                            <Icons.Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[#635950] font-medium">
                            <span>📞 SĐT: {lead.clientPhone || ''}</span>
                            {clientTel && (
                              <a
                                href={`tel:${clientTel}`}
                                className="inline-flex items-center justify-center p-1 rounded-md bg-[#e6f4ea] text-[#137333] border border-[#ceead6] hover:bg-[#ceead6] transition"
                                title={`Gọi cho ${lead.clientName}`}
                              >
                                <Icons.Phone className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          {dateRangeText && (
                            <p className="text-[#1c1815] font-semibold">📅 Ngày dự định: {dateRangeText}</p>
                          )}
                          {(lead.expectedTime || lead.expectedLocation) && (
                            <p className="text-[#4a4036]">
                              {lead.expectedTime ? `⏰ ${lead.expectedTime}` : ''}
                              {lead.expectedTime && lead.expectedLocation ? ' · ' : ''}
                              {lead.expectedLocation ? `📍 ${lead.expectedLocation}` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 md:col-span-2 bg-[#f7f4ef]/70 p-2.5 rounded-lg border border-[#e6dfd5] space-y-1">
                          <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">Lưu Ý & Yêu Cầu Của Khách:</span>
                          <p className="text-[#1c1815] leading-relaxed whitespace-pre-wrap">
                            {lead.requirementsNote || ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 sm:p-5 shadow-lg space-y-3">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#e6dfd5] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#1c1815]">Tổng Kết Tài Chính Cả Năm {selectedYear}</h2>
                  <p className="text-xs text-[#635950]">Tổng hợp toàn bộ hoạt động kinh doanh trong năm</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold bg-[#f2ede6] text-[#4a4036] px-3 py-1 rounded-full border border-[#dcd2c4]">{yearlyStats.annualSummary.totalShows} cả năm</span>
                  <span className="text-xs font-semibold bg-emerald-50 text-emerald-900 px-3 py-1 rounded-full border border-emerald-200">{yearlyStats.annualSummary.totalPhotoShows} chụp</span>
                  <span className="text-xs font-semibold bg-rose-50 text-rose-900 px-3 py-1 rounded-full border border-rose-200">{yearlyStats.annualSummary.totalMakeupShows} makeup</span>
                  <button onClick={handleExportYearlyExcel} className="bg-[#f7f4ef] border border-[#dcd2c4] hover:bg-[#e8dfd2] text-[#137333] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-2xs cursor-pointer">
                    <Icons.Download className="w-4 h-4" /><span>Xuất Excel Báo Cáo Năm (Kèm Chi Tiết Show)</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#f7f4ef]/60 p-2.5 rounded-xl border border-[#e6dfd5] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#635950] font-medium uppercase tracking-wider">Tổng Doanh Thu Năm</span>
                  <div className="text-sm sm:text-base font-bold text-[#1c1815] shrink-0 whitespace-nowrap">{formatCurrency(yearlyStats.annualSummary.totalRevenue)}</div>
                </div>
                <div className="bg-[#f7f4ef]/60 p-2.5 rounded-xl border border-[#e6dfd5] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#a51d24] font-medium uppercase tracking-wider">Tổng Chi Phí Năm</span>
                  <div className="text-sm sm:text-base font-bold text-[#a51d24] shrink-0 whitespace-nowrap">{formatCurrency(yearlyStats.annualSummary.totalExpenses)}</div>
                </div>
                <div className="bg-[#f7f4ef]/60 p-2.5 rounded-xl border border-[#e6dfd5] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#137333] font-medium uppercase tracking-wider">Tổng Lợi Nhuận Ròng Năm</span>
                  <div className="text-sm sm:text-base font-bold text-[#137333] shrink-0 whitespace-nowrap">{formatCurrency(yearlyStats.annualSummary.totalProfit)}</div>
                </div>
              </div>
            </div>
            <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 sm:p-6 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#1c1815]">Chi Tiết Theo Từng Tháng</h3>
                <p className="text-xs text-[#635950] font-medium">Bấm vào từng tháng để xem chi tiết lợi nhuận dịch vụ</p>
              </div>
              <div className="space-y-3">
                {yearlyStats.monthlyBreakdown.map((item) => {
                  const maxRevenue = Math.max(...yearlyStats.monthlyBreakdown.map((m) => m.revenue), 1);
                  const revPercent = Math.min((item.revenue / maxRevenue) * 100, 100);
                  const isExpanded = expandedAnalyticsMonth === item.month;
                  const staffListEntries = Object.entries(item.staffEarnings || {});
                  return (
                    <div key={item.month} className={`bg-[#ffffff] rounded-xl border transition-all ${isExpanded ? 'border-[#dcd2c4] shadow-xs' : 'border-[#e6dfd5] hover:border-[#dcd2c4]'}`}>
                      <div onClick={() => setExpandedAnalyticsMonth(isExpanded ? null : item.month)} className="p-3 sm:p-2.5 space-y-2 cursor-pointer">
                        <div className="flex flex-col sm:flex-row justify-between text-xs font-bold text-[#1c1815] gap-1">
                          <div className="flex items-center gap-2">
                            <span>Tháng {item.month} ({item.count} show)</span>
                            <span className="text-[10px] font-semibold text-[#4a4036] bg-[#f2ede6] px-2 py-0.5 rounded-full border border-[#dcd2c4]">{isExpanded ? '▲ Thu gọn' : '▼ Xem chi tiết'}</span>
                          </div>
                          <div className="flex gap-3 text-xs font-semibold">
                            <span className="text-[#1c1815]">Doanh thu: {formatCurrencyCompact(item.revenue)}</span>
                            <span className="text-[#a51d24]">Chi phí: {formatCurrencyCompact(item.expenses)}</span>
                            <span className="text-[#137333]">Lợi nhuận: {formatCurrencyCompact(item.profit)}</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-[#f7f4ef] rounded-full overflow-hidden border border-[#e6dfd5]">
                          <div style={{ width: `${revPercent}%` }} className="h-full bg-[#85786c] rounded-full transition-all duration-300" />
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="border-t border-[#e6dfd5] p-2.5 space-y-4 bg-[#f7f4ef]/40 text-xs">
                          <div className="space-y-2">
                            <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">Lợi Nhuận Theo Mảng Dịch Vụ Tháng {item.month}</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="bg-[#ffffff] p-3 rounded-xl border border-[#e6dfd5] flex justify-between items-center">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-[#4a4036]">Lợi Nhuận Chụp Ảnh</span>
                                    <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-900 px-1.5 py-0.5 rounded border border-emerald-200">{item.photoCount} show</span>
                                  </div>
                                  <span className="text-[10px] text-[#635950] block mt-0.5">Doanh thu: {formatCurrencyCompact(item.photoRevenue)}</span>
                                </div>
                                <span className="font-bold text-[#137333] text-sm">{formatCurrency(item.photoProfit)}</span>
                              </div>
                              <div className="bg-[#ffffff] p-3 rounded-xl border border-[#e6dfd5] flex justify-between items-center">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-[#4a4036]">Lợi Nhuận Makeup</span>
                                    <span className="text-[10px] font-semibold bg-rose-50 text-rose-900 px-1.5 py-0.5 rounded border border-rose-200">{item.makeupCount} show</span>
                                  </div>
                                  <span className="text-[10px] text-[#635950] block mt-0.5">Doanh thu: {formatCurrencyCompact(item.makeupRevenue)}</span>
                                </div>
                                <span className="font-bold text-[#137333] text-sm">{formatCurrency(item.makeupProfit)}</span>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">Thống Kê Show & Lương Ekip Trong Tháng</span>
                            {staffListEntries.length === 0 ? (<p className="text-[#a89f91] italic">Không có dữ liệu nhân sự.</p>) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {staffListEntries.map(([name, totalPay]) => {
                                  const showCount = item.staffShowCounts[name] || 0;
                                  return (
                                    <div key={name} className="bg-[#ffffff] p-2.5 rounded-lg border border-[#e6dfd5] flex flex-col justify-between space-y-1">
                                      <div className="flex justify-between items-center"><span className="font-bold text-[#4a4036]">👤 {name}</span><span className="text-[10px] font-semibold bg-[#f2ede6] text-[#4a4036] px-2 py-0.5 rounded-full border border-[#dcd2c4]">{showCount} show</span></div>
                                      <div className="flex justify-between items-center pt-1 border-t border-[#f2ede6]"><span className="text-[#635950] text-[11px]">Tổng lương:</span><span className="font-bold text-rose-700">{formatCurrency(totalPay)}</span></div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'staff' && (
          <div className="space-y-4">
              
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 sm:p-5 shadow-2xs space-y-3">
                <div className="flex justify-between items-center border-b border-[#e6dfd5] pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1d4ed8]"></span>
                    <h3 className="font-bold text-xs uppercase tracking-wider text-[#1c1815]">Bộ Phận Media & Quay Chụp</h3>
                  </div>
                  <span className="text-[10px] font-semibold bg-[#f2ede6] text-[#4a4036] px-2.5 py-0.5 rounded-full border border-[#dcd2c4]">{mediaStaffList.length} nhân sự</span>
                </div>
                {mediaStaffList.length === 0 ? (
                  <p className="text-xs text-[#a89f91] italic py-4 text-center">Chưa có nhân sự nào trong bộ phận này.</p>
                ) : (
                  <div className="space-y-2.5">
                    {mediaStaffList.map((st) => (
                      <div key={st.id} className="bg-[#f7f4ef]/50 p-3 rounded-lg border border-[#e6dfd5] flex justify-between items-center transition group hover:border-[#b5a799]">
                        <div className="flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <h4 onClick={() => setSelectedStaffForModal(st)} className="font-bold text-xs text-[#1c1815] group-hover:text-[#137333] transition flex items-center gap-1.5 cursor-pointer">
                              <span>📷</span> {st.name} <span className="text-[10px] text-[#137333] font-normal">(Xem lịch & lương ➔)</span>
                            </h4>
                          </div>
                          <span className="text-[10px] font-semibold bg-[#ffffff] text-[#4a4036] px-2 py-0.5 rounded-md mt-1 inline-block border border-[#dcd2c4]">{st.role}</span>
                          {st.phone && <p className="text-[11px] text-[#635950] mt-1">SĐT: {st.phone}</p>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {st.phone ? (
                            <a href={`tel:${sanitizeTelHref(st.phone)}`} className="p-1.5 hover:bg-[#e6f4ea] rounded-lg text-[#137333] border border-[#ceead6] transition" title={`Gọi cho ${st.name}`}>
                              <Icons.Phone className="w-4 h-4" />
                            </a>
                          ) : (
                            <span className="p-1.5 text-[#a89f91] opacity-50 cursor-not-allowed" title="Chưa có SĐT"><Icons.Phone className="w-4 h-4" /></span>
                          )}
                          <button onClick={() => handleOpenStaffModal(st)} className="p-1.5 hover:bg-[#ffffff] rounded-lg text-[#635950] border border-[#dcd2c4]" title="Sửa"><Icons.Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteStaff(st.id)} className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-700 border border-rose-200" title="Xóa"><Icons.Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 sm:p-5 shadow-2xs space-y-3">
                <div className="flex justify-between items-center border-b border-[#e6dfd5] pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#9f1239]"></span>
                    <h3 className="font-bold text-xs uppercase tracking-wider text-[#1c1815]">Bộ Phận Makeup & Làm Tóc</h3>
                  </div>
                  <span className="text-[10px] font-semibold bg-[#f2ede6] text-[#4a4036] px-2.5 py-0.5 rounded-full border border-[#dcd2c4]">{makeupStaffList.length} nhân sự</span>
                </div>
                {makeupStaffList.length === 0 ? (
                  <p className="text-xs text-[#a89f91] italic py-4 text-center">Chưa có nhân sự nào trong bộ phận này.</p>
                ) : (
                  <div className="space-y-2.5">
                    {makeupStaffList.map((st) => (
                      <div key={st.id} className="bg-[#f7f4ef]/50 p-3 rounded-lg border border-[#e6dfd5] flex justify-between items-center transition group hover:border-[#b5a799]">
                        <div className="flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <h4 onClick={() => setSelectedStaffForModal(st)} className="font-bold text-xs text-[#1c1815] group-hover:text-[#137333] transition flex items-center gap-1.5 cursor-pointer">
                              <span>💄</span> {st.name} <span className="text-[10px] text-[#137333] font-normal">(Xem lịch & lương ➔)</span>
                            </h4>
                          </div>
                          <span className="text-[10px] font-semibold bg-[#ffffff] text-[#4a4036] px-2 py-0.5 rounded-md mt-1 inline-block border border-[#dcd2c4]">{st.role}</span>
                          {st.phone && <p className="text-[11px] text-[#635950] mt-1">SĐT: {st.phone}</p>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {st.phone ? (
                            <a href={`tel:${sanitizeTelHref(st.phone)}`} className="p-1.5 hover:bg-[#e6f4ea] rounded-lg text-[#137333] border border-[#ceead6] transition" title={`Gọi cho ${st.name}`}>
                              <Icons.Phone className="w-4 h-4" />
                            </a>
                          ) : (
                            <span className="p-1.5 text-[#a89f91] opacity-50 cursor-not-allowed" title="Chưa có SĐT"><Icons.Phone className="w-4 h-4" /></span>
                          )}
                          <button onClick={() => handleOpenStaffModal(st)} className="p-1.5 hover:bg-[#ffffff] rounded-lg text-[#635950] border border-[#dcd2c4]" title="Sửa"><Icons.Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteStaff(st.id)} className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-700 border border-rose-200" title="Xóa"><Icons.Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {otherStaffList.length > 0 && (
              <div className="bg-[#ffffff] rounded-xl border border-[#e6dfd5] p-2.5 sm:p-5 shadow-2xs space-y-3">
                <div className="flex justify-between items-center border-b border-[#e6dfd5] pb-2.5">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#635950]">Bộ Phận Khác / Freelance Hỗ Trợ</h3>
                  <span className="text-[10px] font-semibold bg-[#f2ede6] text-[#4a4036] px-2.5 py-0.5 rounded-full border border-[#dcd2c4]">{otherStaffList.length} nhân sự</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {otherStaffList.map((st) => (
                    <div key={st.id} className="bg-[#f7f4ef]/50 p-3 rounded-lg border border-[#e6dfd5] flex justify-between items-center">
                      <div className="flex-1 pr-2">
                        <h4 onClick={() => setSelectedStaffForModal(st)} className="font-bold text-xs text-[#1c1815] cursor-pointer hover:underline">👤 {st.name}</h4>
                        <span className="text-[10px] font-semibold bg-[#ffffff] text-[#4a4036] px-2 py-0.5 rounded-md mt-1 inline-block border border-[#dcd2c4]">{st.role}</span>
                        {st.phone && <p className="text-[11px] text-[#635950] mt-1">SĐT: {st.phone}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {st.phone && <a href={`tel:${sanitizeTelHref(st.phone)}`} className="p-1.5 text-[#137333]"><Icons.Phone className="w-4 h-4" /></a>}
                        <button onClick={() => handleOpenStaffModal(st)} className="p-1.5 text-[#635950]"><Icons.Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDeleteStaff(st.id)} className="p-1.5 text-rose-700"><Icons.Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      <button
              onClick={() => (activeTab === 'staff' ? handleOpenStaffModal(null) : activeTab === 'leads' ? handleOpenLeadModal(null) : handleOpenShowModal())}
        className="fixed bottom-6 right-6 z-40 bg-[#2c2621] hover:bg-[#4a4036] text-[#f9f6f0] p-2.5 rounded-2xl shadow-lg flex items-center justify-center transition-transform active:scale-95"
              title={activeTab === 'staff' ? 'Thêm nhân sự mới' : activeTab === 'leads' ? 'Thêm khách tư vấn mới' : 'Tạo lịch chụp mới'}
      >
        <Icons.Plus className="w-5 h-5 stroke-[2.5]" />
      </button>
      {isLeadModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1c1815]/60 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
              <div>
                <h3 className="font-bold text-xs text-[#1c1815]">
                  {editingLead ? 'Chỉnh Sửa Khách Đang Tư Vấn' : 'Thêm Khách Hàng Đang Tư Vấn'}
                </h3>
                <p className="text-[10px] text-[#635950]">
                  Có ngày dự định đặt lịch sẽ tự thêm vào lịch <strong>Đợi khách</strong> bên tab Lịch.
                </p>
              </div>
              <button onClick={() => setIsLeadModalOpen(false)} className="text-[#635950] hover:text-[#1c1815]"><Icons.X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveLead} autoComplete="off" className="ojs-scroll p-2.5 sm:p-2.5 space-y-2.5 overflow-y-auto flex-1 text-[11px]">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#4a4036]">Tên Khách Hàng *</label>
                <input
                  type="text"
                  required
                  value={leadFormData.clientName}
                  onChange={(e) => setLeadFormData({ ...leadFormData, clientName: e.target.value })}
                  style={{ fontSize: '16px' }}
                  className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Số Điện Thoại</label>
                  <input
                    type="text"
                    value={leadFormData.clientPhone}
                    onChange={(e) => setLeadFormData({ ...leadFormData, clientPhone: e.target.value })}
                    style={{ fontSize: '16px' }}
                    className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Gói Quan Tâm</label>
                  <select
                    value={leadFormData.interestedPackage}
                    onChange={(e) => setLeadFormData({ ...leadFormData, interestedPackage: e.target.value })}
                    style={{ fontSize: '16px' }}
                    className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                  >
                    <option value="">-- Chưa chọn / Đang hỏi --</option>
                    {PACKAGES.filter((p) => p !== 'Ngày nghỉ' && p !== 'Đợi khách').map((pkg) => (
                      <option key={pkg} value={pkg}>{pkg}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1 relative">
                <label className="block text-[11px] font-bold text-[#4a4036]">Ngày Dự Định Đặt Lịch (Tự thêm lịch Đợi khách)</label>
                <div
                  onClick={() => setIsLeadDatePickerOpen(!isLeadDatePickerOpen)}
                  className="w-full px-3 py-2 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] flex items-center justify-between cursor-pointer hover:border-[#137333] transition"
                >
                  <div className="flex items-center gap-2">
                    <Icons.Calendar className="w-4 h-4 text-[#635950]" />
                    <span>
                      {leadFormData.expectedDate
                        ? `${new Date(`${leadFormData.expectedDate}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${leadFormData.expectedEndDate || leadFormData.expectedDate}T00:00:00`).toLocaleDateString("en-GB")}`
                        : ''}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#137333] bg-[#ffffff] px-2 py-0.5 rounded border border-[#dcd2c4]">Chọn lịch ▾</span>
                </div>
                {leadFormData.expectedDate && (
                  <button
                    type="button"
                    onClick={() => setLeadFormData({ ...leadFormData, expectedDate: '', expectedEndDate: '' })}
                    className="text-[10px] text-rose-700 hover:underline mt-0.5 inline-block"
                  >
                    ✕ Xóa ngày dự định
                  </button>
                )}
                {isLeadDatePickerOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 bg-[#ffffff] border border-[#dcd2c4] rounded-2xl shadow-2xl p-2.5 w-full sm:w-[340px] space-y-3">
                    <div className="flex justify-between items-center border-b border-[#e6dfd5] pb-2">
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => { if (leadPickerMonth === 1) { setLeadPickerMonth(12); setLeadPickerYear(leadPickerYear - 1); } else { setLeadPickerMonth(leadPickerMonth - 1); } }} className="p-1 rounded hover:bg-[#f2ede6] text-[#635950]"><Icons.ChevronLeft className="w-4 h-4" /></button>
                        <span className="font-bold text-xs text-[#1c1815]">Tháng {leadPickerMonth} / {leadPickerYear}</span>
                        <button type="button" onClick={() => { if (leadPickerMonth === 12) { setLeadPickerMonth(1); setLeadPickerYear(leadPickerYear + 1); } else { setLeadPickerMonth(leadPickerMonth + 1); } }} className="p-1 rounded hover:bg-[#f2ede6] text-[#635950]"><Icons.ChevronRight className="w-4 h-4" /></button>
                      </div>
                      <button type="button" onClick={() => setIsLeadDatePickerOpen(false)} className="text-xs text-[#635950] hover:text-[#1c1815]">✕ Đóng</button>
                    </div>
                    <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#635950] mb-1">
                      {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => <span key={i}>{d}</span>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-xs">
                      {(() => {
                        const firstDay = new Date(leadPickerYear, leadPickerMonth - 1, 1);
                        const numDays = new Date(leadPickerYear, leadPickerMonth, 0).getDate();
                        let startDow = firstDay.getDay() - 1;
                        if (startDow === -1) startDow = 6;
                        const cells = [];
                        for (let i = 0; i < startDow; i++) { cells.push(<div key={'lead-empty-' + i} />); }
                        for (let d = 1; d <= numDays; d++) {
                          const dateStr = `${leadPickerYear}-${String(leadPickerMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                          const isStart = leadFormData.expectedDate === dateStr;
                          const isEnd = leadFormData.expectedEndDate === dateStr;
                          const isInRange = leadFormData.expectedDate && leadFormData.expectedEndDate && dateStr > leadFormData.expectedDate && dateStr < leadFormData.expectedEndDate;
                          let btnStyle = "bg-[#f7f4ef] text-[#1c1815] hover:bg-[#e8dfd2]";
                          if (isStart || isEnd) btnStyle = "bg-[#2c2621] text-[#f9f6f0] font-bold shadow-xs";
                          else if (isInRange) btnStyle = "bg-[#e2dbd0] text-[#1c1815]";
                          cells.push(
                            <button
                              key={dateStr}
                              type="button"
                              onClick={() => {
                                if (!leadFormData.expectedDate || (leadFormData.expectedDate && leadFormData.expectedEndDate && leadFormData.expectedEndDate !== leadFormData.expectedDate)) {
                                  setLeadFormData({ ...leadFormData, expectedDate: dateStr, expectedEndDate: dateStr });
                                } else if (dateStr < leadFormData.expectedDate) {
                                  setLeadFormData({ ...leadFormData, expectedDate: dateStr, expectedEndDate: dateStr });
                                } else {
                                  setLeadFormData({ ...leadFormData, expectedEndDate: dateStr });
                                  setIsLeadDatePickerOpen(false);
                                }
                              }}
                              className={`py-1.5 rounded-md font-semibold transition ${btnStyle}`}
                            >
                              {d}
                            </button>
                          );
                        }
                        return cells;
                      })()}
                    </div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Giờ Bắt Đầu</label>
                  <input
                    type="time"
                    value={leadFormData.expectedStartTime}
                    onChange={(e) => setLeadFormData({ ...leadFormData, expectedStartTime: e.target.value })}
                    style={{ fontSize: '16px' }}
                    className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Giờ Kết Thúc</label>
                  <input
                    type="time"
                    value={leadFormData.expectedEndTime}
                    onChange={(e) => setLeadFormData({ ...leadFormData, expectedEndTime: e.target.value })}
                    style={{ fontSize: '16px' }}
                    className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#4a4036]">Địa Điểm Dự Kiến</label>
                <input
                  type="text"
                  value={leadFormData.expectedLocation}
                  onChange={(e) => setLeadFormData({ ...leadFormData, expectedLocation: e.target.value })}
                  style={{ fontSize: '16px' }}
                  className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#4a4036]">Lưu Ý Yêu Cầu Của Khách Hàng</label>
                <textarea
                  rows={2}
                  value={leadFormData.requirementsNote}
                  onChange={(e) => setLeadFormData({ ...leadFormData, requirementsNote: e.target.value })}
                  style={{ fontSize: '16px' }}
                  className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#4a4036]">Ưu Đãi / Khuyến Mãi (Nếu Có)</label>
                <input
                  type="text"
                  value={leadFormData.promoOffer}
                  onChange={(e) => setLeadFormData({ ...leadFormData, promoOffer: e.target.value })}
                  style={{ fontSize: '16px' }}
                  className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#137333] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#e6dfd5]">
                <button type="button" onClick={() => setIsLeadModalOpen(false)} className="px-3 py-1.5 border border-[#dcd2c4] rounded-lg text-[#635950]">Hủy</button>
                <button type="submit" className="px-3.5 py-1.5 bg-[#2c2621] text-[#f9f6f0] rounded-lg font-semibold">Lưu Khách Hàng</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {isNotificationOpen && (
        <div className="fixed inset-0 z-[75] bg-[#1c1815]/55 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[88dvh]">
            <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
              <div>
                <h3 className="font-bold text-sm text-[#1c1815]">Thông Báo & Nhật Ký Thao Tác</h3>
                <p className="text-xs text-[#635950] mt-0.5">
                  Theo dõi lịch sử thêm, sửa, xóa trên web và bấm <strong>Khôi phục</strong> nếu thao tác nhầm.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNotificationOpen(false)}
                className="text-[#635950] hover:text-[#1c1815] p-1"
              >
                <Icons.X className="w-5 h-5" />
              </button>
            </div>
            <div className="ojs-scroll p-2.5 space-y-2.5 overflow-y-auto flex-1 text-xs">
              {activityLogs.length === 0 ? (
                <p className="text-center text-[#635950] italic py-8">Chưa có thông báo thao tác nào được ghi nhận.</p>
              ) : (
                activityLogs.map((log) => {
                  const badgeMap = {
                    create: { text: 'Thêm mới', cls: 'bg-[#e6f4ea] text-[#137333] border-[#ceead6]' },
                    update: { text: 'Chỉnh sửa', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
                    delete: { text: 'Đã xóa', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
                    restore: { text: 'Đã khôi phục', cls: 'bg-blue-50 text-blue-900 border-blue-200' }
                  };
                  const badge = badgeMap[log.actionType] || { text: log.actionType, cls: 'bg-[#f2ede6] text-[#4a4036] border-[#dcd2c4]' };
                  const canRestore = log.targetType === 'show' && log.previousData && (log.actionType === 'update' || log.actionType === 'delete');
                  return (
                    <div key={log.id} className="p-3 rounded-xl border border-[#e6dfd5] bg-[#f7f4ef]/50 flex items-start justify-between gap-2.5">
                      <div
                        onClick={() => handleOpenShowFromLog(log)}
                        className={`space-y-1 min-w-0 flex-1 ${log.targetType === 'show' && log.actionType !== 'delete' ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''}`}
                        title={log.targetType === 'show' && log.actionType !== 'delete' ? 'Bấm để xem chi tiết show' : undefined}
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badge.cls}`}>{badge.text}</span>
                          <span className="text-[11px] text-[#635950] font-medium">{formatLogTimeDMY(log.timeLabel, log.timestamp)}</span>
                        </div>
                        <div className="font-bold text-[#1c1815] break-words">{normalizeDisplayDates(log.summary)}</div>
                        {log.detail && <div className="text-[11px] text-[#4a4036] break-words">{normalizeDisplayDates(log.detail)}</div>}
                      </div>
                      {canRestore && (
                        <button
                          type="button"
                          disabled={restoringLogId === log.id}
                          onClick={(e) => { e.stopPropagation(); handleRestoreShowFromLog(log); }}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#2c2621] hover:bg-[#4a4036] text-[#f9f6f0] text-[11px] font-semibold transition disabled:opacity-50"
                          title="Khôi phục lại dữ liệu lịch trước khi sửa/xóa"
                        >
                          {restoringLogId === log.id ? 'Đang khôi phục...' : 'Khôi phục'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="p-3 bg-[#ffffff] border-t border-[#e6dfd5] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsNotificationOpen(false)}
                className="px-4 py-1.5 bg-[#2c2621] text-[#f9f6f0] rounded-xl text-xs font-semibold hover:bg-[#4a4036]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {syncDeletePrompt.isOpen && (
        <div className="fixed inset-0 z-[70] bg-[#1c1815]/55 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[88dvh]">
            <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
              <div>
                <h3 className="font-bold text-sm text-[#1c1815]">Xác Nhận Xóa Lịch Trên Google Calendar</h3>
                <p className="text-xs text-[#635950] mt-0.5">
                  Đã thêm mới <strong className="text-[#137333]">{syncDeletePrompt.addedCount}</strong> lịch. Vui lòng kiểm tra kỹ và bỏ chọn lịch quan trọng bạn muốn giữ lại:
                </p>
              </div>
              <button
                disabled={syncDeletePrompt.isExecuting}
                onClick={() => setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false })}
                className="text-[#635950] hover:text-[#1c1815] p-1 disabled:opacity-40"
              >
                <Icons.X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-2 bg-[#f7f4ef] border-b border-[#e6dfd5] flex items-center justify-between text-xs shrink-0">
              <span className="font-semibold text-[#4a4036]">
                Đang chọn xóa: <strong className="text-rose-700">{selectedSyncDeleteCount}</strong> / {syncDeletePrompt.candidates.length} lịch
              </span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => toggleAllSyncCandidates(true)} className="font-semibold text-[#1c1815] hover:underline">Chọn tất cả</button>
                <button type="button" onClick={() => toggleAllSyncCandidates(false)} className="font-semibold text-[#635950] hover:underline">Bỏ chọn tất cả</button>
              </div>
            </div>
            <div className="ojs-scroll p-2.5 space-y-2 overflow-y-auto flex-1 text-xs">
              {syncDeletePrompt.candidates.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                    item.selected
                      ? 'bg-rose-50/60 border-rose-200'
                      : 'bg-[#f7f4ef]/60 border-[#e6dfd5] opacity-75'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={!!item.selected}
                    onChange={() => toggleSyncCandidate(item.id)}
                    className="mt-0.5 w-4 h-4 rounded accent-rose-700 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[#1c1815] break-words">{item.summary}</div>
                    <div className="flex items-center gap-2 flex-wrap mt-1 text-[11px] text-[#635950]">
                      <span>📅 {item.startStr}</span>
                      <span className="px-1.5 py-0.2 rounded bg-[#ffffff] border border-[#dcd2c4] font-semibold text-[#4a4036]">
                        {item.reason}
                      </span>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="p-2.5 bg-[#ffffff] border-t border-[#e6dfd5] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={syncDeletePrompt.isExecuting}
                onClick={() => setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false })}
                className="px-3.5 py-1.5 border border-[#dcd2c4] rounded-xl text-xs font-semibold text-[#4a4036] hover:bg-[#f7f4ef] disabled:opacity-40"
              >
                Không xóa lịch nào
              </button>
              <button
                type="button"
                disabled={syncDeletePrompt.isExecuting}
                onClick={handleConfirmDeleteSyncEvents}
                className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50"
              >
                {syncDeletePrompt.isExecuting
                  ? 'Đang xóa...'
                  : `Xác nhận xóa (${selectedSyncDeleteCount})`}
              </button>
            </div>
          </div>
        </div>
      )}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1c1815]/60 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
              <h3 className="font-bold text-sm text-[#1c1815]">{editingStaff ? 'Chỉnh Sửa Thông Tin Nhân Sự' : 'Thêm Nhân Sự Mới'}</h3>
              <button onClick={() => setIsStaffModalOpen(false)} className="text-[#635950] hover:text-[#1c1815]"><Icons.X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveStaff} autoComplete="off" className="ojs-scroll p-2.5 space-y-3 overflow-y-auto flex-1 text-xs">
              <div>
                <label className="block font-bold text-[#4a4036] mb-1">Tên Nhân Sự *</label>
                <input type="text" required value={staffFormData.name} onChange={(e) => setStaffFormData({ ...staffFormData, name: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815]" />
              </div>
              <div>
                <label className="block font-bold text-[#4a4036] mb-1">Vị Trí Chuyên Môn</label>
                <select value={staffFormData.role} onChange={(e) => setStaffFormData({ ...staffFormData, role: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815]">
                  <option value="Photo">Photo</option>
                  <option value="Quay phim">Quay phim</option>
                  <option value="Makeup">Makeup</option>
                  <option value="Làm tóc">Làm tóc</option>
                  <option value="Freelance">Freelance Hỗ Trợ</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#4a4036] mb-1">Số Điện Thoại</label>
                <input type="text" value={staffFormData.phone} onChange={(e) => setStaffFormData({ ...staffFormData, phone: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815]" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#e6dfd5]">
                <button type="button" onClick={() => setIsStaffModalOpen(false)} className="px-3.5 py-1.5 border border-[#dcd2c4] rounded-lg text-[#635950]">Hủy</button>
                <button type="submit" className="px-4 py-1.5 bg-[#2c2621] text-[#f9f6f0] rounded-lg font-semibold">{editingStaff ? 'Lưu Thay Đổi' : 'Thêm Nhân Sự'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedStaffForModal && (
        <div className="fixed inset-0 z-50 bg-[#1c1815]/60 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85dvh]">
            <div className="p-2.5 sm:px-5 flex justify-between items-center border-b border-[#e6dfd5] bg-[#ffffff] shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-[#1c1815]">Lịch Chụp & Lương Năm {selectedYear} Của: <span className="text-[#137333]">{selectedStaffForModal.name}</span></h3>
                  {selectedStaffForModal.phone && (
                    <a
                      href={`tel:${sanitizeTelHref(selectedStaffForModal.phone)}`}
                      className="px-2 py-0.5 rounded-md bg-[#e6f4ea] text-[#137333] border border-[#ceead6] hover:bg-[#ceead6] transition flex items-center gap-1 text-[10px] font-bold"
                    >
                      <Icons.Phone /> Gọi ngay
                    </a>
                  )}
                </div>
                <p className="text-xs text-[#635950] font-medium mt-0.5">Chuyên môn: {selectedStaffForModal.role}{selectedStaffForModal.phone ? ` | SĐT: ${selectedStaffForModal.phone}` : ''}</p>
              </div>
              <button onClick={() => setSelectedStaffForModal(null)} className="text-[#635950] hover:text-[#1c1815] p-1"><Icons.X className="w-5 h-5" /></button>
            </div>
            <div className="ojs-scroll p-2.5 sm:p-5 space-y-3 overflow-y-auto flex-1">
              {(() => {
                const staffShows = getStaffYearlyShows(selectedStaffForModal.name);
                if (staffShows.length === 0) {
                  return (<div className="text-center py-8 space-y-2"><p className="text-xs text-[#635950] italic">Nhân sự này chưa có lịch chụp nào trong năm {selectedYear}.</p></div>);
                }
                const totalYearPay = staffShows.reduce((acc, curr) => acc + Number(curr.pay || 0), 0);
                const totalPaidAmount = staffShows.filter(s => s.paid).reduce((acc, curr) => acc + Number(curr.pay || 0), 0);
                return (
                  <div className="space-y-3 text-xs">
                    <div className="bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5] flex justify-between items-center">
                      <div>
                        <span className="text-[#635950] block">Tổng Show: <strong className="text-[#1c1815]">{staffShows.length} show</strong></span>
                        <span className="text-[#635950] block mt-0.5">Tổng lương năm: <strong className="text-rose-700">{formatCurrency(totalYearPay)}</strong></span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#137333] font-semibold block">Đã thanh toán:</span>
                        <span className="font-bold text-sm text-[#137333]">{formatCurrency(totalPaidAmount)}</span>
                      </div>
                    </div>
                    <div className="ojs-scroll space-y-2 max-h-[48dvh] overflow-y-auto pr-1">
                      {staffShows.map((item, idx) => {
                        const dateText = item.endDate && item.endDate !== item.date ? `${new Date(`${item.date}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${item.endDate}T00:00:00`).toLocaleDateString("en-GB")}` : new Date(`${item.date}T00:00:00`).toLocaleDateString("en-GB");
                        return (
                          <div key={item.id + '-' + (item.memberId || idx)} className={`p-3 rounded-xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 transition ${item.paid ? 'bg-[#e6f4ea]/50 border-[#ceead6]' : 'bg-[#f7f4ef]/60 border-[#e6dfd5]'}`}>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-semibold bg-[#ffffff] border border-[#dcd2c4] text-[#4a4036] px-2 py-0.5 rounded">📅 {dateText}</span>
                                <span className="font-bold text-[#1c1815]">{item.packageType}</span>
                              </div>
                              <p className="text-[#635950] font-medium">Khách: {item.clientName}</p>
                              <p className="text-rose-700 font-bold">Lương show: {formatCurrency(item.pay)}</p>
                            </div>
                            <div className="flex items-center gap-2 self-end sm:self-auto bg-[#ffffff] px-3 py-1.5 rounded-lg border border-[#dcd2c4]">
                              <input type="checkbox" id={`paid-chk-${item.id}-${item.memberId}`} checked={!!item.paid} onChange={() => handleToggleStaffPaid(item.id, item.memberId, item.paid)} className="w-4 h-4 rounded accent-[#137333] cursor-pointer" />
                              <label htmlFor={`paid-chk-${item.id}-${item.memberId}`} className="cursor-pointer font-semibold text-[11px] select-none text-[#1c1815]">{item.paid ? <span className="text-[#137333]">Đã trả lương</span> : <span className="text-[#635950]">Chưa trả lương</span>}</label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            <div className="p-3 sm:px-5 border-t border-[#e6dfd5] bg-[#ffffff] flex justify-end shrink-0">
              <button onClick={() => setSelectedStaffForModal(null)} className="px-4 py-1.5 bg-[#2c2621] text-[#f9f6f0] rounded-xl text-xs font-semibold hover:bg-[#4a4036]">Đóng</button>
            </div>
          </div>
        </div>
      )}
      {isShowModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1c1815]/60 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
              <div>
                <h3 className="font-bold text-xs text-[#1c1815]">
                  {editingShow
                    ? 'Chỉnh Sửa Lịch Hẹn / Show'
                    : convertingLead
                    ? `Chốt Show Từ Khách Tư Vấn: ${convertingLead.clientName}`
                    : 'Tạo Lịch Hẹn / Show Mới'}
                </h3>
                {convertingLead && (
                  <p className="text-[10px] text-[#137333] font-semibold">
                    Đã điền sẵn thông tin khách — bổ sung thêm thông tin show rồi lưu.
                  </p>
                )}
              </div>
              <button onClick={() => { setIsShowModalOpen(false); setConvertingLead(null); }} className="text-[#635950] hover:text-[#1c1815]"><Icons.X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveShow} autoComplete="off" className="ojs-scroll p-2.5 sm:p-2.5 space-y-2.5 overflow-y-auto flex-1 text-[11px]">
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Gói Dịch Vụ *</label>
                  <select value={showFormData.packageType} onChange={(e) => setShowFormData({ ...showFormData, packageType: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none">
                    <option value="" className="bg-[#ffffff] text-[#635950]">-- Chọn Gói Dịch Vụ --</option>
                    {PACKAGES.map((pkg) => (<option key={pkg} value={pkg} className="bg-[#ffffff] text-[#1c1815]">{pkg}</option>))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">
                    {showFormData.packageType === 'Ngày nghỉ' ? 'Tiêu đề / Tên lịch nghỉ *' : 'Tên Khách Hàng *'}
                  </label>
                  <input type="text" required value={showFormData.clientName} onChange={(e) => setShowFormData({ ...showFormData, clientName: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none" />
                </div>
                {showFormData.packageType !== 'Ngày nghỉ' && (
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#4a4036]">Số Điện Thoại</label>
                    <input type="text" value={showFormData.clientPhone} onChange={(e) => setShowFormData({ ...showFormData, clientPhone: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none" />
                  </div>
                )}
                <div className="space-y-1 relative">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Khoảng Ngày Lịch (Từ ngày ➔ Đến ngày) *</label>
                  <div onClick={() => setIsDateRangePickerOpen(!isDateRangePickerOpen)} className="w-full px-3 py-2 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] flex items-center justify-between cursor-pointer hover:border-[#137333] transition">
                    <div className="flex items-center gap-2">
                      <Icons.Calendar className="w-4 h-4 text-[#635950]" />
                      <span>
                        {showFormData.date ? new Date(`${showFormData.date}T00:00:00`).toLocaleDateString("en-GB") : 'Chọn ngày bắt đầu'}
                        {' ➔ '}
                        {showFormData.endDate ? new Date(`${showFormData.endDate}T00:00:00`).toLocaleDateString("en-GB") : (showFormData.date ? new Date(`${showFormData.date}T00:00:00`).toLocaleDateString("en-GB") : 'Chọn ngày kết thúc')}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#137333] bg-[#ffffff] px-2 py-0.5 rounded border border-[#dcd2c4]">Chọn lịch ▾</span>
                  </div>
                  {isDateRangePickerOpen && (
                    <div className="absolute left-0 top-full mt-1.5 z-50 bg-[#ffffff] border border-[#dcd2c4] rounded-2xl shadow-2xl p-2.5 w-full sm:w-[340px] space-y-3">
                      <div className="flex justify-between items-center border-b border-[#e6dfd5] pb-2">
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => { if (pickerMonth === 1) { setPickerMonth(12); setPickerYear(pickerYear - 1); } else { setPickerMonth(pickerMonth - 1); } }} className="p-1 rounded hover:bg-[#f2ede6] text-[#635950]"><Icons.ChevronLeft className="w-4 h-4" /></button>
                          <span className="font-bold text-xs text-[#1c1815]">Tháng {pickerMonth} / {pickerYear}</span>
                          <button type="button" onClick={() => { if (pickerMonth === 12) { setPickerMonth(1); setPickerYear(pickerYear + 1); } else { setPickerMonth(pickerMonth + 1); } }} className="p-1 rounded hover:bg-[#f2ede6] text-[#635950]"><Icons.ChevronRight className="w-4 h-4" /></button>
                        </div>
                        <button type="button" onClick={() => setIsDateRangePickerOpen(false)} className="text-xs text-[#635950] hover:text-[#1c1815]">✕ Đóng</button>
                      </div>
                      <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#635950] mb-1">
                        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => <span key={i}>{d}</span>)}
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center text-xs">
                        {(() => {
                          const firstDay = new Date(pickerYear, pickerMonth - 1, 1);
                          const numDays = new Date(pickerYear, pickerMonth, 0).getDate();
                          let startDow = firstDay.getDay() - 1;
                          if (startDow === -1) startDow = 6;
                          const cells = [];
                          for (let i = 0; i < startDow; i++) { cells.push(<div key={'empty-' + i} />); }
                          for (let d = 1; d <= numDays; d++) {
                            const dateStr = `${pickerYear}-${String(pickerMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                            const isStart = showFormData.date === dateStr;
                            const isEnd = showFormData.endDate === dateStr;
                            const isInRange = showFormData.date && showFormData.endDate && dateStr > showFormData.date && dateStr < showFormData.endDate;
                            let btnStyle = "bg-[#f7f4ef] text-[#1c1815] hover:bg-[#e8dfd2]";
                            if (isStart || isEnd) btnStyle = "bg-[#2c2621] text-[#f9f6f0] font-bold shadow-xs";
                            else if (isInRange) btnStyle = "bg-[#e2dbd0] text-[#1c1815]";
                            cells.push(
                              <button key={dateStr} type="button" onClick={() => {
                                if (!showFormData.date || (showFormData.date && showFormData.endDate && showFormData.endDate !== showFormData.date)) {
                                  setShowFormData({ ...showFormData, date: dateStr, endDate: dateStr });
                                } else if (dateStr < showFormData.date) {
                                  setShowFormData({ ...showFormData, date: dateStr, endDate: dateStr });
                                } else {
                                  setShowFormData({ ...showFormData, endDate: dateStr });
                                  setIsDateRangePickerOpen(false);
                                }
                              }} className={`py-1.5 rounded-md font-semibold transition ${btnStyle}`}>{d}</button>
                            );
                          }
                          return cells;
                        })()}
                      </div>
                    </div>
                  )}
                </div>
                {showFormData.packageType !== 'Ngày nghỉ' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#4a4036]">Giờ Bắt Đầu</label>
                      <input type="time" value={showFormData.startTime} onChange={(e) => setShowFormData({ ...showFormData, startTime: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#4a4036]">Giờ Kết Thúc</label>
                      <input type="time" value={showFormData.endTime} onChange={(e) => setShowFormData({ ...showFormData, endTime: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none" />
                    </div>
                  </div>
                )}
              </div>
              {showFormData.packageType !== 'Ngày nghỉ' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Địa Điểm</label>
                  <input type="text" value={showFormData.location} onChange={(e) => setShowFormData({ ...showFormData, location: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none" />
                </div>
              )}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#4a4036]">Ghi Chú Ekip</label>
                <textarea ref={(el) => autoResizeTextarea(el)} rows={2} value={showFormData.notes} onChange={(e) => { setShowFormData({ ...showFormData, notes: e.target.value }); autoResizeTextarea(e.target); }} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none resize-none overflow-hidden" />
              </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#4a4036]">Ghi Chú Khách</label>
                  <textarea ref={(el) => autoResizeTextarea(el)} rows={2} value={showFormData.privateNotes || ''} onChange={(e) => { setShowFormData({ ...showFormData, privateNotes: e.target.value }); autoResizeTextarea(e.target); }} placeholder="Ghi chú dành cho khách..." style={{ fontSize: '16px' }} className="w-full px-2.5 py-1.5 bg-[#f7f4ef] border border-[#dcd2c4] rounded-lg font-semibold text-[#1c1815] focus:outline-none resize-none overflow-hidden" />
                </div>
              {!isNonCommercialPackage(showFormData.packageType) && (
                <>
                  <div className="space-y-2 border-t border-[#e6dfd5] pt-2.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[10px] text-[#635950] uppercase tracking-wider">Phân công Ekip & Tiền công</span>
                      <button type="button" onClick={() => { const currentCrew = showFormData.assignedStaff.crewList || []; setShowFormData({ ...showFormData, assignedStaff: { crewList: [...currentCrew, { id: 'c-' + Date.now(), name: '', role: showFormData.packageType === 'Makeup' ? 'Makeup' : 'Photo', pay: 0, paid: false, note: '' }] } }); }} className="text-[10px] font-bold text-[#1c1815] bg-[#f2ede6] border border-[#dcd2c4] px-2 py-0.5 rounded">+ Thêm Nhân Sự</button>
                    </div>
                    <div className="space-y-1.5">
                      {(showFormData.assignedStaff.crewList || []).map((member, idx) => (
                        <div key={member.id || idx} className="bg-[#f7f4ef]/60 p-2 rounded-lg border border-[#e6dfd5] flex flex-col gap-1.5">
                          <div className="grid grid-cols-2 gap-1.5">
                            <select value={member.role} onChange={(e) => { const updated = [...showFormData.assignedStaff.crewList]; updated[idx].role = e.target.value; setShowFormData({ ...showFormData, assignedStaff: { crewList: updated } }); }} style={{ fontSize: '16px' }} className="w-full px-2 py-1 bg-[#ffffff] border border-[#dcd2c4] rounded font-semibold text-[#1c1815]">
                              <option value="Photo">Photo</option><option value="Video">Video</option><option value="Makeup">Makeup</option><option value="Làm tóc">Làm tóc</option><option value="Freelance">Freelance</option>
                            </select>
                            <select value={member.name} onChange={(e) => { const updated = [...showFormData.assignedStaff.crewList]; updated[idx].name = e.target.value; setShowFormData({ ...showFormData, assignedStaff: { crewList: updated } }); }} style={{ fontSize: '16px' }} className="w-full px-2 py-1 bg-[#ffffff] border border-[#dcd2c4] rounded font-semibold text-[#1c1815]">
                              <option value="">-- Chọn Nhân Sự --</option>
                              {staffList.map((st) => (<option key={st.id} value={st.name}>{st.name} ({st.role})</option>))}
                            </select>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input type="number" value={member.pay || ''} onChange={(e) => { const updated = [...showFormData.assignedStaff.crewList]; updated[idx].pay = Number(e.target.value); setShowFormData({ ...showFormData, assignedStaff: { crewList: updated } }); }} style={{ fontSize: '16px' }} className="flex-1 px-2.5 py-1 bg-[#ffffff] border border-[#dcd2c4] rounded font-bold text-rose-700" />
                            <button type="button" onClick={() => { const updated = showFormData.assignedStaff.crewList.filter((_, i) => i !== idx); setShowFormData({ ...showFormData, assignedStaff: { crewList: updated } }); }} className="text-[#635950] hover:text-rose-700 p-1 bg-[#ffffff] border border-[#dcd2c4] rounded"><Icons.X className="w-3.5 h-3.5" /></button>
                          </div>
                          <input
                            type="text"
                            value={member.note || ''}
                            onChange={(e) => {
                              const updated = [...showFormData.assignedStaff.crewList];
                              updated[idx] = { ...updated[idx], note: e.target.value };
                              setShowFormData({ ...showFormData, assignedStaff: { crewList: updated } });
                            }}
                            style={{ fontSize: '16px' }}
                            className="w-full px-2.5 py-1 bg-[#ffffff] border border-[#dcd2c4] rounded font-medium text-[#1c1815]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5 border-t border-[#e6dfd5] pt-2.5">
                    <span className="font-bold text-[10px] text-[#137333] uppercase tracking-wider block">Khoản Thu Khác</span>
                    <div className="space-y-1">
                      {(showFormData.revenues || []).map((rev) => (
                        <div key={rev.id} className="flex justify-between items-center bg-[#e6f4ea]/40 p-1.5 rounded border border-[#ceead6]">
                          <span className="font-medium text-[#1c1815] truncate pr-2">{rev.title}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-bold text-[#137333]">+{formatCurrency(rev.amount)}</span>
                            <button type="button" onClick={() => handleRemoveRevenue(rev.id)} className="text-rose-700"><Icons.X className="w-3 h-3" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <input type="text" value={newRevenueTitle} onChange={(e) => setNewRevenueTitle(e.target.value)} style={{ fontSize: '16px' }} className="flex-1 min-w-0 px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded text-[#1c1815]" />
                      <input type="number" value={newRevenueAmount} onChange={(e) => setNewRevenueAmount(e.target.value)} style={{ fontSize: '16px' }} className="w-24 shrink-0 px-2 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded font-bold text-[#137333]" />
                      <button type="button" onClick={handleAddRevenue} className="shrink-0 px-2.5 py-1 bg-[#137333] text-white font-semibold rounded">+ Thêm</button>
                    </div>
                  </div>
                  <div className="space-y-1.5 border-t border-[#e6dfd5] pt-2.5">
                    <span className="font-bold text-[10px] text-[#635950] uppercase tracking-wider block">Chi Phí Khác</span>
                    <div className="space-y-1">
                      {(showFormData.expenses || []).map((exp) => (
                        <div key={exp.id} className="flex justify-between items-center bg-[#f7f4ef]/60 p-1.5 rounded border border-[#e6dfd5]">
                          <span className="font-medium text-[#4a4036] truncate pr-2">{exp.title}</span>
                          <div className="flex items-center gap-1.5 shrink-0"><span className="font-bold text-rose-700">-{formatCurrency(exp.amount)}</span><button type="button" onClick={() => handleRemoveExpense(exp.id)} className="text-rose-700"><Icons.X className="w-3 h-3" /></button></div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <input type="text" value={newExpenseTitle} onChange={(e) => setNewExpenseTitle(e.target.value)} style={{ fontSize: '16px' }} className="flex-1 min-w-0 px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded text-[#1c1815]" />
                      <input type="number" value={newExpenseAmount} onChange={(e) => setNewExpenseAmount(e.target.value)} style={{ fontSize: '16px' }} className="w-24 shrink-0 px-2 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded font-bold text-rose-700" />
                      <button type="button" onClick={handleAddExpense} className="shrink-0 px-2.5 py-1 bg-[#2c2621] text-[#f9f6f0] font-semibold rounded">+ Thêm</button>
                    </div>
                  </div>
                  <div className="space-y-2 border-t border-[#e6dfd5] pt-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#4a4036]">Giá Hợp Đồng (VNĐ)</label>
                      <input type="number" value={showFormData.totalAmount || ''} onChange={(e) => setShowFormData({ ...showFormData, totalAmount: e.target.value === '' ? 0 : Number(e.target.value) })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded font-bold text-[#1c1815]" />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#4a4036]">Tiền Đặt Cọc (VNĐ)</label>
                      <input type="number" value={showFormData.depositAmount || ''} onChange={(e) => setShowFormData({ ...showFormData, depositAmount: e.target.value === '' ? 0 : Number(e.target.value) })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded font-bold text-[#1c1815]" />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#4a4036]">Trạng Thái</label>
                      <select value={showFormData.status} onChange={(e) => setShowFormData({ ...showFormData, status: e.target.value })} style={{ fontSize: '16px' }} className="w-full px-2.5 py-1 bg-[#f7f4ef] border border-[#dcd2c4] rounded font-bold text-[#1c1815]">
                        <option value="Chưa cọc">Chưa cọc</option><option value="Đã cọc">Đã cọc</option><option value="Đã thanh toán">Đã thanh toán</option>
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#e6dfd5]">
                <button type="button" onClick={() => { setIsShowModalOpen(false); setConvertingLead(null); setActiveTab(modalOriginTab); }} className="px-3 py-1 border border-[#dcd2c4] rounded text-[#635950]">Hủy</button>
                <button type="submit" className="px-3 py-1 bg-[#2c2621] text-[#f9f6f0] rounded font-semibold">Lưu Lịch</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedCalendarDay && !confirmationModal.isOpen && (
        <div
          onClick={() => setOpenStatusMenuShowId(null)}
          className="fixed inset-0 z-50 bg-[#1c1815]/60 backdrop-blur-md flex items-center justify-center p-3"
        >
          <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="p-2.5 sm:px-5 flex justify-between items-center border-b border-[#e6dfd5] bg-[#ffffff] shrink-0">
              <div>
                <h3 className="font-bold text-[#1c1815]">
                  {selectedCalendarDay.focusedShowId ? 'Chi Tiết Show' : `Lịch Ngày ${new Date(`${selectedCalendarDay.dateStr}T00:00:00`).toLocaleDateString("en-GB")}`}
                </h3>
                <p className="text-xs text-[#635950] font-medium">
                  {selectedCalendarDay.focusedShowId
                    ? `Ngày ${new Date(`${selectedCalendarDay.dateStr}T00:00:00`).toLocaleDateString("en-GB")}`
                    : `Tổng số: ${visibleDetailShows.length} lịch hẹn/show`}
                </p>
              </div>
              <button onClick={() => setSelectedCalendarDay(null)} className="text-[#635950] hover:text-[#1c1815]"><Icons.X className="w-5 h-5" /></button>
            </div>
            <div className="ojs-scroll p-2.5 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
              {visibleDetailShows.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-xs text-[#635950] font-medium">Chưa có lịch hẹn hoặc show nào trong ngày này.</p>
                  <button onClick={() => { const dateStr = selectedCalendarDay.dateStr; setSelectedCalendarDay(null); handleOpenShowModal(null, dateStr); }} className="bg-[#2c2621] text-[#f9f6f0] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
                    <Icons.Plus className="w-4 h-4 text-[#dcd2c4]" /> Thêm Lịch Mới Cho Ngày Này
                  </button>
                </div>
              ) : (
                visibleDetailShows.map((show) => {
                  const isOff = show.packageType === 'Ngày nghỉ';
                  const isNonComm = isNonCommercialPackage(show.packageType);
                  const contractAmt = Number(show.totalAmount || 0);
                  const otherRevenuesSum = calculateShowOtherRevenues(show);
                  const totalPackage = calculateShowTotalRevenue(show);
                  const deposit = Number(show.depositAmount || 0);
                  const remaining = totalPackage - deposit;
                  const totalExp = calculateShowTotalExpenses(show);
                  const profit = totalPackage - totalExp;
                  const dateText = show.endDate && show.endDate !== show.date ? `${new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${show.endDate}T00:00:00`).toLocaleDateString("en-GB")}` : new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB");
                  const clientTel = sanitizeTelHref(show.clientPhone);
                  const currentStatus = show.status || 'Chưa cọc';
                  const isPaidStatus = currentStatus === 'Đã thanh toán';
                  const isStatusMenuOpen = openStatusMenuShowId === show.id;
                  const timeText = formatTimeRange(show.startTime, show.endTime);
                  return (
                    <div key={show.id} className="bg-[#f7f4ef]/50 p-2.5 rounded-xl border border-[#e6dfd5] space-y-3">
                      <div className="flex justify-between items-start gap-2 border-b border-[#e6dfd5] pb-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-sm text-[#1c1815]">{show.clientName}</h4>
                            <span className="text-[10px] font-bold bg-[#ffffff] border border-[#dcd2c4] text-[#1c1815] px-2 py-0.5 rounded-md">{show.packageType}</span>
                            {!isNonComm && (
                              <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => setOpenStatusMenuShowId(isStatusMenuOpen ? null : show.id)}
                                  className={`${getStatusBadgeClasses(currentStatus)} text-[11px] font-semibold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 cursor-pointer active:scale-95 transition`}
                                  title="Bấm để đổi trạng thái thanh toán"
                                >
                                  <span>{currentStatus}</span>
                                  <span className="text-[9px] opacity-80">▾</span>
                                </button>
                                {isStatusMenuOpen && (
                                  <div className="absolute left-0 top-full mt-1.5 z-30 w-44 bg-[#ffffff] rounded-xl border border-[#dcd2c4] shadow-xl p-1 space-y-1">
                                    {PAYMENT_STATUSES.map((stOption) => {
                                      const isSelected = currentStatus === stOption;
                                      return (
                                        <button
                                          key={stOption}
                                          type="button"
                                          onClick={() => handleChangeShowPaymentStatus(show, stOption)}
                                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                                            isSelected
                                              ? 'bg-[#f2ede6] text-[#1c1815] font-bold'
                                              : 'text-[#4a4036] hover:bg-[#f7f4ef]'
                                          }`}
                                        >
                                          <span className="flex items-center gap-2">
                                            <span
                                              className={`w-2 h-2 rounded-full ${
                                                stOption === 'Đã thanh toán'
                                                  ? 'bg-[#137333]'
                                                  : stOption === 'Đã cọc'
                                                  ? 'bg-[#85786c]'
                                                  : 'bg-[#b5a799]'
                                              }`}
                                            />
                                            <span>{stOption}</span>
                                          </span>
                                          {isSelected && <span className="text-[#137333] text-xs font-bold">✓</span>}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          {!isOff && show.clientPhone && (
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              <p className="text-xs text-[#635950] font-medium">📞 SĐT: {show.clientPhone}</p>
                              {clientTel && (
                                <a
                                  href={`tel:${clientTel}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center justify-center p-1 rounded-md bg-[#e6f4ea] text-[#137333] border border-[#ceead6] hover:bg-[#ceead6] transition"
                                  title={`Gọi nhanh cho khách ${show.clientName} (${show.clientPhone})`}
                                >
                                  <Icons.Phone className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                          <p className="text-xs text-[#4a4036] font-medium mt-0.5">📅 Thời gian: {dateText}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button onClick={() => { setSelectedCalendarDay(null); handleOpenShowModal(show); }} className="text-xs font-semibold text-[#4a4036] hover:underline flex items-center gap-1"><Icons.Edit className="w-3.5 h-3.5" /> Sửa</button>
                          <button onClick={() => handleDeleteShow(show.id, selectedCalendarDay.dateStr)} className="text-rose-700 hover:text-rose-800 p-1 bg-[#ffffff] border border-rose-200 rounded-md"><Icons.Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      {!isOff && (timeText || show.location) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {timeText && (
                            <div className="bg-[#ffffff] p-2 rounded-lg border border-[#e6dfd5] flex items-center gap-1.5 text-[#4a4036]">
                              <Icons.Clock className="w-3.5 h-3.5 text-[#635950] shrink-0" /><span><strong>Giờ:</strong> {timeText}</span>
                            </div>
                          )}
                          {show.location && (
                            <div className="bg-[#ffffff] p-2 rounded-lg border border-[#e6dfd5] text-[#4a4036] truncate"><span>📍 <strong>Địa điểm:</strong> {show.location}</span></div>
                          )}
                        </div>
                      )}
                      {!isNonComm && (
                        <div className="space-y-2 text-xs">
                          <div className="bg-[#ffffff] p-2.5 rounded-lg border border-[#e6dfd5] space-y-1.5">
                            <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">Phân công Ekip & Lương:</span>
                            <div className="space-y-1">
                              {getNormalizeCrewList(show.assignedStaff).map((member, i) => {
                                const memberIdentifier = member.id || member.name;
                                const memberPay = Number(member.pay || 0);
                                const memberPhone = getStaffPhoneByName(member.name);
                                const memberTel = sanitizeTelHref(memberPhone);
                                return (
                                  <div key={memberIdentifier || i} className="bg-[#f7f4ef] p-1.5 rounded border border-[#e6dfd5] space-y-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="min-w-0 pr-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="truncate">
                                            <span className="font-bold text-[#1c1815]">{member.role}:</span> <span className="ojs-crew-name">{member.name}</span>
                                          </span>
                                          {memberTel && (
                                            <a
                                              href={`tel:${memberTel}`}
                                              onClick={(e) => e.stopPropagation()}
                                              className="inline-flex items-center justify-center p-1 rounded-md bg-[#e6f4ea] text-[#137333] border border-[#ceead6] hover:bg-[#ceead6] transition shrink-0"
                                              title={`Gọi nhanh cho ${member.name} (${memberPhone})`}
                                            >
                                              <Icons.Phone className="w-3 h-3" />
                                            </a>
                                          )}
                                        </div>
                                        <span className="font-semibold text-rose-700 block">{formatCurrency(memberPay)}</span>
                                      </div>
                                      {memberPay > 0 && (
                                        <div className="flex items-center gap-1 shrink-0 bg-[#ffffff] px-2 py-1 rounded border border-[#dcd2c4]">
                                          <input type="checkbox" id={`day-paid-${show.id}-${memberIdentifier}`} checked={!!member.paid} onChange={() => handleToggleStaffPaid(show.id, memberIdentifier, member.paid)} className="w-3.5 h-3.5 rounded accent-[#137333] cursor-pointer" />
                                          <label htmlFor={`day-paid-${show.id}-${memberIdentifier}`} className="cursor-pointer text-[10px] font-semibold text-[#1c1815] select-none">{member.paid ? <span className="text-[#137333]">Đã trả</span> : <span className="text-[#635950]">Chưa trả</span>}</label>
                                        </div>
                                      )}
                                    </div>
                                    {member.note && (
                                      <div className="text-[11px] text-[#4a4036] bg-[#ffffff] px-2 py-1 rounded border border-[#e6dfd5]">
                                        📝 {member.note}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {getNormalizeCrewList(show.assignedStaff).length === 0 && (<span className="text-[#a89f91] italic">Chưa phân công ekip</span>)}
                            </div>
                          </div>
                          <div className="bg-[#ffffff] p-2.5 rounded-lg border border-[#e6dfd5] space-y-1.5">
                            <div className="flex justify-between items-center"><span className="text-[#635950] font-medium">Giá hợp đồng:</span><span className="font-semibold text-[#1c1815]">{formatCurrency(contractAmt)}</span></div>
                            {otherRevenuesSum > 0 && (
  <>
    <div className="flex justify-between items-center text-[#137333]"><span className="font-medium">Khoản thu khác:</span><span className="font-bold">+{formatCurrency(otherRevenuesSum)}</span></div>
    {Array.isArray(show.revenues) && show.revenues.length > 0 && (
      <div className="pl-2.5 border-l-2 border-[#e6dfd5] space-y-1 text-xs text-[#635950]">
        {show.revenues.map((item, idx) => (
          <div key={item?.id || idx} className="flex justify-between items-center gap-2">
            <span className="truncate">{item?.label || item?.name || item?.title || item?.note || `Thu khác ${idx + 1}`}</span>
            <span className="font-medium text-[#137333] shrink-0">+{formatCurrency(Number(item?.amount || 0))}</span>
          </div>
        ))}
      </div>
    )}
  </>
)}
                            <div className="flex justify-between items-center border-t border-[#e6dfd5] pt-1"><span className="text-[#1c1815] font-semibold">Tổng doanh thu show:</span><span className="font-bold text-[#1c1815]">{formatCurrency(totalPackage)}</span></div>
                            {!isPaidStatus && (
                              <>
                                <div className="flex justify-between items-center text-[#4a4036]"><span className="text-[#635950] font-medium">Đã đặt cọc:</span><span className="font-bold text-[#1c1815]">{formatCurrency(deposit)}</span></div>
                                <div className="flex justify-between items-center text-rose-700"><span className="text-[#635950] font-medium">Còn lại phải thu:</span><span className="font-bold">{formatCurrency(remaining)}</span></div>
                              </>
                            )}
                            <div className="flex justify-between items-center text-rose-700 pt-1 border-t border-[#e6dfd5]"><span className="text-[#635950] font-medium">Tổng chi phí (Lương thợ + phát sinh):</span><span className="font-bold">-{formatCurrency(totalExp)}</span></div>
{!isNonCommercialPackage(show.packageType) && Array.isArray(show.expenses) && show.expenses.length > 0 && (
  <div className="pl-2.5 border-l-2 border-[#e6dfd5] space-y-1 text-xs text-[#635950]">
    {show.expenses.map((item, idx) => (
      <div key={item?.id || idx} className="flex justify-between items-center gap-2">
        <span className="truncate">{item?.label || item?.name || item?.title || item?.note || `Phát sinh ${idx + 1}`}</span>
        <span className="font-medium text-rose-700 shrink-0">-{formatCurrency(Number(item?.amount || 0))}</span>
      </div>
    ))}
  </div>
)}
                            <div className="flex justify-between items-center text-[#137333] pt-1 border-t border-[#e6dfd5] font-semibold"><span>Lợi nhuận ròng show:</span><span>{formatCurrency(profit)}</span></div>
                          </div>
                        </div>
                      )}
                      {show.notes && (
                        <div className="bg-[#ffffff] p-2.5 rounded-lg text-xs text-[#4a4036] space-y-0.5 border border-[#e6dfd5]">
                          <span className="font-bold block text-[11px] text-[#635950]">📝 Ghi chú Ekip:</span>
                          <p className="leading-relaxed whitespace-pre-wrap">{show.notes}</p>
                        </div>
                      )}
                      {show.privateNotes && (
                        <div className="bg-[#fcf9f2] p-2.5 rounded-lg text-xs text-[#4a4036] space-y-0.5 border border-[#e6dfd5]">
                          <span className="font-bold block text-[11px] text-[#635950]">📝 Ghi chú Khách:</span>
                          <p className="leading-relaxed whitespace-pre-wrap">{show.privateNotes}</p>
                        </div>
                      )}
                      {!isOff && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-[#e6dfd5]">
                          <button onClick={() => setConfirmationModal({ isOpen: true, type: 'client', show })} className="flex-1 bg-[#2c2621] text-[#f9f6f0] hover:bg-[#4a4036] px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition">
                            📄 Thông tin gửi Khách xác nhận
                          </button>
                          {!isNonComm && (
                            <button onClick={() => setConfirmationModal({ isOpen: true, type: 'staff', show })} className="flex-1 bg-[#ffffff] hover:bg-[#f2ede6] text-[#1c1815] border border-[#dcd2c4] px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition">
                              👥 Thông tin gửi Nhân sự xác nhận
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="p-3 sm:px-5 flex justify-between items-center border-t border-[#e6dfd5] bg-[#ffffff] shrink-0">
              <button onClick={() => { const dateStr = selectedCalendarDay.dateStr; setSelectedCalendarDay(null); handleOpenShowModal(null, dateStr); }} className="bg-[#2c2621] text-[#f9f6f0] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                <Icons.Plus className="w-4 h-4 text-[#dcd2c4]" /> Thêm Lịch Mới
              </button>
              <button onClick={() => setSelectedCalendarDay(null)} className="px-3.5 py-1.5 border border-[#e6dfd5] text-[#635950] rounded-xl text-xs font-semibold ml-auto">Đóng</button>
            </div>
          </div>
        </div>
      )}
      {confirmationModal.isOpen && confirmationModal.show && (() => {
        const brandTitle = getBrandName(confirmationModal.show.packageType);
        const contractAmt = Number(confirmationModal.show.totalAmount || 0);
        const otherRevenuesList = Array.isArray(confirmationModal.show.revenues) ? confirmationModal.show.revenues : [];
        const otherRevenuesSum = calculateShowOtherRevenues(confirmationModal.show);
        const totalRevenueAmt = calculateShowTotalRevenue(confirmationModal.show);
        const depositAmt = Number(confirmationModal.show.depositAmount || 0);
        const remainingAmt = totalRevenueAmt - depositAmt;
        const modalTimeText = formatTimeRange(confirmationModal.show.startTime, confirmationModal.show.endTime);
        const modalLocationText = (confirmationModal.show.location || '').trim();
        return (
          <div className="fixed inset-0 z-[60] bg-[#1c1815]/75 backdrop-blur-md flex items-center justify-center p-3">
            <div className="bg-[#ffffff] rounded-2xl border border-[#e6dfd5] shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90dvh]">
              <div className="p-2.5 border-b border-[#e6dfd5] flex justify-between items-center bg-[#ffffff] shrink-0">
                <span className="font-bold text-xs uppercase tracking-wider text-[#635950]">
                  {confirmationModal.type === 'client' ? '📋 Phiếu Xác Nhận Dành Cho Khách Hàng' : '📌 Phiếu Xếp Lịch Cho Nhân Sự'}
                </span>
                <button onClick={() => setConfirmationModal({ isOpen: false, type: 'client', show: null })} className="text-[#635950] hover:text-[#1c1815] p-1"><Icons.X className="w-5 h-5" /></button>
              </div>
              <div className="ojs-scroll p-5 bg-[#ffffff] space-y-4 overflow-y-auto flex-1 text-[#1c1815]">
                <div className="text-center border-b border-[#e6dfd5] pb-3 space-y-1">
                  <span className="font-bold text-sm tracking-tight text-[#1c1815] uppercase">{brandTitle}</span>
                  <p className="text-[10px] text-[#635950] font-semibold uppercase tracking-widest">
                    {confirmationModal.type === 'client' ? 'XÁC NHẬN THÔNG TIN LỊCH HẸN & DỊCH VỤ' : 'THÔNG TIN PHÂN CÔNG LỊCH EKIP'}
                  </p>
                </div>
                {confirmationModal.type === 'client' && (
                  <div className="space-y-3 text-xs">
                    <div className="bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5] space-y-1.5">
                      <div className="flex justify-between"><span className="text-[#635950]">Khách hàng:</span><strong className="text-[#1c1815]">{confirmationModal.show.clientName}</strong></div>
                      {confirmationModal.show.clientPhone && (
                        <div className="flex justify-between"><span className="text-[#635950]">Số điện thoại:</span><strong className="text-[#4a4036]">{confirmationModal.show.clientPhone}</strong></div>
                      )}
                      <div className="flex justify-between"><span className="text-[#635950]">Gói dịch vụ:</span><span className="font-bold bg-[#ffffff] text-[#1c1815] border border-[#dcd2c4] px-2 py-0.5 rounded text-[10px]">{confirmationModal.show.packageType}</span></div>
                    </div>
                    <div className="space-y-1.5 bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5]">
                      <div className="flex justify-between">
                        <span className="text-[#635950]">📅 Thời gian:</span>
                        <strong className="text-[#1c1815]">
                          {confirmationModal.show.endDate && confirmationModal.show.endDate !== confirmationModal.show.date
                            ? `${new Date(`${confirmationModal.show.date}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${confirmationModal.show.endDate}T00:00:00`).toLocaleDateString("en-GB")}`
                            : new Date(`${confirmationModal.show.date}T00:00:00`).toLocaleDateString("en-GB")}
                        </strong>
                      </div>
                      {modalTimeText && (
                        <div className="flex justify-between"><span className="text-[#635950]">⏰ Giờ:</span><strong className="text-[#1c1815]">{modalTimeText}</strong></div>
                      )}
                      {modalLocationText && (
                        <div className="flex justify-between"><span className="text-[#635950]">📍 Địa điểm:</span><strong className="text-[#1c1815] text-right truncate max-w-[200px]">{modalLocationText}</strong></div>
                      )}
                    </div>
                    {!isNonCommercialPackage(confirmationModal.show.packageType) && (
                      <div className="bg-[#f7f4ef] p-2.5 rounded-xl border border-[#e6dfd5] space-y-1.5">
                        <div className="flex justify-between text-[#4a4036]"><span>Giá hợp đồng:</span><strong className="text-[#1c1815]">{formatCurrency(contractAmt)}</strong></div>
                        {otherRevenuesList.length > 0 && (
                          <div className="space-y-1 pt-1 border-t border-dashed border-[#dcd2c4]">
                            <div className="flex justify-between text-[#137333] font-semibold">
                              <span>Khoản thu thêm:</span>
                              <strong>+{formatCurrency(otherRevenuesSum)}</strong>
                            </div>
                            <div className="space-y-0.5 pl-2.5">
                              {otherRevenuesList.map((rev, idx) => (
                                <div key={rev.id || idx} className="flex justify-between items-center text-[11px] text-[#4a4036]">
                                  <span className="truncate pr-2">• {rev.title || 'Khoản thu khác'}</span>
                                  <span className="font-semibold text-[#137333] shrink-0">+{formatCurrency(rev.amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex justify-between text-[#4a4036] pt-1 border-t border-dashed border-[#dcd2c4]"><span>Đã đặt cọc:</span><strong className="text-[#1c1815]">{formatCurrency(depositAmt)}</strong></div>
                        <div className="flex justify-between text-rose-700 font-bold border-t border-[#e6dfd5] pt-1.5 text-sm">
                          <span>Còn lại cần thanh toán:</span>
                          <span>{formatCurrency(remainingAmt)}</span>
                        </div>
                      </div>
                    )}
                    {confirmationModal.show.privateNotes && (
                      <div className="bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5] space-y-1">
                        <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">📝 Ghi chú Khách:</span>
                        <p className="text-[#1c1815] leading-relaxed whitespace-pre-wrap">{confirmationModal.show.privateNotes}</p>
                      </div>
                    )}
                  </div>
                )}
                {confirmationModal.type === 'staff' && (
                  <div className="space-y-3 text-xs">
                    <div className="bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5] space-y-1.5">
                      <div className="flex justify-between"><span className="text-[#635950]">Gói dịch vụ:</span><span className="font-bold text-[#1c1815]">{confirmationModal.show.packageType}</span></div>
                      <div className="flex justify-between"><span className="text-[#635950]">Tên Khách Hàng:</span><strong className="text-[#1c1815]">{confirmationModal.show.clientName}</strong></div>
                      {confirmationModal.show.clientPhone && (
                        <div className="flex justify-between"><span className="text-[#635950]">📞 SĐT Khách:</span><strong className="text-[#4a4036]">{confirmationModal.show.clientPhone}</strong></div>
                      )}
                    </div>
                    <div className="space-y-1.5 bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5]">
                      <div className="flex justify-between">
                        <span className="text-[#635950]">📅 Thời gian:</span>
                        <strong className="text-[#1c1815]">
                          {confirmationModal.show.endDate && confirmationModal.show.endDate !== confirmationModal.show.date
                            ? `${new Date(`${confirmationModal.show.date}T00:00:00`).toLocaleDateString("en-GB")} ➔ ${new Date(`${confirmationModal.show.endDate}T00:00:00`).toLocaleDateString("en-GB")}`
                            : new Date(`${confirmationModal.show.date}T00:00:00`).toLocaleDateString("en-GB")}
                        </strong>
                      </div>
                      {modalTimeText && (
                        <div className="flex justify-between"><span className="text-[#635950]">⏰ Giờ làm việc:</span><strong className="text-[#1c1815]">{modalTimeText}</strong></div>
                      )}
                      {modalLocationText && (
                        <div className="flex justify-between"><span className="text-[#635950]">📍 Địa điểm:</span><strong className="text-[#1c1815]">{modalLocationText}</strong></div>
                      )}
                    </div>
                    <div className="space-y-1.5 bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5]">
                      <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">Phân công Nhân sự Ekip:</span>
                      {getNormalizeCrewList(confirmationModal.show.assignedStaff).map((c, i) => (
                        <div key={c.id || i} className="border-b border-[#e6dfd5] pb-1.5 last:border-none space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[#635950]">👤 {c.role}:</span>
                        <strong className="text-[#1c1815]">{c.name}</strong>
                      </div> <button type="button" onClick={(e) => { e.stopPropagation(); const targetShow = confirmationModal?.show || (typeof selectedCalendarDay !== "undefined" && selectedCalendarDay ? (selectedCalendarDay.shows || []).find(s => getNormalizeCrewList(s.assignedStaff).some(item => item === c || (item.name === c.name && item.role === c.role && (item.note || "") === (c.note || "")))) : null); if (!targetShow) return; copyTextToClipboard(buildCrewConfirmationText(targetShow, c), `Đã sao chép lịch riêng cho ${c.name || "nhân sự"}!`); }} title="Sao chép lịch & ghi chú riêng cho nhân sự này" className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded border border-[#dcd2c4] bg-white text-[10px] font-semibold text-[#4a4036] hover:bg-[#f2ede6] align-middle">📋 Copy</button>
                          </div>
                          {c.note && (
                            <div className="text-[11px] text-[#4a4036] pl-2">↳ <em>{c.note}</em></div>
                          )}
                        </div>
                      ))}
                    </div>
                    {confirmationModal.show.notes && (
                      <div className="bg-[#f7f4ef] p-3 rounded-xl border border-[#e6dfd5] space-y-1">
                        <span className="font-bold text-[11px] text-[#635950] uppercase tracking-wider block">📝 Ghi chú Ekip:</span>
                        <p className="text-[#1c1815] leading-relaxed whitespace-pre-wrap">{confirmationModal.show.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="p-3 bg-[#ffffff] border-t border-[#e6dfd5] flex justify-between gap-2 shrink-0">
                <button onClick={() => {
                  const show = confirmationModal.show;
                  const isMakeupShow = show.packageType === 'Makeup';
                  const msgBrandHeader = isMakeupShow ? 'DO ANH THI MAKEUP' : 'OUR JUNE STUDIO';
                  const msgBrandFooter = isMakeupShow ? 'Do Anh Thi Makeup' : 'Our June Studio';
                  const timeStrText = formatTimeRange(show.startTime, show.endTime);
                  const locationStrText = (show.location || '').trim();
                  const phoneStrText = (show.clientPhone || '').trim();
                  const clientNotesText = (show.privateNotes || '').trim();
                  const crewNotesText = (show.notes || '').trim();
                  const dateStrText = show.endDate && show.endDate !== show.date
                    ? `${new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB")} đến ${new Date(`${show.endDate}T00:00:00`).toLocaleDateString("en-GB")}`
                    : new Date(`${show.date}T00:00:00`).toLocaleDateString("en-GB");
                  let text = '';
                  if (confirmationModal.type === 'client') {
                    text = `[${msgBrandHeader}] XÁC NHẬN LỊCH HẸN & DỊCH VỤ\n` +
                           `- Khách hàng: ${show.clientName}\n` +
                           (phoneStrText ? `- SĐT: ${phoneStrText}\n` : '') +
                           `- Gói dịch vụ: ${show.packageType}\n` +
                           `- Ngày: ${dateStrText}\n` +
                           (timeStrText ? `- Khung giờ: ${timeStrText}\n` : '') +
                           (locationStrText ? `- Địa điểm: ${locationStrText}\n` : '');
                    if (!isNonCommercialPackage(show.packageType)) {
                      text += `- Giá hợp đồng: ${formatCurrency(contractAmt)}\n`;
                      if (otherRevenuesList.length > 0) {
                        text += `- Khoản thu thêm (+${formatCurrency(otherRevenuesSum)}):\n`;
                        otherRevenuesList.forEach((rev) => {
                          text += `  + ${rev.title || 'Khoản thu khác'}: +${formatCurrency(rev.amount)}\n`;
                        });
                      }
                      text += `- Đã đặt cọc: ${formatCurrency(depositAmt)}\n` +
                              `- Còn lại cần thanh toán: ${formatCurrency(remainingAmt)}\n`;
                    }
                    if (clientNotesText) {
                      text += `- Ghi chú: ${clientNotesText}\n`;
                    }
                    text += `Cảm ơn bạn đã đồng hành cùng ${msgBrandFooter}!`;
                  } else {
                    const crewText = getNormalizeCrewList(show.assignedStaff)
                      .map(c => {
                        const baseLine = `+ ${c.role}: ${c.name}`;
                        if (c.note) {
                          return `${baseLine} (${c.note})`;
                        }
                        return baseLine;
                      })
                      .join('\n');
                    text = `[${msgBrandHeader}] LỊCH PHÂN CÔNG EKIP\n` +
                           `- Gói dịch vụ: ${show.packageType}\n` +
                           `- Khách hàng: ${show.clientName}${phoneStrText ? ` (SĐT: ${phoneStrText})` : ''}\n` +
                           `- Ngày: ${dateStrText}\n` +
                           (timeStrText ? `- Khung giờ: ${timeStrText}\n` : '') +
                           (locationStrText ? `- Địa điểm: ${locationStrText}\n` : '') +
                           (crewText ? `- Ekip phụ trách:\n${crewText}\n` : '') +
                           (crewNotesText ? `- Ghi chú Ekip: ${crewNotesText}\n` : '') +
                           `Mọi người chú ý thời gian chuẩn bị nhé!`;
                  }
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(() => alert('Đã sao chép đầy đủ nội dung tin nhắn vào bộ nhớ tạm!'));
                  }
                }} className="flex-1 bg-[#2c2621] text-[#f9f6f0] px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-[#4a4036]">
                  📋 Sao Chép Tin Nhắn Đầy Đủ
                </button>
                <button onClick={() => setConfirmationModal({ isOpen: false, type: 'client', show: null })} className="px-4 py-1.5 border border-[#e6dfd5] text-[#635950] rounded-xl text-xs font-semibold">Đóng</button>
              </div>
            </div>
          </div>
        );
      })()}
      <QuickQuoteModal open={showQuoteModal} onClose={() => setShowQuoteModal(false)} />

    </div>
  );
}