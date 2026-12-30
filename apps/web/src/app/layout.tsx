import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';
import { Navbar } from '@/components/navbar';
import { AuthModal } from '@/components/auth-modal';

export const metadata: Metadata = {
  title: 'Build Mart — Indian B2B Construction Materials Marketplace',
  description:
    'Multi-vendor B2B procurement platform with GST-compliant invoicing, BIS-certified catalog, and atomic stock reservations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
            <AuthModal />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}