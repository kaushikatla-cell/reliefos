'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { section: 'OVERVIEW',  href: '/dashboard',   icon: '◉', label: 'Dashboard' },
  { section: 'INPUT',     href: '/donations/new',icon: '＋', label: 'Add Donation' },
  { section: null,        href: '/demand/new',   icon: '◈', label: 'Add Demand' },
  { section: 'ENGINE',    href: '/allocations',  icon: '⚡', label: 'Run Matching' },
  { section: 'REPORTING', href: '/analytics',    icon: '◎', label: 'Impact Analytics' },
];

export default function Sidebar() {
  const pathname = usePathname();

  let lastSection: string | null = null;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-wordmark">
          <div className="logo-hex">⬡</div>
          ReliefOS
        </div>
        <div className="logo-sub">Distribution Intelligence</div>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(item => {
          const showLabel = item.section && item.section !== lastSection;
          if (item.section) lastSection = item.section;

          return (
            <div key={item.href}>
              {showLabel && (
                <div className="nav-section-label">{item.section}</div>
              )}
              <Link
                href={item.href}
                className={`nav-item ${pathname.startsWith(item.href) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </Link>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="org-pill">
          <div className="status-dot" />
          <div>
            <div style={{ color: 'var(--text-2)', fontSize: 12, fontWeight: 500 }}>
              {process.env.NEXT_PUBLIC_ORG_NAME ?? 'Relief Organization'}
            </div>
            <div style={{ fontSize: 10, marginTop: 1 }}>Staff · Online</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
