import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, setDoc } from "firebase/firestore";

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

const escapeHtml = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const sanitizeFileNamePart = (str) => {
  if (!str) return 'Khach_Hang';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Khach_Hang';
};

const Icons = {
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
  Camera: (props) => (
    <svg className={props.className || "w-5 h-5"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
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

export default function App() {
  const currentVNDate = getVietnamTodayStr();
  const currentVNParts = parseYearMonth(currentVNDate) || { year: 2026, month: 12 };

  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedMonth, setSelectedMonth] = useState(currentVNParts.month);
  const [selectedYear, setSelectedYear] = useState(currentVNParts.year);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [shows, setShows] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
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

  const [contractModal, setContractModal] = useState({
    isOpen: false,
    show: null,
    templateType: 'wedding',
    clientAddress: '',
    shootingLocation: '',
    packageLabel: '',
    items: [],
    deliverables: '',
    extraNote: ''
  });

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
        checkTokenStatus();
      }
    };
    document.body.appendChild(script);

    window.addEventListener('focus', checkTokenStatus);

    return () => {
      unsubShows();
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

  const writeActivityLog = async ({ actionType, targetType, summary, detail = '', previousData = null, targetId = null }) => {
    try {
      const now = Date.now();
      const timeLabel = new Date(now).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit'
      });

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
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingShow, setEditingShow] = useState(null);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);
  const [openStatusMenuShowId, setOpenStatusMenuShowId] = useState(null);
  const [expandedAnalyticsMonth, setExpandedAnalyticsMonth] = useState(null);
  const [selectedStaffForModal, setSelectedStaffForModal] = useState(null);
  const [modalOriginTab, setModalOriginTab] = useState('calendar');

  const [editingStaff, setEditingStaff] = useState(null);
  const [staffFormData, setStaffFormData] = useState({ name: '', role: 'Photo', phone: '' });

  const [confirmationModal, setConfirmationModal] = useState({ isOpen: false, type: 'client', show: null });

  const hasAnyModalOpen = Boolean(
    isNotificationOpen ||
    syncDeletePrompt.isOpen ||
    contractModal.isOpen ||
    confirmationModal.isOpen ||
    isShowModalOpen ||
    isStaffModalOpen ||
    selectedStaffForModal ||
    selectedCalendarDay
  );

  useEffect(() => {
    if (!hasAnyModalOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [hasAnyModalOpen]);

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
        } else if (contractModal.isOpen) {
          setContractModal(prev => ({ ...prev, isOpen: false, show: null }));
        } else if (confirmationModal.isOpen) {
          setConfirmationModal({ isOpen: false, type: 'client', show: null });
        } else if (isShowModalOpen) {
          setIsShowModalOpen(false);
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
  }, [openStatusMenuShowId, isNotificationOpen, syncDeletePrompt.isOpen, syncDeletePrompt.isExecuting, contractModal.isOpen, confirmationModal.isOpen, isShowModalOpen, isStaffModalOpen, selectedStaffForModal, selectedCalendarDay]);

  const handleConnectGoogle = () => {
    if (tokenClient) {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  };

  const getVerifiedAccessToken = () => {
    return new Promise((resolve) => {
      const savedToken = localStorage.getItem('google_access_token');
      const expiresAt = localStorage.getItem('google_token_expires_at');
      if (savedToken && expiresAt && new Date().getTime() < Number(expiresAt)) {
        setIsGoogleConnected(true);
        resolve(savedToken);
        return;
      }
      setIsGoogleConnected(false);
      if (!tokenClient) {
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

  const syncShowToGoogleCalendar = async (showData) => {
    const accessToken = await getVerifiedAccessToken();
    if (!accessToken) {
      alert("⚠️ Cần cấp quyền Google để đồng bộ lịch mới tạo lên Google Calendar!");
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
      const checkData = await checkRes.json();
      const existingEvents = checkData.items || [];
      const alreadyExists = existingEvents.some(event =>
        event.summary === expectedSummary && event.start && event.start.date === startDate
      );
      if (alreadyExists) return true;

      const eventDetails = {
        summary: expectedSummary,
        description: showData.packageType === 'Ngày nghỉ'
          ? `Ghi chú: ${showData.notes || 'Không có'}`
          : `SĐT: ${showData.clientPhone || 'Không có'}\nĐịa điểm: ${showData.location || 'Studio'}\nGhi chú: ${showData.notes || 'Không có'}`,
        location: showData.packageType === 'Ngày nghỉ' ? 'Cá nhân' : (showData.location || 'Our June Studio'),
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

  const deleteShowFromGoogleCalendar = async (showData) => {
    const accessToken = await getVerifiedAccessToken();
    if (!accessToken) return;

    try {
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=2500', {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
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
    const accessToken = await getVerifiedAccessToken();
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
      const seenKeys = new Set();

      for (const gEvent of googleEvents) {
        if (!gEvent.summary || !gEvent.start || gEvent.status === 'cancelled') continue;
        const startStr = gEvent.start.date || (gEvent.start.dateTime ? gEvent.start.dateTime.slice(0, 10) : '');
        const key = `${gEvent.summary}__${startStr}`;

        if (seenKeys.has(key)) {
          deleteCandidates.push({
            id: gEvent.id,
            summary: gEvent.summary,
            startStr: startStr || 'Không rõ ngày',
            reason: 'Lịch trùng lặp',
            selected: true
          });
          continue;
        }
        seenKeys.add(key);

        const matchFound = shows.some(show => {
          const expectedSummary = `[${show.packageType}] ${show.clientName}`;
          return gEvent.summary === expectedSummary && startStr === show.date;
        });

        if (!matchFound) {
          deleteCandidates.push({
            id: gEvent.id,
            summary: gEvent.summary,
            startStr: startStr || 'Không rõ ngày',
            reason: 'Không có trên danh sách web',
            selected: true
          });
        }
      }

      for (const show of shows) {
        if (show.date) {
          const expectedSummary = `[${show.packageType}] ${show.clientName}`;
          const alreadyExistsOnGoogle = googleEvents.some(gEvent => {
            if (!gEvent.summary || !gEvent.start || gEvent.status === 'cancelled') return false;
            const gStart = gEvent.start.date || (gEvent.start.dateTime ? gEvent.start.dateTime.slice(0, 10) : '');
            return gEvent.summary === expectedSummary && gStart === show.date;
          });

          if (!alreadyExistsOnGoogle) {
            await syncShowToGoogleCalendar(show);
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

    const accessToken = await getVerifiedAccessToken();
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
    notes: ''
  });

  const [newRevenueTitle, setNewRevenueTitle] = useState('');
  const [newRevenueAmount, setNewRevenueAmount] = useState('');
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');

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

  const formatVndContract = (val) => {
    const num = Number(val || 0);
    const sign = num < 0 ? '- ' : '';
    const absFormatted = new Intl.NumberFormat('vi-VN').format(Math.abs(num));
    return `${sign}${absFormatted} VNĐ`;
  };

  const formatCurrencyCompact = (val) => {
    if (!val) return '0 đ';
    if (val >= 1000000) {
      const formatted = (val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1);
      return `${formatted} tr`;
    }
    return formatCurrency(val);
  };

  const classifyCrewRoles = (crewList) => {
    let hasPhoto = false;
    let hasVideo = false;
    const roleCounts = new Map();

    crewList.forEach((c) => {
      const rawRole = (c.role || '').trim();
      const lower = rawRole.toLowerCase();

      if (lower.includes('quay') || lower.includes('camera') || lower.includes('video') || lower.includes('flycam')) {
        hasVideo = true;
      }
      if (lower.includes('photo') || lower.includes('ảnh') || lower.includes('film')) {
        hasPhoto = true;
      }

      const displayRole = rawRole || 'Photographer';
      roleCounts.set(displayRole, (roleCounts.get(displayRole) || 0) + 1);
    });

    return { hasPhoto, hasVideo, roleCounts };
  };

  const buildDeliverablesByCrew = (isPrewedding, hasPhoto, hasVideo) => {
    if (isPrewedding) {
      return [
        'Toàn bộ file gốc',
        '1 slide ảnh cưới',
        '1 ảnh lớn và 5 ảnh nhỏ để bàn',
        '50 files ảnh đã chỉnh sửa'
      ].join('\n');
    }

    const lines = [];
    if (hasPhoto) {
      lines.push('Toàn bộ ảnh đã lọc và edit. All filtered and edited photos.');
    }
    if (hasVideo) {
      lines.push('01 video phóng sự cưới (5-10 phút). 01 Wedding Highlight Video (5-10 minutes).');
    }
    if (!hasPhoto && !hasVideo) {
      lines.push('Toàn bộ ảnh đã lọc và edit. All filtered and edited photos.');
    }
    return lines.join('\n');
  };

  const buildContractItemsFromShow = (showObj, isPrewedding, roleCounts) => {
    const crewList = getNormalizeCrewList(showObj.assignedStaff);
    const baseAmt = Number(showObj.totalAmount || 0);
    const revs = Array.isArray(showObj.revenues) ? showObj.revenues : [];
    const rows = [];

    if (isPrewedding) {
      const totalCrewQty = crewList.length > 0 ? String(crewList.length) : '';
      rows.push({
        id: `item-pkg-${Date.now()}`,
        title: `Gói ${showObj.packageType || 'Pre - Wedding'}`,
        qty: totalCrewQty,
        amount: baseAmt
      });
    } else {
      if (roleCounts.size > 0) {
        const entries = Array.from(roleCounts.entries());
        entries.forEach(([roleName, cnt], idx) => {
          rows.push({
            id: `item-role-${idx}-${Date.now()}`,
            title: roleName,
            qty: String(cnt),
            amount: idx === 0 ? baseAmt : 0
          });
        });
      } else {
        rows.push({
          id: `item-default-${Date.now()}`,
          title: 'Photographer',
          qty: '1',
          amount: baseAmt
        });
      }
    }

    revs.forEach((rev, idx) => {
      rows.push({
        id: rev.id || `item-rev-${idx}-${Date.now()}`,
        title: rev.title || 'Khoản thu thêm',
        qty: '',
        amount: Number(rev.amount || 0)
      });
    });

    return rows;
  };

  const handleOpenContractModal = (showObj) => {
    if (!showObj) return;
    const isPrewedding = showObj.packageType === 'Prewedding';
    const crewList = getNormalizeCrewList(showObj.assignedStaff);
    const { hasPhoto, hasVideo, roleCounts } = classifyCrewRoles(crewList);

    const shootingLocationFromNotes = (showObj.notes || '').trim() || (showObj.location || '').trim() || 'Đà Nẵng';
    const clientAddr = (showObj.location || '').trim() || 'Đà Nẵng';
    const pkgLabel = showObj.packageType === 'Prewedding'
      ? 'Pre - Wedding'
      : showObj.packageType === 'Psc'
        ? 'Gói chụp hình ngày cưới (PSC)'
        : (showObj.packageType || 'Gói dịch vụ');

    setContractModal({
      isOpen: true,
      show: showObj,
      templateType: isPrewedding ? 'prewedding' : 'wedding',
      clientAddress: clientAddr,
      shootingLocation: shootingLocationFromNotes,
      packageLabel: pkgLabel,
      items: buildContractItemsFromShow(showObj, isPrewedding, roleCounts),
      deliverables: buildDeliverablesByCrew(isPrewedding, hasPhoto, hasVideo),
      extraNote: ''
    });
  };

  const handleContractTemplateSwitch = (nextType) => {
    const show = contractModal.show;
    if (!show) return;
    const isPrewedding = nextType === 'prewedding';
    const crewList = getNormalizeCrewList(show.assignedStaff);
    const { hasPhoto, hasVideo, roleCounts } = classifyCrewRoles(crewList);

    setContractModal(prev => ({
      ...prev,
      templateType: nextType,
      packageLabel: isPrewedding
        ? 'Pre - Wedding'
        : (show.packageType === 'Psc' ? 'Gói chụp hình ngày cưới (PSC)' : (show.packageType || 'Gói dịch vụ')),
      items: buildContractItemsFromShow(show, isPrewedding, roleCounts),
      deliverables: buildDeliverablesByCrew(isPrewedding, hasPhoto, hasVideo)
    }));
  };

  const handleContractItemChange = (itemId, field, value) => {
    setContractModal(prev => ({
      ...prev,
      items: prev.items.map(it => it.id === itemId ? { ...it, [field]: value } : it)
    }));
  };

  const handleAddContractItem = () => {
    setContractModal(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `item-custom-${Date.now()}`, title: 'Hạng mục bổ sung', qty: '1', amount: 0 }
      ]
    }));
  };

  const handleRemoveContractItem = (itemId) => {
    setContractModal(prev => ({
      ...prev,
      items: prev.items.filter(it => it.id !== itemId)
    }));
  };

  const handleDownloadContractDoc = () => {
    const show = contractModal.show;
    if (!show) return;

    const isPrewedding = contractModal.templateType === 'prewedding';
    const itemsList = Array.isArray(contractModal.items) ? contractModal.items : [];
    const totalPackageAmt = itemsList.reduce((sum, it) => sum + Number(it.amount || 0), 0);
    const depositAmt = Number(show.depositAmount || 0);
    const remainingAmt = totalPackageAmt - depositAmt;

    const dateText = show.endDate && show.endDate !== show.date
      ? `${new Date(`${show.date}T00:00:00`).toLocaleDateString('vi-VN')} - ${new Date(`${show.endDate}T00:00:00`).toLocaleDateString('vi-VN')}`
      : (show.date ? new Date(`${show.date}T00:00:00`).toLocaleDateString('vi-VN') : '');

    const timeRangeText = (show.startTime || show.endTime)
      ? ` (${show.startTime || '08:00'} - ${show.endTime || '12:00'})`
      : '';

    const itemsRowsHtml = itemsList.map((it) => `
      <tr>
        <td style="border:1px solid #222;padding:7px 10px;">${escapeHtml(it.title || '')}</td>
        <td style="border:1px solid #222;padding:7px 10px;text-align:center;">${escapeHtml(it.qty || '')}</td>
        <td style="border:1px solid #222;padding:7px 10px;text-align:right;">${escapeHtml(formatVndContract(it.amount))}</td>
      </tr>
    `).join('');

    const deliverablesHtml = (contractModal.deliverables || '')
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => `<div>${escapeHtml(line)}</div>`)
      .join('');

    const termsLines = [
      `Khách hàng cọc: ${formatVndContract(depositAmt)}. Party B shall pay a deposit of ${Number(depositAmt || 0).toLocaleString('en-US')} VND.`,
      `Khách hàng thanh toán phần còn lại: ${formatVndContract(remainingAmt)} sau khi kết thúc buổi chụp. Party B shall pay the remaining balance of ${Number(remainingAmt || 0).toLocaleString('en-US')} VND immediately upon completion of the shooting session.`,
      `Không hoàn trả cọc nếu khách hàng đơn phương hủy lịch. The deposit is non-refundable if Party B unilaterally cancels the booking.`,
      `Các chi phí nằm ngoài gói dịch vụ sẽ được tính là chi phí phát sinh. Any expenses outside the agreed service package will be calculated as additional costs.`,
      `Sau khi đã cọc khách hàng sẽ không giảm giá trị gói. After making the deposit, Party B cannot reduce or downgrade the package value.`,
      `Our June sẽ có trách nhiệm giữ ảnh 3 tháng kể từ ngày khách hàng nhận sản phẩm. Our June Studio shall be responsible for backing up and retaining the photos for 3 months from the date Party B receives the final products.`,
      `Lịch chụp sẽ được linh động nếu khách hàng có sự thay đổi. The shooting schedule can be flexible if Party B requests changes in advance.`
    ];

    const extraNoteHtml = contractModal.extraNote && contractModal.extraNote.trim()
      ? `<p style="margin:0 0 8px 0;"><strong>Ghi chú / Notes:</strong> ${escapeHtml(contractModal.extraNote.trim())}</p>`
      : '';

    const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Hợp Đồng Dịch Vụ - ${escapeHtml(show.clientName)}</title>
<style>
  body { font-family: "Times New Roman", Times, serif; font-size: 13pt; line-height: 1.45; color: #111; margin: 28px 36px; }
  .header-top { text-align: center; font-weight: bold; margin-bottom: 18px; }
  .header-top .sub { font-size: 11.5pt; }
  .title { text-align: center; font-size: 16pt; font-weight: bold; margin: 14px 0 4px 0; }
  .title-en { text-align: center; font-size: 12pt; font-weight: bold; margin-bottom: 18px; letter-spacing: 1px; }
  .sec-title { font-weight: bold; font-size: 12.5pt; margin: 16px 0 8px 0; border-bottom: 1px solid #999; padding-bottom: 3px; }
  table.info-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  table.info-table td { padding: 4px 6px; vertical-align: top; }
  table.info-table td.lbl { width: 38%; font-weight: bold; }
  table.items-table { width: 100%; border-collapse: collapse; margin: 10px 0 12px 0; }
  table.items-table th, table.items-table td { border: 1px solid #222; padding: 7px 10px; }
  table.items-table th { background: #f3f1ed; text-align: left; }
  .terms-list { margin: 8px 0 18px 0; padding-left: 18px; }
  .terms-list li { margin-bottom: 6px; }
  table.sign-table { width: 100%; border-collapse: collapse; margin-top: 24px; text-align: center; }
  table.sign-table td { width: 50%; vertical-align: top; padding: 6px; }
</style>
</head>
<body>
  <div class="header-top">
    <div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
    <div>Độc lập – Tự do – Hạnh phúc</div>
    <div class="sub">SOCIALIST REPUBLIC OF VIETNAM</div>
    <div class="sub">Independence – Freedom – Happiness</div>
  </div>

  <div class="title">HỢP ĐỒNG DỊCH VỤ</div>
  <div class="title-en">SERVICE CONTRACT</div>

  <div class="sec-title">1. BÊN CUNG CẤP DỊCH VỤ (BÊN A) / SERVICE PROVIDER (PARTY A)</div>
  <table class="info-table">
    <tr><td class="lbl">Tên đơn vị / Service Provider:</td><td><strong>Our June Studio</strong></td></tr>
    <tr><td class="lbl">Người đại diện / Representative:</td><td>Phan Văn Việt</td></tr>
    <tr><td class="lbl">Số điện thoại / Phone Number:</td><td>096 797 1565</td></tr>
    <tr><td class="lbl">Địa chỉ / Address:</td><td>73 Vũ Đình Liên, P. Hòa Xuân, Q. Cẩm Lệ, TP. Đà Nẵng<br/>(73 Vu Dinh Lien Street, Hoa Xuan Ward, Cam Le District, Da Nang City)</td></tr>
    <tr><td class="lbl">Mail / Email:</td><td>Ourjune.studio@gmail.com</td></tr>
    <tr><td class="lbl">Tài khoản ngân hàng / Bank Account:</td><td>7079999789 – Phan Văn Việt – Ngân hàng VPBANK</td></tr>
  </table>

  <div class="sec-title">2. BÊN SỬ DỤNG DỊCH VỤ (BÊN B) / SERVICE USER (PARTY B)</div>
  <table class="info-table">
    <tr><td class="lbl">Họ và tên khách hàng / Customer Name:</td><td><strong>${escapeHtml(show.clientName)}</strong></td></tr>
    <tr><td class="lbl">Số điện thoại / Phone Number:</td><td>${escapeHtml(show.clientPhone || 'Chưa cung cấp')}</td></tr>
    <tr><td class="lbl">Địa chỉ / Address:</td><td>${escapeHtml(contractModal.clientAddress || 'Đà Nẵng')}</td></tr>
  </table>

  <div class="sec-title">3. THÔNG TIN GÓI DỊCH VỤ VÀ CHI PHÍ / SERVICE PACKAGE &amp; COST</div>
  <table class="info-table">
    <tr><td class="lbl">Thông tin gói đăng ký / Package Name:</td><td><strong>${escapeHtml(contractModal.packageLabel || (isPrewedding ? 'Pre - Wedding' : show.packageType))}</strong></td></tr>
    <tr><td class="lbl">Thời gian / Date:</td><td>${escapeHtml(dateText)}${escapeHtml(timeRangeText)}</td></tr>
    <tr><td class="lbl">Địa điểm / Location:</td><td>${escapeHtml(contractModal.shootingLocation || 'Đà Nẵng')}</td></tr>
  </table>

  <table class="items-table">
    <thead>
      <tr>
        <th>Hạng mục / Items</th>
        <th style="width:22%;text-align:center;">Số lượng/1 ngày<br/>Quantity/Day</th>
        <th style="width:25%;text-align:right;">Thành tiền (VNĐ)<br/>Total Amount (VND)</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRowsHtml}
      <tr>
        <td colspan="2"><strong>TỔNG CỘNG / TOTAL</strong></td>
        <td style="text-align:right;"><strong>${escapeHtml(formatVndContract(totalPackageAmt))}</strong></td>
      </tr>
    </tbody>
  </table>

  <p style="margin:6px 0 14px 0;"><strong>Thành phẩm / Deliverables:</strong></p>
  <div style="margin:0 0 14px 0;">${deliverablesHtml}</div>

  <div class="sec-title">4. ĐIỀU KHOẢN HỢP ĐỒNG / TERMS AND CONDITIONS</div>
  ${extraNoteHtml}
  <ul class="terms-list">
    ${termsLines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}
  </ul>

  <table class="sign-table">
    <tr>
      <td>
        <strong>ĐẠI DIỆN BÊN B</strong><br/>
        <em>(REPRESENTATIVE OF PARTY B)</em><br/>
        <span style="font-size:10.5pt;">(Ký &amp; Ghi rõ họ tên / Signature &amp; Full Name)</span>
        <div style="height:70px;"></div>
        <div><strong>${escapeHtml(show.clientName)}</strong></div>
      </td>
      <td>
        <strong>ĐẠI DIỆN BÊN A</strong><br/>
        <em>(REPRESENTATIVE OF PARTY A)</em><br/>
        <span style="font-size:10.5pt;">(Ký &amp; Ghi rõ họ tên / Signature &amp; Full Name)</span>
        <div style="height:70px;"></div>
        <div><strong>Phan Văn Việt</strong></div>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeClient = sanitizeFileNamePart(show.clientName);
    const safeDate = sanitizeFileNamePart(show.date || 'Show');
    a.href = url;
    a.download = `Hop_Dong_${safeClient}_${safeDate}.doc`;
    a.click();
    URL.revokeObjectURL(url);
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

  const currentMonthShows = useMemo(() => {
    const filtered = shows.filter((show) => {
      if (!show.date) return false;
      if (isNonCommercialPackage(show.packageType)) return false;
      if (!isShowInSelectedYearMonth(show, selectedYear, selectedMonth)) return false;

      const matchSearch =
        show.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        show.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        show.packageType.toLowerCase().includes(searchTerm.toLowerCase());

      let matchFilter = true;
      if (statusFilter === 'Media') matchFilter = show.packageType !== 'Makeup';
      else if (statusFilter === 'Makeup') matchFilter = show.packageType === 'Makeup';
      else if (statusFilter !== 'All') matchFilter = show.status === statusFilter;

      return matchSearch && matchFilter;
    });

    return filtered.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.startTime || '00:00').localeCompare(b.startTime || '00:00');
    });
  }, [shows, selectedMonth, selectedYear, searchTerm, statusFilter]);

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

          item.monthShows.forEach((s) => {
            const safeClient = `"${(s.clientName || '').replace(/"/g, '""')}"`;
            const safePkg = `"${(s.packageType || '').replace(/"/g, '""')}"`;
            csvContent += `${s.date},${safePkg},${safeClient},${s.status},${s.contractAmt},${s.otherRev},${s.totalRev},${s.staffPay},${s.otherExp},${s.totalExp},${s.profit}\n`;
          });
          csvContent += `\n`;
        }
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bao_Cao_Tai_Chinh_Nam_${selectedYear}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Lỗi xuất file CSV:", err);
      alert("Có lỗi xảy ra khi xuất báo cáo.");
    }
  };

  const handleOpenAddShow = (preselectedDate = null) => {
    const defaultDate = preselectedDate || `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
    setEditingShow(null);
    setShowFormData({
      clientName: '',
      clientPhone: '',
      date: defaultDate,
      endDate: defaultDate,
      startTime: '08:00',
      endTime: '12:00',
      packageType: 'Tiệc cưới',
      location: '',
      assignedStaff: { crewList: [] },
      totalAmount: 0,
      depositAmount: 0,
      status: 'Chưa cọc',
      revenues: [],
      expenses: [],
      notes: ''
    });
    setNewRevenueTitle('');
    setNewRevenueAmount('');
    setNewExpenseTitle('');
    setNewExpenseAmount('');
    setIsShowModalOpen(true);
  };

  const handleOpenEditShow = (show) => {
    setEditingShow(show);
    setShowFormData({
      ...show,
      clientPhone: show.clientPhone || '',
      endDate: show.endDate || show.date,
      assignedStaff: { crewList: getNormalizeCrewList(show.assignedStaff) },
      revenues: show.revenues || [],
      expenses: show.expenses || [],
      notes: show.notes || ''
    });
    setNewRevenueTitle('');
    setNewRevenueAmount('');
    setNewExpenseTitle('');
    setNewExpenseAmount('');
    setIsShowModalOpen(true);
  };

  const handleSaveShow = async (e) => {
    e.preventDefault();
    const isNonCommercial = isNonCommercialPackage(showFormData.packageType);
    const computedTotalAmount = isNonCommercial ? 0 : Number(showFormData.totalAmount || 0);
    const computedOtherRevs = isNonCommercial ? [] : (showFormData.revenues || []);
    const computedExps = isNonCommercial ? [] : (showFormData.expenses || []);
    const computedCrew = isNonCommercial ? [] : getNormalizeCrewList(showFormData.assignedStaff);
    const totalRevWithExtras = computeTotalRevenueFromParts(showFormData.packageType, computedTotalAmount, computedOtherRevs);

    const normalizedStatus = isNonCommercial ? 'Đã thanh toán' : showFormData.status;
    const computedDepositAmount = isNonCommercial
      ? 0
      : (normalizedStatus === 'Đã thanh toán'
        ? Math.max(Number(showFormData.depositAmount || 0), totalRevWithExtras)
        : Number(showFormData.depositAmount || 0));

    const dataToSave = {
      ...showFormData,
      endDate: showFormData.endDate || showFormData.date,
      totalAmount: computedTotalAmount,
      depositAmount: computedDepositAmount,
      status: normalizedStatus,
      revenues: computedOtherRevs,
      expenses: computedExps,
      assignedStaff: { crewList: computedCrew }
    };

    try {
      if (editingShow) {
        const previousShowSnapshot = sanitizeForFirestore(editingShow);
        await updateDoc(doc(db, "shows", editingShow.id), sanitizeForFirestore(dataToSave));
        if (editingShow.date !== dataToSave.date || editingShow.clientName !== dataToSave.clientName || editingShow.packageType !== dataToSave.packageType) {
          await deleteShowFromGoogleCalendar(editingShow);
          await syncShowToGoogleCalendar(dataToSave);
        }
        await writeActivityLog({
          actionType: 'update',
          targetType: 'show',
          targetId: editingShow.id,
          summary: `Cập nhật lịch [${dataToSave.packageType}] ${dataToSave.clientName}`,
          detail: `Ngày ${dataToSave.date} • Trạng thái: ${dataToSave.status}`,
          previousData: previousShowSnapshot
        });
      } else {
        const createdRef = await addDoc(collection(db, "shows"), sanitizeForFirestore(dataToSave));
        await syncShowToGoogleCalendar(dataToSave);
        await writeActivityLog({
          actionType: 'create',
          targetType: 'show',
          targetId: createdRef.id,
          summary: `Tạo mới lịch [${dataToSave.packageType}] ${dataToSave.clientName}`,
          detail: `Ngày ${dataToSave.date} • Địa điểm: ${dataToSave.location || 'Studio'}`,
          previousData: null
        });
      }
      setIsShowModalOpen(false);
    } catch (err) {
      console.error("Lỗi khi lưu show:", err);
      alert("Có lỗi khi lưu dữ liệu!");
    }
  };

  const handleDeleteShow = async (show) => {
    if (window.confirm(`Bạn có chắc muốn xóa lịch của "${show.clientName}" không?`)) {
      try {
        const deletedSnapshot = sanitizeForFirestore(show);
        await deleteDoc(doc(db, "shows", show.id));
        await deleteShowFromGoogleCalendar(show);
        await writeActivityLog({
          actionType: 'delete',
          targetType: 'show',
          targetId: show.id,
          summary: `Xóa lịch [${show.packageType}] ${show.clientName}`,
          detail: `Ngày ${show.date}`,
          previousData: deletedSnapshot
        });
      } catch (err) {
        console.error("Lỗi khi xóa show:", err);
        alert("Có lỗi khi xóa lịch!");
      }
    }
  };

  const handleQuickStatusChange = async (show, nextStatus) => {
    setOpenStatusMenuShowId(null);
    if (!show || show.status === nextStatus) return;

    const totalRev = calculateShowTotalRevenue(show);
    const nextDeposit = nextStatus === 'Đã thanh toán'
      ? Math.max(Number(show.depositAmount || 0), totalRev)
      : Number(show.depositAmount || 0);

    const previousShowSnapshot = sanitizeForFirestore(show);

    try {
      await updateDoc(doc(db, "shows", show.id), {
        status: nextStatus,
        depositAmount: nextDeposit
      });
      await writeActivityLog({
        actionType: 'status',
        targetType: 'show',
        targetId: show.id,
        summary: `Đổi trạng thái [${show.packageType}] ${show.clientName} → ${nextStatus}`,
        detail: `Ngày ${show.date}`,
        previousData: previousShowSnapshot
      });
    } catch (err) {
      console.error("Lỗi đổi nhanh trạng thái thanh toán:", err);
      alert("Không thể cập nhật trạng thái thanh toán lúc này.");
    }
  };

  const handleAddRevenueItem = () => {
    if (!newRevenueTitle.trim() || !newRevenueAmount) return;
    const newItem = { id: Date.now().toString(), title: newRevenueTitle.trim(), amount: Number(newRevenueAmount) };
    setShowFormData(prev => ({ ...prev, revenues: [...(prev.revenues || []), newItem] }));
    setNewRevenueTitle('');
    setNewRevenueAmount('');
  };

  const handleRemoveRevenueItem = (id) => {
    setShowFormData(prev => ({ ...prev, revenues: (prev.revenues || []).filter(item => item.id !== id) }));
  };

  const handleAddExpenseItem = () => {
    if (!newExpenseTitle.trim() || !newExpenseAmount) return;
    const newItem = { id: Date.now().toString(), title: newExpenseTitle.trim(), amount: Number(newExpenseAmount) };
    setShowFormData(prev => ({ ...prev, expenses: [...(prev.expenses || []), newItem] }));
    setNewExpenseTitle('');
    setNewExpenseAmount('');
  };

  const handleRemoveExpenseItem = (id) => {
    setShowFormData(prev => ({ ...prev, expenses: (prev.expenses || []).filter(item => item.id !== id) }));
  };

  const handleAddCrewMember = () => {
    const defaultStaff = staffList.length > 0 ? staffList[0].name : '';
    const defaultRole = staffList.length > 0 ? staffList[0].role : 'Photo';
    const newCrew = { id: Date.now().toString(), name: defaultStaff, role: defaultRole, pay: 0, note: '' };
    setShowFormData(prev => ({
      ...prev,
      assignedStaff: { crewList: [...getNormalizeCrewList(prev.assignedStaff), newCrew] }
    }));
  };

  const handleCrewChange = (id, field, value) => {
    setShowFormData(prev => ({
      ...prev,
      assignedStaff: {
        crewList: getNormalizeCrewList(prev.assignedStaff).map(item => item.id === id ? { ...item, [field]: value } : item)
      }
    }));
  };

  const handleRemoveCrewMember = (id) => {
    setShowFormData(prev => ({
      ...prev,
      assignedStaff: { crewList: getNormalizeCrewList(prev.assignedStaff).filter(item => item.id !== id) }
    }));
  };

  const handleOpenAddStaff = () => {
    setEditingStaff(null);
    setStaffFormData({ name: '', role: 'Photo', phone: '' });
    setIsStaffModalOpen(true);
  };

  const handleOpenEditStaff = (staff) => {
    setEditingStaff(staff);
    setStaffFormData({ name: staff.name, role: staff.role, phone: staff.phone || '' });
    setIsStaffModalOpen(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    if (!staffFormData.name.trim()) return;
    try {
      if (editingStaff) {
        const prevStaffSnapshot = sanitizeForFirestore(editingStaff);
        await updateDoc(doc(db, "staff", editingStaff.id), sanitizeForFirestore(staffFormData));
        await writeActivityLog({
          actionType: 'update',
          targetType: 'staff',
          targetId: editingStaff.id,
          summary: `Cập nhật nhân sự ${staffFormData.name.trim()}`,
          detail: `Vai trò: ${staffFormData.role}`,
          previousData: prevStaffSnapshot
        });
      } else {
        const createdStaffRef = await addDoc(collection(db, "staff"), sanitizeForFirestore(staffFormData));
        await writeActivityLog({
          actionType: 'create',
          targetType: 'staff',
          targetId: createdStaffRef.id,
          summary: `Thêm nhân sự mới: ${staffFormData.name.trim()}`,
          detail: `Vai trò: ${staffFormData.role}`,
          previousData: null
        });
      }
      setIsStaffModalOpen(false);
    } catch (err) {
      console.error("Lỗi khi lưu nhân sự:", err);
      alert("Có lỗi khi lưu thông tin nhân sự!");
    }
  };

  const handleDeleteStaff = async (staff) => {
    if (window.confirm(`Bạn có chắc muốn xóa nhân sự "${staff.name}" khỏi danh sách?`)) {
      try {
        const deletedStaffSnapshot = sanitizeForFirestore(staff);
        await deleteDoc(doc(db, "staff", staff.id));
        await writeActivityLog({
          actionType: 'delete',
          targetType: 'staff',
          targetId: staff.id,
          summary: `Xóa nhân sự ${staff.name}`,
          detail: `Vai trò: ${staff.role}`,
          previousData: deletedStaffSnapshot
        });
      } catch (err) {
        console.error("Lỗi khi xóa nhân sự:", err);
        alert("Có lỗi khi xóa nhân sự!");
      }
    }
  };

  const handleRestoreFromLog = async (logItem) => {
    if (!logItem || !logItem.previousData || !logItem.targetId || restoringLogId) return;
    setRestoringLogId(logItem.id);
    try {
      const colName = logItem.targetType === 'staff' ? 'staff' : 'shows';
      const restoredPayload = sanitizeForFirestore(logItem.previousData);
      delete restoredPayload.id;
      await setDoc(doc(db, colName, logItem.targetId), restoredPayload);
      await writeActivityLog({
        actionType: 'restore',
        targetType: logItem.targetType || 'show',
        targetId: logItem.targetId,
        summary: `Hoàn tác thay đổi: ${logItem.summary}`,
        detail: `Khôi phục trạng thái trước lúc ${logItem.timeLabel || ''}`,
        previousData: null
      });
    } catch (err) {
      console.error("Lỗi khi hoàn tác lịch sử:", err);
      alert("Không thể hoàn tác mục này lúc này.");
    } finally {
      setRestoringLogId(null);
    }
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'Đã thanh toán': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Đã cọc': return 'bg-amber-100 text-amber-800 border-amber-200';
      default: return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  const getPackageColorStyle = (pkg) => {
    switch (pkg) {
      case 'Ngày nghỉ': return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'Đợi khách': return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Gặp khách': return 'bg-sky-100 text-sky-900 border-sky-300';
      case 'Tiệc cưới': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Đính hôn': return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'Psc': return 'bg-teal-100 text-teal-900 border-teal-300';
      case 'Tiệc thân mật': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Prewedding': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Photoshoot': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Makeup': return 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200';
      case 'Freelance': return 'bg-slate-200 text-slate-800 border-slate-300';
      default: return 'bg-stone-100 text-stone-800 border-stone-200';
    }
  };

  const handleOpenConfirmationModal = (type, show) => {
    setConfirmationModal({ isOpen: true, type, show });
  };

  const handleCopyConfirmationText = () => {
    const textEl = document.getElementById('confirmation-card-content');
    if (textEl) {
      const range = document.createRange();
      range.selectNode(textEl);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      try {
        document.execCommand('copy');
        alert("✅ Đã copy nội dung phiếu xác nhận! Bạn có thể dán trực tiếp vào Zalo/Messenger/SMS.");
      } catch {
        alert("❌ Không thể tự động copy, vui lòng bôi đen và copy thủ công.");
      }
      window.getSelection().removeAllRanges();
    }
  };

  const getDaysInMonth = (month, year) => new Date(year, month, 0).getDate();
  const getFirstDayOfMonth = (month, year) => {
    const day = new Date(year, month - 1, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  const renderCalendarGrid = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDayIndex = getFirstDayOfMonth(selectedMonth, selectedYear);
    const prevMonthDays = getDaysInMonth(selectedMonth === 1 ? 12 : selectedMonth - 1, selectedMonth === 1 ? selectedYear - 1 : selectedYear);

    const cells = [];
    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      cells.push({ day: prevMonthDays - i, currentMonth: false, dateStr: null });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, currentMonth: true, dateStr });
    }

    const totalNeeded = cells.length <= 35 ? 35 : 42;
    const remainingCells = totalNeeded - cells.length;
    for (let i = 1; i <= remainingCells; i++) {
      cells.push({ day: i, currentMonth: false, dateStr: null });
    }

    const todayStr = getVietnamTodayStr();

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-[#e6e0d6] overflow-hidden">
        <div className="grid grid-cols-7 bg-[#f5f2eb] border-b border-[#e6e0d6]">
          {dayNames.map((name, idx) => (
            <div key={idx} className={`py-2.5 text-center text-xs font-bold tracking-wider ${idx >= 5 ? 'text-[#b45309]' : 'text-[#5c5346]'}`}>
              {name}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[#efeae1]">
          {cells.map((cell, idx) => {
            if (!cell.currentMonth) {
              return (
                <div key={idx} className="min-h-[82px] sm:min-h-[118px] bg-[#faf8f5]/60 p-1.5 sm:p-2 text-[#b5ada0]">
                  <span className="text-xs font-medium">{cell.day}</span>
                </div>
              );
            }

            const dayShows = shows.filter((s) => isShowOnDate(s, cell.dateStr));
            const isToday = cell.dateStr === todayStr;

            return (
              <div
                key={idx}
                onClick={() => setSelectedCalendarDay({ dateStr: cell.dateStr, day: cell.day })}
                className={`group relative min-h-[82px] sm:min-h-[118px] p-1.5 sm:p-2 transition-colors cursor-pointer flex flex-col justify-between ${
                  isToday ? 'bg-[#fdf8ee]' : 'bg-white hover:bg-[#faf8f5]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`inline-flex items-center justify-center w-6 h-6 text-xs font-bold rounded-full ${
                      isToday ? 'bg-[#1c1917] text-white' : 'text-[#292524]'
                    }`}>
                      {cell.day}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAddShow(cell.dateStr);
                      }}
                      title="Thêm lịch ngày này"
                      className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 w-5 h-5 rounded-full bg-[#f5f2eb] hover:bg-[#1c1917] text-[#5c5346] hover:text-white flex items-center justify-center transition-all"
                    >
                      <Icons.Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {dayShows.slice(0, 3).map((s) => {
                      const isPersonalOrHold = s.packageType === 'Ngày nghỉ' || s.packageType === 'Đợi khách' || s.packageType === 'Gặp khách';
                      const crewList = getNormalizeCrewList(s.assignedStaff);
                      const crewSummaryText = !isPersonalOrHold && crewList.length > 0
                        ? crewList.map(c => `${c.role}: ${c.name}`).join(', ')
                        : '';

                      return (
                        <div
                          key={s.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditShow(s);
                          }}
                          title={
                            isPersonalOrHold
                              ? `[${s.packageType}] ${s.clientName}${s.notes ? ` - ${s.notes}` : ''}`
                              : `[${s.packageType}] ${s.clientName} (${s.startTime || '08:00'})${crewSummaryText ? ` • ${crewSummaryText}` : ''}`
                          }
                          className={`text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded border truncate font-medium ${getPackageColorStyle(s.packageType)}`}
                        >
                          {isPersonalOrHold ? (
                            <>
                              <span className="font-bold">[{s.packageType}]</span> {s.clientName}
                            </>
                          ) : (
                            <>
                              <span className="font-bold">{s.startTime || '08:00'}</span> {s.clientName}
                            </>
                          )}
                        </div>
                      );
                    })}
                    {dayShows.length > 3 && (
                      <div className="text-[10px] font-semibold text-[#78716c] pl-1">
                        +{dayShows.length - 3} lịch khác...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderCalendarTab = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (selectedMonth === 1) {
                setSelectedMonth(12);
                setSelectedYear(y => y - 1);
              } else {
                setSelectedMonth(m => m - 1);
              }
            }}
            className="p-2 rounded-xl border border-[#e6e0d6] hover:bg-[#f5f2eb] text-[#292524]"
          >
            <Icons.ChevronLeft className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPickerMonth(selectedMonth);
                setPickerYear(selectedYear);
                setIsDateRangePickerOpen(!isDateRangePickerOpen);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#faf8f5] hover:bg-[#f5f2eb] border border-[#e6e0d6] font-bold text-sm sm:text-base text-[#1c1917]"
            >
              Tháng {selectedMonth} / {selectedYear}
            </button>

            {isDateRangePickerOpen && (
              <div className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#e6e0d6] p-4 z-30">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => setPickerYear(y => y - 1)}
                    className="p-1 rounded hover:bg-[#f5f2eb] text-xs font-bold"
                  >
                    &lt; Năm
                  </button>
                  <span className="font-bold text-sm text-[#1c1917]">{pickerYear}</span>
                  <button
                    type="button"
                    onClick={() => setPickerYear(y => y + 1)}
                    className="p-1 rounded hover:bg-[#f5f2eb] text-xs font-bold"
                  >
                    Năm &gt;
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mb-3">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPickerMonth(m)}
                      className={`py-1.5 rounded-lg text-xs font-semibold ${
                        pickerMonth === m ? 'bg-[#1c1917] text-white' : 'bg-[#faf8f5] text-[#44403c] hover:bg-[#f5f2eb]'
                      }`}
                    >
                      Tháng {m}
                    </button>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDateRangePickerOpen(false)}
                    className="px-3 py-1 text-xs rounded-lg text-[#78716c] hover:bg-[#f5f2eb]"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth(pickerMonth);
                      setSelectedYear(pickerYear);
                      setIsDateRangePickerOpen(false);
                    }}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-[#1c1917] text-white"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (selectedMonth === 12) {
                setSelectedMonth(1);
                setSelectedYear(y => y + 1);
              } else {
                setSelectedMonth(m => m + 1);
              }
            }}
            className="p-2 rounded-xl border border-[#e6e0d6] hover:bg-[#f5f2eb] text-[#292524]"
          >
            <Icons.ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nowParts = parseYearMonth(getVietnamTodayStr()) || { year: 2026, month: 12 };
              setSelectedMonth(nowParts.month);
              setSelectedYear(nowParts.year);
            }}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#e6e0d6] bg-[#faf8f5] hover:bg-[#f5f2eb] text-[#44403c]"
          >
            Hôm nay
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isGoogleConnected ? (
            <button
              type="button"
              onClick={handleConnectGoogle}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
            >
              Kết nối Google Calendar
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSmartSyncWithGoogle}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
            >
              Đồng bộ Google Calendar
            </button>
          )}

          <button
            type="button"
            onClick={() => handleOpenAddShow(getVietnamTodayStr())}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1c1917] text-white hover:bg-[#292524] shadow-sm"
          >
            <Icons.Plus className="w-4 h-4" />
            Thêm lịch mới
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px] text-[#57534e]">
        {PACKAGES.map((pkg) => (
          <span key={pkg} className={`px-2 py-0.5 rounded border font-medium ${getPackageColorStyle(pkg)}`}>
            {pkg}
          </span>
        ))}
      </div>

      {renderCalendarGrid()}
    </div>
  );

  const renderStaffTab = () => {
    const sortedStaff = [...staffList].sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
          <div>
            <h2 className="text-lg font-bold text-[#1c1917]">Danh Sách Nhân Sự &amp; Ekip</h2>
            <p className="text-xs text-[#78716c]">Quản lý thông tin nhân sự và xem lương show theo tháng {selectedMonth}/{selectedYear}</p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddStaff}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1c1917] text-white hover:bg-[#292524]"
          >
            <Icons.Plus className="w-4 h-4" />
            Thêm nhân sự
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedStaff.map((staff) => {
            const staffMonthShows = shows.filter((s) => {
              if (!s.date || isNonCommercialPackage(s.packageType)) return false;
              if (!isShowInSelectedYearMonth(s, selectedYear, selectedMonth)) return false;
              const crew = getNormalizeCrewList(s.assignedStaff);
              return crew.some(c => (c.name || '').trim().toLowerCase() === (staff.name || '').trim().toLowerCase());
            });

            let monthPayTotal = 0;
            staffMonthShows.forEach((s) => {
              const crew = getNormalizeCrewList(s.assignedStaff);
              crew.forEach((c) => {
                if ((c.name || '').trim().toLowerCase() === (staff.name || '').trim().toLowerCase()) {
                  monthPayTotal += Number(c.pay || 0);
                }
              });
            });

            return (
              <div
                key={staff.id}
                onClick={() => {
                  setModalOriginTab('staff');
                  setSelectedStaffForModal(staff);
                }}
                className="bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6] hover:border-[#b45309] transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-[#1c1917]">{staff.name}</h3>
                      <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-[#f5f2eb] text-[#5c5346]">
                        {staff.role}
                      </span>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditStaff(staff)}
                        className="p-1.5 rounded-lg text-[#57534e] hover:bg-[#f5f2eb]"
                        title="Sửa"
                      >
                        <Icons.Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(staff)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Xóa"
                      >
                        <Icons.Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {staff.phone && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-[#57534e]">
                      <Icons.Phone className="w-3.5 h-3.5 text-[#78716c]" />
                      <a href={`tel:${sanitizeTelHref(staff.phone)}`} onClick={(e) => e.stopPropagation()} className="hover:underline">
                        {staff.phone}
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#f0ece3] flex items-center justify-between text-xs">
                  <span className="text-[#78716c]">Tháng {selectedMonth}: <strong>{staffMonthShows.length} show</strong></span>
                  <span className="font-bold text-emerald-700">{formatCurrency(monthPayTotal)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderAnalyticsTab = () => {
    const { monthlyBreakdown, annualSummary } = yearlyStats;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedYear(y => y - 1)}
              className="p-2 rounded-xl border border-[#e6e0d6] hover:bg-[#f5f2eb]"
            >
              <Icons.ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-lg font-bold text-[#1c1917]">Thống Kê Tài Chính Năm {selectedYear}</h2>
            <button
              type="button"
              onClick={() => setSelectedYear(y => y + 1)}
              className="p-2 rounded-xl border border-[#e6e0d6] hover:bg-[#f5f2eb]"
            >
              <Icons.ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportYearlyExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <Icons.Download className="w-4 h-4" />
            Xuất Báo Cáo CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
            <div className="text-xs text-[#78716c] font-medium">Tổng Doanh Thu Năm</div>
            <div className="text-xl font-bold text-[#1c1917] mt-1">{formatCurrency(annualSummary.totalRevenue)}</div>
            <div className="text-[11px] text-[#78716c] mt-1">{annualSummary.totalShows} show thương mại</div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
            <div className="text-xs text-[#78716c] font-medium">Tổng Lương Ekip</div>
            <div className="text-xl font-bold text-amber-700 mt-1">{formatCurrency(annualSummary.totalStaffPay)}</div>
            <div className="text-[11px] text-[#78716c] mt-1">Chi phí khác: {formatCurrency(annualSummary.totalOtherExpenses)}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
            <div className="text-xs text-[#78716c] font-medium">Tổng Chi Phí</div>
            <div className="text-xl font-bold text-rose-700 mt-1">{formatCurrency(annualSummary.totalExpenses)}</div>
            <div className="text-[11px] text-[#78716c] mt-1">Bao gồm lương &amp; phát sinh</div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#e6e0d6]">
            <div className="text-xs text-[#78716c] font-medium">Lợi Nhuận Ròng</div>
            <div className={`text-xl font-bold mt-1 ${annualSummary.totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {formatCurrency(annualSummary.totalProfit)}
            </div>
            <div className="text-[11px] text-[#78716c] mt-1">
              Tháng {selectedMonth}: {formatCurrency(monthStats.netProfit)}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#e6e0d6] overflow-hidden">
          <div className="px-4 py-3 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
            <span className="font-bold text-sm text-[#1c1917]">Chi Tiết Theo Từng Tháng ({selectedYear})</span>
            <span className="text-xs text-[#78716c]">Bấm vào từng tháng để xem danh sách show</span>
          </div>

          <div className="divide-y divide-[#efeae1]">
            {monthlyBreakdown.map((m) => {
              const isExpanded = expandedAnalyticsMonth === m.month;
              return (
                <div key={m.month}>
                  <div
                    onClick={() => setExpandedAnalyticsMonth(isExpanded ? null : m.month)}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#faf8f5] cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-[#1c1917] w-20">Tháng {m.month}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[#f5f2eb] text-[#5c5346] font-medium">
                        {m.count} show
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                      <div>
                        <span className="text-[#78716c] mr-1">Doanh thu:</span>
                        <strong className="text-[#1c1917]">{formatCurrency(m.revenue)}</strong>
                      </div>
                      <div>
                        <span className="text-[#78716c] mr-1">Chi phí:</span>
                        <strong className="text-rose-700">{formatCurrency(m.expenses)}</strong>
                      </div>
                      <div>
                        <span className="text-[#78716c] mr-1">Lợi nhuận:</span>
                        <strong className={m.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                          {formatCurrency(m.profit)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-4 py-3 bg-[#fdfcf9] border-t border-[#f0ece3] space-y-2">
                      {m.monthShows.length === 0 ? (
                        <div className="text-xs text-[#78716c]">Không có show thương mại trong tháng {m.month}.</div>
                      ) : (
                        m.monthShows.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => handleOpenEditShow(s)}
                            className="p-2.5 rounded-xl bg-white border border-[#e6e0d6] hover:border-[#b45309] flex flex-wrap items-center justify-between gap-2 cursor-pointer text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#78716c] mr-2">{s.date}</span>
                              <span className={`px-2 py-0.5 rounded border mr-2 font-medium ${getPackageColorStyle(s.packageType)}`}>
                                {s.packageType}
                              </span>
                              <strong className="text-[#1c1917]">{s.clientName}</strong>
                            </div>
                            <div className="flex items-center gap-3">
                              <span>Thu: <strong>{formatCurrency(s.totalRev)}</strong></span>
                              <span>Chi: <strong className="text-rose-700">{formatCurrency(s.totalExp)}</strong></span>
                              <span>Lãi: <strong className="text-emerald-700">{formatCurrency(s.profit)}</strong></span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#1c1917] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e6e0d6]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1c1917] text-white flex items-center justify-center shadow-sm">
              <Icons.Camera className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm sm:text-base tracking-tight text-[#1c1917]">Our June Studio</h1>
              <p className="text-[11px] text-[#78716c] hidden sm:block">Quản lý lịch chụp, nhân sự &amp; tài chính</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2 bg-[#f5f2eb] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'calendar' ? 'bg-white text-[#1c1917] shadow-sm' : 'text-[#5c5346] hover:text-[#1c1917]'
              }`}
            >
              <Icons.Calendar className="w-4 h-4" />
              <span>Lịch</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'staff' ? 'bg-white text-[#1c1917] shadow-sm' : 'text-[#5c5346] hover:text-[#1c1917]'
              }`}
            >
              <Icons.Users className="w-4 h-4" />
              <span>Nhân sự</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'analytics' ? 'bg-white text-[#1c1917] shadow-sm' : 'text-[#5c5346] hover:text-[#1c1917]'
              }`}
            >
              <Icons.TrendingUp className="w-4 h-4" />
              <span>Thống kê</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={handleOpenNotifications}
            className="relative p-2 rounded-xl border border-[#e6e0d6] bg-white hover:bg-[#f5f2eb] text-[#292524]"
            title="Nhật ký hoạt động"
          >
            <Icons.Bell className="w-5 h-5" />
            {unreadLogsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadLogsCount > 99 ? '99+' : unreadLogsCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {activeTab === 'calendar' && renderCalendarTab()}
        {activeTab === 'staff' && renderStaffTab()}
        {activeTab === 'analytics' && renderAnalyticsTab()}
      </main>

      {/* Modal chi tiết ngày trên lịch */}
      {selectedCalendarDay && (
        <div
          onClick={() => setSelectedCalendarDay(null)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-[#e6e0d6] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-[#1c1917]">
                  Lịch ngày {new Date(`${selectedCalendarDay.dateStr}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
                </h3>
                <p className="text-xs text-[#78716c]">Bấm vào từng lịch để chỉnh sửa hoặc xuất hợp đồng</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const dStr = selectedCalendarDay.dateStr;
                    setSelectedCalendarDay(null);
                    handleOpenAddShow(dStr);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1c1917] text-white hover:bg-[#292524]"
                >
                  <Icons.Plus className="w-3.5 h-3.5" />
                  Thêm lịch
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDay(null)}
                  className="p-1.5 rounded-xl text-[#78716c] hover:bg-[#f0ece3]"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {shows.filter((s) => isShowOnDate(s, selectedCalendarDay.dateStr)).length === 0 ? (
                <div className="text-center py-8 text-sm text-[#78716c]">Chưa có lịch nào trong ngày này.</div>
              ) : (
                shows.filter((s) => isShowOnDate(s, selectedCalendarDay.dateStr)).map((s) => {
                  const isCommercial = !isNonCommercialPackage(s.packageType);
                  const crewList = getNormalizeCrewList(s.assignedStaff);
                  const totalRev = calculateShowTotalRevenue(s);
                  const totalExp = calculateShowTotalExpenses(s);

                  return (
                    <div key={s.id} className="p-4 rounded-2xl border border-[#e6e0d6] bg-[#fdfcf9] space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${getPackageColorStyle(s.packageType)}`}>
                              {s.packageType}
                            </span>
                            <span className="text-xs font-semibold text-[#57534e]">
                              {s.startTime || '08:00'} - {s.endTime || '12:00'}
                            </span>
                            {isCommercial && (
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() => setOpenStatusMenuShowId(openStatusMenuShowId === s.id ? null : s.id)}
                                  className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadgeStyle(s.status)}`}
                                >
                                  {s.status} ▾
                                </button>
                                {openStatusMenuShowId === s.id && (
                                  <div className="absolute left-0 mt-1 w-40 bg-white rounded-xl shadow-lg border border-[#e6e0d6] py-1 z-20">
                                    {PAYMENT_STATUSES.map((st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => handleQuickStatusChange(s, st)}
                                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#faf8f5] font-medium"
                                      >
                                        {st}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <h4 className="font-bold text-base text-[#1c1917] mt-1.5">{s.clientName}</h4>
                          <div className="text-xs text-[#57534e] space-y-0.5 mt-1">
                            {s.clientPhone && <div>SĐT: <strong>{s.clientPhone}</strong></div>}
                            {s.location && <div>Địa chỉ / Ghi chú vị trí: <strong>{s.location}</strong></div>}
                            {s.notes && <div>Ghi chú / Địa điểm chụp: <strong>{s.notes}</strong></div>}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isCommercial && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCalendarDay(null);
                                handleOpenContractModal(s);
                              }}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200"
                            >
                              📄 Xuất Hợp Đồng
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCalendarDay(null);
                              handleOpenEditShow(s);
                            }}
                            className="p-1.5 rounded-xl border border-[#e6e0d6] bg-white hover:bg-[#f5f2eb] text-[#292524]"
                            title="Sửa show"
                          >
                            <Icons.Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteShow(s)}
                            className="p-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
                            title="Xóa show"
                          >
                            <Icons.Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {crewList.length > 0 && (
                        <div className="pt-2 border-t border-[#efeae1] flex flex-wrap gap-1.5">
                          {crewList.map((c) => (
                            <span key={c.id} className="px-2.5 py-1 rounded-lg bg-[#f5f2eb] text-xs text-[#44403c]">
                              <strong>{c.role}:</strong> {c.name} {Number(c.pay) > 0 ? `(${formatCurrency(c.pay)})` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {isCommercial && (
                        <div className="pt-2 border-t border-[#efeae1] flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span>Tổng thu: <strong>{formatCurrency(totalRev)}</strong></span>
                          <span>Đã cọc: <strong className="text-amber-700">{formatCurrency(s.depositAmount)}</strong></span>
                          <span>Còn lại: <strong className="text-rose-700">{formatCurrency(totalRev - Number(s.depositAmount || 0))}</strong></span>
                          <span>Chi phí: <strong className="text-[#57534e]">{formatCurrency(totalExp)}</strong></span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal thêm / sửa show */}
      {isShowModalOpen && (
        <div
          onClick={() => setIsShowModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-[#e6e0d6] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <h3 className="font-bold text-base sm:text-lg text-[#1c1917]">
                {editingShow ? `Chỉnh sửa: ${editingShow.clientName}` : 'Thêm lịch mới'}
              </h3>
              <div className="flex items-center gap-2">
                {editingShow && !isNonCommercialPackage(showFormData.packageType) && (
                  <button
                    type="button"
                    onClick={() => {
                      const snapshot = { ...editingShow, ...showFormData };
                      setIsShowModalOpen(false);
                      handleOpenContractModal(snapshot);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200"
                  >
                    📄 Xuất Hợp Đồng
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsShowModalOpen(false)}
                  className="p-1.5 rounded-xl text-[#78716c] hover:bg-[#f0ece3]"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveShow} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Gói dịch vụ</label>
                  <select
                    value={showFormData.packageType}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, packageType: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] bg-white"
                  >
                    {PACKAGES.map(pkg => <option key={pkg} value={pkg}>{pkg}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Tên khách hàng / Tiêu đề</label>
                  <input
                    type="text"
                    required
                    value={showFormData.clientName}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, clientName: e.target.value }))}
                    placeholder="VD: Nguyễn Thùy Dung"
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Ngày bắt đầu</label>
                  <input
                    type="date"
                    required
                    value={showFormData.date}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, date: e.target.value, endDate: prev.endDate || e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={showFormData.endDate}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={showFormData.clientPhone}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, clientPhone: e.target.value }))}
                    placeholder="090..."
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Giờ bắt đầu</label>
                  <input
                    type="time"
                    value={showFormData.startTime}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, startTime: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Giờ kết thúc</label>
                  <input
                    type="time"
                    value={showFormData.endTime}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, endTime: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Địa chỉ khách / Khu vực</label>
                  <input
                    type="text"
                    value={showFormData.location}
                    onChange={(e) => setShowFormData(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="VD: Đà Nẵng"
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">
                  Ghi chú (Dùng làm Địa điểm chụp trên hợp đồng)
                </label>
                <textarea
                  rows={2}
                  value={showFormData.notes}
                  onChange={(e) => setShowFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="VD: Ngoại cảnh Bà Nà / Mikazuki Đà Nẵng / Nhà trai - Nhà gái..."
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                />
              </div>

              {!isNonCommercialPackage(showFormData.packageType) && (
                <>
                  <div className="p-3.5 rounded-2xl bg-[#faf8f5] border border-[#e6e0d6] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs uppercase tracking-wide text-[#5c5346]">Nhân sự tham gia &amp; Lương</span>
                      <button
                        type="button"
                        onClick={handleAddCrewMember}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-[#d6d0c4] hover:bg-[#f5f2eb]"
                      >
                        + Thêm nhân sự
                      </button>
                    </div>

                    {getNormalizeCrewList(showFormData.assignedStaff).map((crew) => (
                      <div key={crew.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <select
                          value={crew.name}
                          onChange={(e) => handleCrewChange(crew.id, 'name', e.target.value)}
                          className="sm:col-span-4 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                        >
                          <option value="">-- Chọn nhân sự --</option>
                          {staffList.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}
                        </select>
                        <input
                          type="text"
                          value={crew.role}
                          onChange={(e) => handleCrewChange(crew.id, 'role', e.target.value)}
                          placeholder="Vai trò (Photo, Quay phim...)"
                          className="sm:col-span-4 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                        />
                        <input
                          type="number"
                          value={crew.pay}
                          onChange={(e) => handleCrewChange(crew.id, 'pay', Number(e.target.value))}
                          placeholder="Lương"
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveCrewMember(crew.id)}
                          className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg flex justify-center"
                        >
                          <Icons.Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#57534e] mb-1">Giá gói / Hợp đồng (đ)</label>
                      <input
                        type="number"
                        value={showFormData.totalAmount}
                        onChange={(e) => setShowFormData(prev => ({ ...prev, totalAmount: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#57534e] mb-1">Tiền đã cọc (đ)</label>
                      <input
                        type="number"
                        value={showFormData.depositAmount}
                        onChange={(e) => setShowFormData(prev => ({ ...prev, depositAmount: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#57534e] mb-1">Trạng thái thanh toán</label>
                      <select
                        value={showFormData.status}
                        onChange={(e) => setShowFormData(prev => ({ ...prev, status: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] bg-white"
                      >
                        {PAYMENT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#faf8f5] border border-[#e6e0d6] space-y-2">
                    <div className="text-xs font-bold text-[#5c5346]">Khoản thu thêm / Điều chỉnh giá trị gói (hỗ trợ số âm)</div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={newRevenueTitle}
                        onChange={(e) => setNewRevenueTitle(e.target.value)}
                        placeholder="Tên hạng mục (VD: Flycam / Không thuê vest)"
                        className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                      />
                      <input
                        type="number"
                        value={newRevenueAmount}
                        onChange={(e) => setNewRevenueAmount(e.target.value)}
                        placeholder="Số tiền (VD: 2000000 hoặc -400000)"
                        className="w-44 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddRevenueItem}
                        className="px-3 py-1.5 rounded-xl bg-[#1c1917] text-white text-xs font-semibold"
                      >
                        Thêm
                      </button>
                    </div>
                    {(showFormData.revenues || []).map((rev) => (
                      <div key={rev.id} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white border border-[#e6e0d6] text-xs">
                        <span>{rev.title}</span>
                        <div className="flex items-center gap-2">
                          <strong>{formatCurrency(rev.amount)}</strong>
                          <button type="button" onClick={() => handleRemoveRevenueItem(rev.id)} className="text-rose-600">×</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsShowModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#d6d0c4] text-xs font-semibold text-[#57534e]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c1917] text-white text-xs font-semibold hover:bg-[#292524]"
                >
                  Lưu lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xuất Hợp Đồng */}
      {contractModal.isOpen && contractModal.show && (
        <div
          onClick={() => setContractModal(prev => ({ ...prev, isOpen: false, show: null }))}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-[#e6e0d6] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-[#1c1917]">
                  Xuất Hợp Đồng — {contractModal.show.clientName}
                </h3>
                <p className="text-xs text-[#78716c]">Tự động điền từ chi tiết show • Kiểm tra và lưu file về máy</p>
              </div>
              <button
                type="button"
                onClick={() => setContractModal(prev => ({ ...prev, isOpen: false, show: null }))}
                className="p-1.5 rounded-xl text-[#78716c] hover:bg-[#f0ece3]"
              >
                <Icons.X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#57534e]">Mẫu hợp đồng:</span>
                <button
                  type="button"
                  onClick={() => handleContractTemplateSwitch('wedding')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    contractModal.templateType === 'wedding'
                      ? 'bg-[#1c1917] text-white border-[#1c1917]'
                      : 'bg-white text-[#44403c] border-[#d6d0c4]'
                  }`}
                >
                  Wedding / PSC / Tiệc thân mật
                </button>
                <button
                  type="button"
                  onClick={() => handleContractTemplateSwitch('prewedding')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    contractModal.templateType === 'prewedding'
                      ? 'bg-[#1c1917] text-white border-[#1c1917]'
                      : 'bg-white text-[#44403c] border-[#d6d0c4]'
                  }`}
                >
                  Pre - Wedding
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Tên gói đăng ký</label>
                  <input
                    type="text"
                    value={contractModal.packageLabel}
                    onChange={(e) => setContractModal(prev => ({ ...prev, packageLabel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534e] mb-1">Địa chỉ Bên B</label>
                  <input
                    type="text"
                    value={contractModal.clientAddress}
                    onChange={(e) => setContractModal(prev => ({ ...prev, clientAddress: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">
                  Địa điểm chụp trên hợp đồng (lấy từ Ghi chú show)
                </label>
                <input
                  type="text"
                  value={contractModal.shootingLocation}
                  onChange={(e) => setContractModal(prev => ({ ...prev, shootingLocation: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] text-xs"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-[#faf8f5] border border-[#e6e0d6] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#5c5346]">Bảng hạng mục &amp; số lượng nhân sự</span>
                  <button
                    type="button"
                    onClick={handleAddContractItem}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#d6d0c4] text-xs font-semibold"
                  >
                    + Thêm dòng
                  </button>
                </div>

                {(contractModal.items || []).map((it) => (
                  <div key={it.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={it.title}
                      onChange={(e) => handleContractItemChange(it.id, 'title', e.target.value)}
                      placeholder="Hạng mục"
                      className="sm:col-span-6 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={it.qty}
                      onChange={(e) => handleContractItemChange(it.id, 'qty', e.target.value)}
                      placeholder="SL/ngày"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs text-center"
                    />
                    <input
                      type="number"
                      value={it.amount}
                      onChange={(e) => handleContractItemChange(it.id, 'amount', Number(e.target.value))}
                      placeholder="Thành tiền"
                      className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[#d6d0c4] bg-white text-xs text-right"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveContractItem(it.id)}
                      className="sm:col-span-1 text-rose-600 hover:bg-rose-50 rounded-lg p-1 flex justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}

                <div className="pt-2 border-t border-[#e6e0d6] flex flex-wrap justify-between text-xs font-semibold text-[#1c1917]">
                  <span>Tổng cộng: {formatVndContract((contractModal.items || []).reduce((s, i) => s + Number(i.amount || 0), 0))}</span>
                  <span>Cọc: {formatVndContract(contractModal.show.depositAmount || 0)}</span>
                  <span>
                    Còn lại: {formatVndContract(
                      (contractModal.items || []).reduce((s, i) => s + Number(i.amount || 0), 0) - Number(contractModal.show.depositAmount || 0)
                    )}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">
                  Thành phẩm / Deliverables (tự động theo nhân sự Photo / Quay phim)
                </label>
                <textarea
                  rows={3}
                  value={contractModal.deliverables}
                  onChange={(e) => setContractModal(prev => ({ ...prev, deliverables: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">Ghi chú thêm trong hợp đồng (nếu có)</label>
                <input
                  type="text"
                  value={contractModal.extraNote}
                  onChange={(e) => setContractModal(prev => ({ ...prev, extraNote: e.target.value }))}
                  placeholder="Không bắt buộc"
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4] text-xs"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#faf8f5] border-t border-[#e6e0d6] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContractModal(prev => ({ ...prev, isOpen: false, show: null }))}
                className="px-4 py-2 rounded-xl border border-[#d6d0c4] text-xs font-semibold text-[#57534e]"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleDownloadContractDoc}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1c1917] text-white text-xs font-semibold hover:bg-[#292524]"
              >
                <Icons.Download className="w-4 h-4" />
                Tải Hợp Đồng (.doc)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal thêm / sửa nhân sự */}
      {isStaffModalOpen && (
        <div
          onClick={() => setIsStaffModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-[#e6e0d6] w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#1c1917]">{editingStaff ? 'Sửa nhân sự' : 'Thêm nhân sự'}</h3>
              <button type="button" onClick={() => setIsStaffModalOpen(false)} className="text-[#78716c]">
                <Icons.X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStaff} className="p-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={staffFormData.name}
                  onChange={(e) => setStaffFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">Vai trò</label>
                <input
                  type="text"
                  value={staffFormData.role}
                  onChange={(e) => setStaffFormData(prev => ({ ...prev, role: e.target.value }))}
                  placeholder="Photo / Quay phim / Makeup..."
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534e] mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={staffFormData.phone}
                  onChange={(e) => setStaffFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#d6d0c4]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsStaffModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#d6d0c4] text-xs font-semibold">
                  Hủy
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#1c1917] text-white text-xs font-semibold">
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal chi tiết lương nhân sự */}
      {selectedStaffForModal && (
        <div
          onClick={() => setSelectedStaffForModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-[#e6e0d6] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#1c1917]">{selectedStaffForModal.name}</h3>
                <p className="text-xs text-[#78716c]">{selectedStaffForModal.role} • Tháng {selectedMonth}/{selectedYear}</p>
              </div>
              <button type="button" onClick={() => setSelectedStaffForModal(null)} className="text-[#78716c]">
                <Icons.X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2 text-xs">
              {shows
                .filter(s => s.date && !isNonCommercialPackage(s.packageType) && isShowInSelectedYearMonth(s, selectedYear, selectedMonth))
                .flatMap(s => {
                  const crew = getNormalizeCrewList(s.assignedStaff);
                  return crew
                    .filter(c => (c.name || '').trim().toLowerCase() === (selectedStaffForModal.name || '').trim().toLowerCase())
                    .map((c, idx) => (
                      <div key={`${s.id}-${idx}`} className="p-3 rounded-xl border border-[#e6e0d6] bg-[#fdfcf9] flex items-center justify-between">
                        <div>
                          <div className="font-bold text-[#1c1917]">{s.date} — {s.clientName}</div>
                          <div className="text-[#78716c]">{s.packageType} • {c.role}</div>
                        </div>
                        <strong className="text-emerald-700 text-sm">{formatCurrency(c.pay)}</strong>
                      </div>
                    ));
                })}
            </div>
          </div>
        </div>
      )}

      {/* Modal nhật ký thông báo */}
      {isNotificationOpen && (
        <div
          onClick={() => setIsNotificationOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-[#e6e0d6] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#1c1917]">Nhật Ký Hoạt Động</h3>
              <button type="button" onClick={() => setIsNotificationOpen(false)} className="text-[#78716c]">
                <Icons.X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5 text-xs">
              {activityLogs.length === 0 ? (
                <div className="text-center py-8 text-[#78716c]">Chưa có hoạt động nào.</div>
              ) : (
                activityLogs.map(log => (
                  <div key={log.id} className="p-3 rounded-xl border border-[#e6e0d6] bg-[#fdfcf9] flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#1c1917]">{log.summary}</div>
                      {log.detail && <div className="text-[#57534e] mt-0.5">{log.detail}</div>}
                      <div className="text-[11px] text-[#78716c] mt-1">{log.timeLabel}</div>
                    </div>
                    {log.previousData && log.targetId && (
                      <button
                        type="button"
                        disabled={restoringLogId === log.id}
                        onClick={() => handleRestoreFromLog(log)}
                        className="px-2.5 py-1 rounded-lg bg-[#f5f2eb] hover:bg-[#e6e0d6] font-semibold text-[#1c1917] shrink-0"
                      >
                        {restoringLogId === log.id ? '...' : 'Hoàn tác'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận xóa lịch dư trên Google Calendar */}
      {syncDeletePrompt.isOpen && (
        <div
          onClick={() => !syncDeletePrompt.isExecuting && setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false })}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-[#e6e0d6] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#faf8f5] border-b border-[#e6e0d6]">
              <h3 className="font-bold text-base text-[#1c1917]">Xác Nhận Xóa Lịch Trên Google Calendar</h3>
              <p className="text-xs text-[#78716c]">Đã thêm mới {syncDeletePrompt.addedCount} lịch. Chọn các lịch dư/trùng để xóa:</p>
            </div>
            <div className="p-4 overflow-y-auto space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#efeae1]">
                <button type="button" onClick={() => toggleAllSyncCandidates(true)} className="font-semibold text-[#1c1917] underline">
                  Chọn tất cả
                </button>
                <button type="button" onClick={() => toggleAllSyncCandidates(false)} className="font-semibold text-[#78716c] underline">
                  Bỏ chọn tất cả
                </button>
              </div>
              {syncDeletePrompt.candidates.map(item => (
                <label key={item.id} className="flex items-start gap-2.5 p-2.5 rounded-xl border border-[#e6e0d6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(item.selected)}
                    onChange={() => toggleSyncCandidate(item.id)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-[#1c1917]">{item.summary}</div>
                    <div className="text-[#78716c]">{item.startStr} • {item.reason}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="px-5 py-3.5 bg-[#faf8f5] border-t border-[#e6e0d6] flex justify-end gap-2">
              <button
                type="button"
                disabled={syncDeletePrompt.isExecuting}
                onClick={() => setSyncDeletePrompt({ isOpen: false, candidates: [], addedCount: 0, isExecuting: false })}
                className="px-4 py-2 rounded-xl border border-[#d6d0c4] text-xs font-semibold"
              >
                Bỏ qua
              </button>
              <button
                type="button"
                disabled={syncDeletePrompt.isExecuting}
                onClick={handleConfirmDeleteSyncEvents}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                {syncDeletePrompt.isExecuting ? 'Đang xóa...' : 'Xóa lịch đã chọn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
