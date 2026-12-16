import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs, startAfter } from "firebase/firestore";
import { db } from "./firebase";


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


export default function BookingList() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  // Giải pháp 1 & 3: Tải 20 bản ghi đầu tiên kết hợp Skeleton Loading
  useEffect(() => {
    async function fetchInitialBookings() {
      try {
        setLoading(true);
        const q = query(
          collection(db, "bookings"),
          orderBy("date", "desc"),
          limit(20) // Giải pháp 1: Giới hạn số lượng tải về
        );
        
        const snapshot = await getDocs(q);
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setBookings(list);
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
        if (snapshot.docs.length < 20) setHasMore(false);
      } catch (error) {
        console.error("Lỗi tải dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchInitialBookings();
  }, []);

  // Hàm tải thêm dữ liệu cũ khi bấm xem thêm
  const loadMoreBookings = async () => {
    if (!lastVisible) return;
    try {
      const q = query(
        collection(db, "bookings"),
        orderBy("date", "desc"),
        startAfter(lastVisible),
        limit(20)
      );
      
      const snapshot = await getDocs(q);
      const moreList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      setBookings(prev => [...prev, ...moreList]);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      if (snapshot.docs.length < 20) setHasMore(false);
    } catch (error) {
      console.error("Lỗi tải thêm:", error);
    }
  };

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Danh sách lịch chụp Our June</h2>
      
      {/* Giải pháp 3: Giao diện Skeleton Loading nhấp nháy khi đang tải */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 bg-gray-200 animate-pulse rounded-lg"></div>
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {bookings.map((item) => (
              <div key={item.id} className="p-4 border rounded-lg shadow-sm bg-white">
                <p className="font-semibold">{item.clientName || "Khách hàng"}</p>
                <p className="text-sm text-gray-500">{item.date}</p>
              </div>
            ))}
          </div>

          {hasMore && (
            <button 
              onClick={loadMoreBookings}
              className="mt-4 w-full py-2 bg-black text-white rounded-lg font-medium"
            >
              Xem thêm lịch cũ
            </button>
          )}
        </>
      )}
    </div>
  );
}
