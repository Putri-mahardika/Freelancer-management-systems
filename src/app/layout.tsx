import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ProjectMarket — Modul User & Project (Fase 2)',
  description:
    'Platform Project Marketplace: Autentikasi User, Manajemen Profil, Pencarian & Pengelolaan Proyek.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F8F7F4] text-[#1E293B] antialiased">
        {children}
      </body>
    </html>
  );
}
