'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useCart } from '@/context/cart-context';
import { apiFetch } from '@/lib/api';
import {
  calculateLineTotals,
  formatGstRate,
  formatPaiseToInr,
} from '@/lib/format';
import { Product } from '@/lib/types';

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSkuId, setSelectedSkuId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch<Product>(`/catalog/products/${params.slug}`)
      .then((data) => {
        setProduct(data);
        if (data.skus[0]) {
          setSelectedSkuId(data.skus[0].id);
          setQty(data.skus[0].minOrderQty);
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Product not found'),
      )
      .finally(() => setLoading(false));
  }, [params?.slug]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading product specifications...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p>{error ?? 'Product not found'}</p>
        <Link href="/" className="font-semibold underline">
          â† Back to Catalog
        </Link>
      </div>
    );
  }

  const activeSku =
    product.skus.find((s) => s.id === selectedSkuId) ?? product.skus[0];
  const available = activeSku?.inventory?.availableQty ?? 0;
  const totals = activeSku
    ? calculateLineTotals(activeSku.sellingPricePaise, qty, product.gstRateBps)
    : null;

  const handleAddToCart = () => {
    if (!activeSku || available < activeSku.minOrderQty) return;
    addItem({
      skuId: activeSku.id,
      productId: product.id,
      productSlug: product.slug,
      productTitle: product.title,
      brand: product.brand,
      skuCode: activeSku.skuCode,
      variantName: activeSku.variantName,
      unit: activeSku.unit,
      hsnCode: product.hsnCode,
      gstRateBps: product.gstRateBps,
      unitPricePaise: activeSku.sellingPricePaise,
      mrpPaise: activeSku.mrpPaise,
      minOrderQty: activeSku.minOrderQty,
      availableQty: available,
      vendorName: product.vendor?.tradeName ?? 'Verified Vendor',
      quantity: qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900"
      >
        â† Back to Catalog
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Product Specs & Compliance */}
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-amber-600 uppercase">{product.brand}</span>
              <span className="text-slate-300">â€¢</span>
              <span className="text-slate-500">{product.category?.name}</span>
              {product.isBisCertified && (
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                  BIS {product.bisLicenseNo}
                </span>
              )}
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {product.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </div>

          {/* SKU Picker */}
          <div>
            <h2 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Select Pack / Variant
            </h2>
            <div className="flex flex-wrap gap-3">
              {product.skus.map((sku) => (
                <button
                  key={sku.id}
                  type="button"
                  onClick={() => {
                    setSelectedSkuId(sku.id);
                    setQty(sku.minOrderQty);
                  }}
                  className={`rounded-lg border px-4 py-2.5 text-left transition ${
                    activeSku?.id === sku.id
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900">
                    {sku.variantName}
                  </div>
                  <div className="text-xs text-slate-500">
                    {sku.skuCode} â€¢ {formatPaiseToInr(sku.sellingPricePaise)} /{' '}
                    {sku.unit}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Indian E-Commerce & Tax Compliance Table */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Indian E-Commerce &amp; GST Compliance Details
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">HSN Code</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {product.hsnCode}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">GST Slab</dt>
                <dd className="font-semibold text-slate-900">
                  {formatGstRate(product.gstRateBps)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Country of Origin</dt>
                <dd className="font-semibold text-slate-900">
                  {product.countryOfOrigin}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Seller Legal Name</dt>
                <dd className="font-semibold text-slate-900">
                  {product.vendor?.legalName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Seller GSTIN</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {product.vendor?.gstin}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">BIS License</dt>
                <dd className="font-semibold text-slate-900">
                  {product.isBisCertified ? product.bisLicenseNo : 'N/A'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Right: Order Box with Live GST Breakdown */}
        {activeSku && totals && (
          <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div>
              <div className="text-xs text-slate-500">
                Unit Price (Excl. GST)
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">
                  {formatPaiseToInr(activeSku.sellingPricePaise)}
                </span>
                <span className="text-xs text-slate-400 line-through">
                  MRP {formatPaiseToInr(activeSku.mrpPaise)}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold text-emerald-600">
                {available} {activeSku.unit}s available â€¢ Min Order:{' '}
                {activeSku.minOrderQty}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Order Quantity ({activeSku.unit}s)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.max(activeSku.minOrderQty, q - 1))
                  }
                  className="h-9 w-9 rounded-lg border border-slate-300 font-bold hover:bg-slate-100"
                >
                  âˆ’
                </button>
                <input
                  type="number"
                  min={activeSku.minOrderQty}
                  max={available}
                  value={qty}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      setQty(
                        Math.max(
                          activeSku.minOrderQty,
                          Math.min(available, parsed),
                        ),
                      );
                    }
                  }}
                  className="h-9 w-24 rounded-lg border border-slate-300 text-center text-sm font-semibold outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(available, q + 1))}
                  className="h-9 w-9 rounded-lg border border-slate-300 font-bold hover:bg-slate-100"
                >
                  +
                </button>
              </div>
            </div>

            <div className="space-y-1.5 border-y border-slate-100 py-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  Subtotal ({qty} Ã— {formatPaiseToInr(activeSku.sellingPricePaise)})
                </span>
                <span className="font-semibold text-slate-900">
                  {formatPaiseToInr(totals.subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST ({formatGstRate(product.gstRateBps)})</span>
                <span className="font-semibold text-slate-900">
                  {formatPaiseToInr(totals.taxPaise)}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 text-sm font-extrabold text-slate-900">
                <span>Total (Incl. GST)</span>
                <span>{formatPaiseToInr(totals.totalPaise)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={available < activeSku.minOrderQty}
              className="w-full rounded-lg bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
            >
              {added ? 'âœ“ Added to Cart' : 'Add to Cart'}
            </button>

            {added && (
              <Link
                href="/cart"
                className="block w-full rounded-lg bg-slate-900 px-4 py-2.5 text-center text-xs font-semibold text-white hover:bg-slate-800"
              >
                Proceed to Cart &amp; Checkout â†’
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading product specifications...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}