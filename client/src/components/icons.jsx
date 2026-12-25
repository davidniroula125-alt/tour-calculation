const S = ({ d, children, size = 18, className = '', stroke = 1.8 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {d ? <path d={d} /> : children}
  </svg>
);

export const IconDashboard = (p) => (
  <S {...p}>
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </S>
);
export const IconTour = (p) => (
  <S {...p}>
    <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.6" />
  </S>
);
export const IconBooking = (p) => (
  <S {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4M8 15h4" />
  </S>
);
export const IconCustomer = (p) => (
  <S {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
  </S>
);
export const IconIncome = (p) => (
  <S {...p}>
    <path d="M12 3v18M8 7h6.5a2.5 2.5 0 0 1 0 5H9a2.5 2.5 0 0 0 0 5H16" />
  </S>
);
export const IconExpense = (p) => (
  <S {...p}>
    <rect x="2.5" y="6" width="19" height="13" rx="2.5" />
    <path d="M2.5 10.5h19M6.5 15.5h3" />
  </S>
);
export const IconProfit = (p) => (
  <S {...p}>
    <path d="M3 17.5 9.5 11l4 4L21 7" />
    <path d="M15 7h6v6" />
  </S>
);
export const IconSupplier = (p) => (
  <S {...p}>
    <path d="M3 21V9l9-6 9 6v12" />
    <path d="M9 21v-6h6v6" />
  </S>
);
export const IconStaff = (p) => (
  <S {...p}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
  </S>
);
export const IconReport = (p) => (
  <S {...p}>
    <path d="M6 21V4a1 1 0 0 1 1-1h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1Z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </S>
);
export const IconCalendar = (p) => (
  <S {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </S>
);
export const IconSettings = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.11a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.11A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.11a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.11a1.7 1.7 0 0 0-1.49 1Z" />
  </S>
);
export const IconLogout = (p) => (
  <S {...p}>
    <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3M16 17l5-5-5-5M21 12H9" />
  </S>
);
export const IconSearch = (p) => (
  <S {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </S>
);
export const IconPlus = (p) => <S d="M12 5v14M5 12h14" {...p} />;
export const IconEdit = (p) => (
  <S {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </S>
);
export const IconTrash = (p) => (
  <S {...p}>
    <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
  </S>
);
export const IconClose = (p) => <S d="M18 6 6 18M6 6l12 12" {...p} />;
export const IconChevron = (p) => <S d="m9 18 6-6-6-6" {...p} />;
export const IconDownload = (p) => (
  <S {...p}>
    <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
  </S>
);
export const IconUpload = (p) => (
  <S {...p}>
    <path d="M12 16V4M7 9l5-5 5 5M4 21h16" />
  </S>
);
export const IconUsers = (p) => (
  <S {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M17 11a3 3 0 1 0 0-6M22 20c0-2.6-1.6-4.3-4-5" />
  </S>
);
export const IconTrend = (p) => (
  <S {...p}>
    <path d="M3 17 9.5 10.5l4 4L21 7" />
    <path d="M15 7h6v6" />
  </S>
);
export const IconClock = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5.5l3.5 2" />
  </S>
);
export const IconCheck = (p) => <S d="m5 13 4.5 4.5L19 7" {...p} />;
export const IconAlert = (p) => (
  <S {...p}>
    <path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </S>
);
export const IconFile = (p) => (
  <S {...p}>
    <path d="M6 21V4a1 1 0 0 1 1-1h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1Z" />
    <path d="M14 3v5h5" />
  </S>
);
export const IconPrint = (p) => (
  <S {...p}>
    <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="7" rx="1" />
  </S>
);
export const IconEye = (p) => (
  <S {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </S>
);
export const IconMenu = (p) => <S d="M4 6h16M4 12h16M4 18h16" {...p} />;
export const IconBuilding = (p) => (
  <S {...p}>
    <rect x="4" y="3" width="16" height="18" rx="1.5" />
    <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3" />
  </S>
);
export const IconRefresh = (p) => (
  <S {...p}>
    <path d="M3 12a9 9 0 0 1 15.5-6.2M21 12a9 9 0 0 1-15.5 6.2" />
    <path d="M18 3v5h-5M6 21v-5h5" />
  </S>
);
