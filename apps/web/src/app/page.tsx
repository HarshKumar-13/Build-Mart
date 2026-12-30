'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from '@/context/cart-context';
import { apiFetch } from '@/lib/api';
import { formatGstRate, formatPaiseToInr } from '@/lib/format';
import { Category, Product } from '@/lib/types';

export default function StorefrontPage() {
  const { addItem } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedSkuId, setAddedSkuId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<Category[]>('/catalog/categories'),
      apiFetch<Product[]>('/catalog/products'),
    ])
      .then(([cats, prods]) => {
        setCategories(cats);
        setProducts(prods);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load catalog'),
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'ALL' || p.categoryId === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.hsnCode.includes(q);
    return matchesCategory && matchesSearch;
  });

  const handleQuickAdd = (product: Product) => {
    const sku = product.skus[0];
    if (!sku || !sku.inventory || sku.inventory.availableQty < sku.minOrderQty) {
      return;
    }
    addItem({
      skuId: sku.id,
      productId: product.id,
      productSlug: product.slug,
      productTitle: product.title,
      brand: product.brand,
      skuCode: sku.skuCode,
      variantName: sku.variantName,
      unit: sku.unit,
      hsnCode: product.hsnCode,
      gstRateBps: product.gstRateBps,
      unitPricePaise: sku.sellingPricePaise,
      mrpPaise: sku.mrpPaise,
      minOrderQty: sku.minOrderQty,
      availableQty: sku.inventory.availableQty,
      vendorName: product.vendor?.tradeName ?? 'Verified Vendor',
      quantity: sku.minOrderQty,
    });
    setAddedSkuId(sku.id);
    setTimeout(() => setAddedSkuId(null), 1500);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-400">
            GST-Ready B2B Procurement • Verified Indian Suppliers
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Direct Site Delivery for Cement, Steel &amp; Structural Materials
          </h1>
          <p className="text-sm text-slate-300">
            Transparent HSN &amp; GST slabs, BIS-certified listings, Legal
            Metrology MRP compliance, and real-time atomic stock locks.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product, brand, or HSN code (e.g., UltraTech, 2523)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-amber-500 sm:max-w-md"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              All Materials ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading live catalog from Build Mart API...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error} — make sure NestJS API is running on port 4000.
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No matching products found.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const sku = product.skus[0];
            const available = sku?.inventory?.availableQty ?? 0;
            const savingsPct =
              sku && sku.mrpPaise > sku.sellingPricePaise
                ? Math.round(
                    ((sku.mrpPaise - sku.sellingPricePaise) / sku.mrpPaise) *
                      100,
                  )
                : 0;

            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-amber-400 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      {product.category?.name ?? 'Material'}
                    </span>
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
                      HSN {product.hsnCode} • GST {formatGstRate(product.gstRateBps)}
                    </span>
                    {product.isBisCertified && (
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        BIS Certified
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-xs font-semibold tracking-wide text-amber-600 uppercase">
                      {product.brand}
                    </div>
                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-0.5 block text-base font-bold text-slate-900 hover:text-amber-600"
                    >
                      {product.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {product.description}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>Seller</span>
                      <span className="font-semibold text-slate-900">
                        {product.vendor?.tradeName}
                      </span>
                    </div>
                    {sku && (
                      <div className="mt-1 flex items-center justify-between">
                        <span>Pack / MOQ</span>
                        <span className="font-semibold text-slate-900">
                          {sku.variantName} • Min {sku.minOrderQty} {sku.unit}s
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {sku && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xl font-extrabold text-slate-900">
                          {formatPaiseToInr(sku.sellingPricePaise)}
                        </span>
                        <span className="ml-1 text-xs text-slate-500">
                          / {sku.unit} + GST
                        </span>
                        {savingsPct > 0 && (
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                            <span className="text-slate-400 line-through">
                              MRP {formatPaiseToInr(sku.mrpPaise)}
                            </span>
                            <span className="font-semibold text-emerald-600">
                              Save {savingsPct}%
                            </span>
                          </div>
                        )}
                      </div>

                      <span
                        className={`text-xs font-semibold ${
                          available >= sku.minOrderQty
                            ? 'text-emerald-600'
                            : 'text-red-600'
                        }`}
                      >
                        {available} in stock
                      </span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        disabled={available < sku.minOrderQty}
                        className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
                      >
                        {addedSkuId === sku.id
                          ? '✓ Added to Cart'
                          : `Add ${sku.minOrderQty} ${sku.unit}s`}
                      </button>
                      <Link
                        href={`/products/${product.slug}`}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}