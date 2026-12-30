import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../../constants/theme';
import { useCart } from '../../../context/cart-context';
import { apiFetch } from '../../../lib/api';
import {
  calculateLineTotals,
  formatGstRate,
  formatPaiseToInr,
} from '../../../lib/format';
import { Product } from '../../../lib/types';

export default function ProductDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSkuId, setSelectedSkuId] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiFetch<Product>(`/catalog/products/${slug}`)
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
  }, [slug]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={Colors.brandOrange} />
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errText}>{error ?? 'Product not found'}</Text>
        <Pressable onPress={() => router.back()} style={styles.backPill}>
          <Text style={styles.backPillText}>← Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const activeSku =
    product.skus.find((s) => s.id === selectedSkuId) ?? product.skus[0];
  const available = activeSku?.inventory?.availableQty ?? 0;
  const totals = activeSku
    ? calculateLineTotals(activeSku.sellingPricePaise, qty, product.gstRateBps)
    : null;

  const handleAdd = () => {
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
  };

  return (
    <SafeAreaView style={styles.outer}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={20} color={Colors.inkPrimary} />
            </Pressable>
            <Text style={styles.topTitle} numberOfLines={1}>
              Product Details
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/cart')}
              style={styles.iconBtn}
            >
              <Ionicons name="cart-outline" size={20} color={Colors.inkPrimary} />
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.brand}>{product.brand}</Text>
            <Text style={styles.title}>{product.title}</Text>
            <Text style={styles.desc}>{product.description}</Text>

            {activeSku && (
              <View style={styles.priceBox}>
                <Text style={styles.price}>
                  {formatPaiseToInr(activeSku.sellingPricePaise)}
                  <Text style={styles.unit}> / {activeSku.unit} + GST</Text>
                </Text>
                <Text style={styles.mrp}>
                  MRP {formatPaiseToInr(activeSku.mrpPaise)} • {available}{' '}
                  available • MOQ {activeSku.minOrderQty}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardHeading}>PACK / VARIANT</Text>
            <View style={styles.skuList}>
              {product.skus.map((sku) => (
                <Pressable
                  key={sku.id}
                  onPress={() => {
                    setSelectedSkuId(sku.id);
                    setQty(sku.minOrderQty);
                    setAdded(false);
                  }}
                  style={[
                    styles.skuChip,
                    activeSku?.id === sku.id && styles.skuChipActive,
                  ]}
                >
                  <Text style={styles.skuName}>{sku.variantName}</Text>
                  <Text style={styles.skuSub}>
                    {sku.skuCode} • {formatPaiseToInr(sku.sellingPricePaise)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {activeSku && totals && (
            <View style={styles.card}>
              <View style={styles.qtyHeader}>
                <Text style={styles.cardHeading}>ORDER QUANTITY</Text>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() =>
                      setQty((q) => Math.max(activeSku.minOrderQty, q - 1))
                    }
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.qtyVal}>{qty}</Text>
                  <Pressable
                    onPress={() => setQty((q) => Math.min(available, q + 1))}
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.taxTable}>
                <View style={styles.taxRow}>
                  <Text style={styles.taxLabel}>Subtotal</Text>
                  <Text style={styles.taxVal}>
                    {formatPaiseToInr(totals.subtotalPaise)}
                  </Text>
                </View>
                <View style={styles.taxRow}>
                  <Text style={styles.taxLabel}>
                    GST ({formatGstRate(product.gstRateBps)})
                  </Text>
                  <Text style={styles.taxVal}>
                    {formatPaiseToInr(totals.taxPaise)}
                  </Text>
                </View>
                <View style={[styles.taxRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total (Incl. GST)</Text>
                  <Text style={styles.totalVal}>
                    {formatPaiseToInr(totals.totalPaise)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.cardHeading}>GST &amp; COMPLIANCE</Text>
            <View style={styles.metaGrid}>
              <Text style={styles.metaItem}>HSN: {product.hsnCode}</Text>
              <Text style={styles.metaItem}>
                Origin: {product.countryOfOrigin}
              </Text>
              <Text style={styles.metaItem}>
                Seller: {product.vendor?.legalName}
              </Text>
              <Text style={styles.metaItem}>
                GSTIN: {product.vendor?.gstin}
              </Text>
              {product.isBisCertified && (
                <Text style={styles.metaItem}>
                  BIS License: {product.bisLicenseNo}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.ctaGroup}>
            <Pressable
              onPress={handleAdd}
              disabled={!activeSku || available < activeSku.minOrderQty}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { backgroundColor: Colors.brandOrangePressed },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {added ? '✓ Added to Cart' : `Add ${qty} to Cart`}
              </Text>
            </Pressable>

            {added && (
              <Pressable
                onPress={() => router.push('/(tabs)/cart')}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Go to Cart →</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#F8FAFC' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  errText: { fontSize: 14, color: '#B91C1C' },
  backPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.inkPrimary,
  },
  backPillText: { color: Colors.white, fontWeight: '700' },
  scroll: { alignItems: 'center', paddingBottom: 36 },
  frame: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    padding: 18,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '700', color: Colors.inkPrimary },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.brandOrange,
    textTransform: 'uppercase',
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.inkPrimary },
  desc: { fontSize: 13, lineHeight: 20, color: Colors.inkSecondary },
  priceBox: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  price: { fontSize: 22, fontWeight: '800', color: Colors.inkPrimary },
  unit: { fontSize: 13, fontWeight: '500', color: Colors.inkSecondary },
  mrp: { marginTop: 2, fontSize: 12, color: Colors.success, fontWeight: '600' },
  cardHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.inkSecondary,
    letterSpacing: 0.6,
  },
  skuList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skuChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  skuChipActive: {
    borderColor: Colors.brandOrange,
    backgroundColor: Colors.brandOrangeSoft,
  },
  skuName: { fontSize: 14, fontWeight: '700', color: Colors.inkPrimary },
  skuSub: { fontSize: 11, color: Colors.inkSecondary, marginTop: 2 },
  qtyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBtnText: { fontSize: 18, fontWeight: '700', color: Colors.inkPrimary },
  qtyVal: {
    fontSize: 16,
    fontWeight: '800',
    minWidth: 32,
    textAlign: 'center',
    color: Colors.inkPrimary,
  },
  taxTable: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 6,
  },
  taxRow: { flexDirection: 'row', justifyContent: 'space-between' },
  taxLabel: { fontSize: 13, color: Colors.inkSecondary },
  taxVal: { fontSize: 13, fontWeight: '600', color: Colors.inkPrimary },
  totalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: Colors.inkPrimary },
  totalVal: { fontSize: 16, fontWeight: '800', color: Colors.brandOrange },
  metaGrid: { gap: 4 },
  metaItem: { fontSize: 12, color: Colors.inkSecondary },
  ctaGroup: { gap: 10 },
  primaryBtn: {
    height: 54,
    borderRadius: 14,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
  secondaryBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.inkPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', color: Colors.white },
});