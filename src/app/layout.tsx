import './globals.css';

export const metadata = {
  title: 'ReliefOS',
  description: 'ReliefOS Dashboard',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
