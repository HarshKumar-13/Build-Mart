'use client';

import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { formatPaiseToInr } from '@/lib/format';

export function Navbar() {
  const { user, openAuthModal, logout } = useAuth();
  const { itemCount, totalPaise } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 font-black text-slate-950">
              BM
            </span>
            <div>
              <div className="text-sm font-extrabold tracking-wide">
                BUILD MART
              </div>
              <div className="text-[10px] tracking-wider text-slate-400 uppercase">
                B2B Building Materials
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-medium text-slate-300 sm:flex">
            <Link href="/" className="hover:text-amber-400">
              Catalog
            </Link>
            <Link href="/orders" className="hover:text-amber-400">
              My Orders
            </Link>
            {user?.role === 'VENDOR_OWNER' && (
              <Link href="/vendor" className="text-amber-400 hover:text-amber-300">
                Vendor Portal
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold hover:border-amber-500"
          >
            <span>Cart ({itemCount})</span>
            {itemCount > 0 && (
              <span className="text-amber-400">
                {formatPaiseToInr(totalPaise)}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <div className="text-xs font-semibold text-white">
                  {user.fullName}
                </div>
                <div className="text-[10px] text-amber-400">{user.role}</div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}