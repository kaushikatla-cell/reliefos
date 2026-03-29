'use client';

const COLORS: Record<number, string> = {
  1: '#5c7a6d',
  2: '#9bb5a8',
  3: '#4db8ff',
  4: '#ffb340',
  5: '#ff5757',
};

export default function UrgencyPips({ level }: { level: number }) {
  return (
    <div className="urgency-strip">
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="urgency-dot"
          style={{ background: i < level ? COLORS[level] : '#2a3d35' }}
        />
      ))}
    </div>
  );
}
