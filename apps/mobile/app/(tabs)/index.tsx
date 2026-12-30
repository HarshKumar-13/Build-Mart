import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/auth-context';
import { useCart } from '../../context/cart-context';
import { apiFetch } from '../../lib/api';
import { formatGstRate, formatPaiseToInr } from '../../lib/format';
import { Category, Product } from '../../lib/types';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { addItem } = useCart();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedSkuId, setAddedSkuId] = useState<string | null>(null);

  const loadCatalog = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [cats, prods] = await Promise.all([
        apiFetch<Category[]>('/catalog/categories'),
        apiFetch<Product[]>('/catalog/products'),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach Build Mart API',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filtered = products.filter((p) => {
    const catMatch = selectedCat === 'ALL' || p.categoryId === selectedCat;
    const q = search.trim().toLowerCase();
    const searchMatch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.hsnCode.includes(q);
    return catMatch && searchMatch;
  });

  const handleQuickAdd = (product: Product) => {
    const sku = product.skus[0];
    const available = sku?.inventory?.availableQty ?? 0;
    if (!sku || available < sku.minOrderQty) return;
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
      availableQty: available,
      vendorName: product.vendor?.tradeName ?? 'Verified Vendor',
      quantity: sku.minOrderQty,
    });
    setAddedSkuId(sku.id);
    setTimeout(() => setAddedSkuId(null), 1400);
  };

  return (
    <SafeAreaView style={styles.outer} edges={['top']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCatalog(true)}
            tintColor={Colors.brandOrange}
          />
        }
      >
        <View style={styles.frame}>
          <View style={styles.headerRow}>
            <View style={styles.brandLeft}>
              <View style={styles.logoSmall}>
                <MaterialCommunityIcons
                  name="home-variant"
                  size={20}
                  color={Colors.white}
                />
              </View>
              <View>
                <Text style={styles.deliverTo}>BUILD MART B2B</Text>
                <Text style={styles.greeting}>
                  {user ? `Hi, ${user.fullName.split(' ')[0]}` : 'Site Procurement'}
                </Text>
              </View>
            </View>

            {!user ? (
              <Pressable
                onPress={() => router.push('/login')}
                style={styles.signInPill}
              >
                <Text style={styles.signInPillText}>Sign In</Text>
              </Pressable>
            ) : (
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>
                  {user.role === 'VENDOR_OWNER' ? 'VERIFIED' : 'BUYER'}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.inkSecondary} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search cement, steel, brand, or HSN..."
              placeholderTextColor={Colors.inkMuted}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={Colors.inkMuted}
                />
              </Pressable>
            )}
          </View>

          <View style={styles.promoCard}>
            <Text style={styles.promoBadge}>GST-READY • DIRECT SITE DELIVERY</Text>
            <Text style={styles.promoTitle}>
              Verified Indian Building Materials
            </Text>
            <Text style={styles.promoSub}>
              Real-time yard inventory, transparent HSN slabs &amp; BIS-certified
              stock.
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setSelectedCat('ALL')}
              style={[
                styles.chip,
                selectedCat === 'ALL' && styles.chipActive,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCat === 'ALL' && styles.chipTextActive,
                ]}
              >
                All ({products.length})
              </Text>
            </Pressable>

            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCat(cat.id)}
                style={[
                  styles.chip,
                  selectedCat === cat.id && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedCat === cat.id && styles.chipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Available Materials</Text>
            <Text style={styles.sectionCount}>{filtered.length} listed</Text>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={Colors.brandOrange} />
              <Text style={styles.stateText}>Loading live catalog...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Could not load catalog</Text>
              <Text style={styles.errorSub}>{error}</Text>
              <Pressable onPress={() => loadCatalog()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : filtered.length === 0 ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>No matching products found.</Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {filtered.map((product) => {
                const sku = product.skus[0];
                const available = sku?.inventory?.availableQty ?? 0;
                const savingsPct =
                  sku && sku.mrpPaise > sku.sellingPricePaise
                    ? Math.round(
                        ((sku.mrpPaise - sku.sellingPricePaise) /
                          sku.mrpPaise) *
                          100,
                      )
                    : 0;

                return (
                  <Pressable
                    key={product.id}
                    onPress={() => router.push(`/product/${product.slug}`)}
                    style={styles.productCard}
                  >
                    <View style={styles.badgeRow}>
                      <View style={styles.hsnBadge}>
                        <Text style={styles.hsnText}>
                          HSN {product.hsnCode} • GST{' '}
                          {formatGstRate(product.gstRateBps)}
                        </Text>
                      </View>
                      {product.isBisCertified && (
                        <View style={styles.bisBadge}>
                          <Text style={styles.bisText}>BIS Certified</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.brandLabel}>{product.brand}</Text>
                    <Text style={styles.productTitle}>{product.title}</Text>
                    <Text style={styles.sellerLine}>
                      Sold by {product.vendor?.tradeName ?? 'Verified Supplier'}
                      {sku
                        ? ` • ${sku.variantName} • MOQ ${sku.minOrderQty}`
                        : ''}
                    </Text>

                    {sku && (
                      <View style={styles.priceFooter}>
                        <View>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceMain}>
                              {formatPaiseToInr(sku.sellingPricePaise)}
                            </Text>
                            <Text style={styles.priceUnit}>
                              /{sku.unit} + GST
                            </Text>
                          </View>
                          <View style={styles.mrpRow}>
                            <Text style={styles.mrpText}>
                              MRP {formatPaiseToInr(sku.mrpPaise)}
                            </Text>
                            {savingsPct > 0 && (
                              <Text style={styles.saveText}>
                                Save {savingsPct}%
                              </Text>
                            )}
                            <Text style={styles.stockText}>
                              • {available} in stock
                            </Text>
                          </View>
                        </View>

                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(product);
                          }}
                          disabled={available < sku.minOrderQty}
                          style={[
                            styles.addBtn,
                            addedSkuId === sku.id && styles.addBtnAdded,
                            available < sku.minOrderQty && { opacity: 0.4 },
                          ]}
                        >
                          <Text style={styles.addBtnText}>
                            {addedSkuId === sku.id
                              ? '✓ Added'
                              : `+ Add ${sku.minOrderQty}`}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { alignItems: 'center', paddingBottom: 32 },
  frame: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoSmall: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deliverTo: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.brandOrange,
    letterSpacing: 0.8,
  },
  greeting: { fontSize: 16, fontWeight: '800', color: Colors.inkPrimary },
  signInPill: {
    backgroundColor: Colors.brandOrange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  signInPillText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  rolePill: {
    backgroundColor: Colors.brandOrangeSoft,
    borderWidth: 1,
    borderColor: Colors.brandOrangeBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.brandOrange,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.inkPrimary },
  promoCard: {
    backgroundColor: Colors.brandOrange,
    borderRadius: 18,
    padding: 18,
    gap: 6,
  },
  promoBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.88)',
    letterSpacing: 0.8,
  },
  promoTitle: { fontSize: 20, fontWeight: '800', color: Colors.white },
  promoSub: {
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.9)',
  },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.inkPrimary,
    borderColor: Colors.inkPrimary,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.inkSecondary },
  chipTextActive: { color: Colors.white },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.inkPrimary },
  sectionCount: { fontSize: 12, color: Colors.inkSecondary },
  stateBox: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stateText: { fontSize: 13, color: Colors.inkSecondary },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 6,
  },
  errorTitle: { fontSize: 14, fontWeight: '700', color: '#991B1B' },
  errorSub: { fontSize: 12, color: '#B91C1C' },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  cardList: { gap: 12 },
  productCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hsnBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hsnText: { fontSize: 10, fontWeight: '700', color: '#1D4ED8' },
  bisBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bisText: { fontSize: 10, fontWeight: '700', color: '#047857' },
  brandLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '800',
    color: Colors.brandOrange,
    textTransform: 'uppercase',
  },
  productTitle: { fontSize: 16, fontWeight: '800', color: Colors.inkPrimary },
  sellerLine: { fontSize: 12, color: Colors.inkSecondary },
  priceFooter: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  priceMain: { fontSize: 18, fontWeight: '800', color: Colors.inkPrimary },
  priceUnit: { fontSize: 11, color: Colors.inkSecondary },
  mrpRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  mrpText: {
    fontSize: 11,
    color: Colors.inkMuted,
    textDecorationLine: 'line-through',
  },
  saveText: { fontSize: 11, fontWeight: '700', color: Colors.success },
  stockText: { fontSize: 11, color: Colors.inkSecondary },
  addBtn: {
    backgroundColor: Colors.brandOrange,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnAdded: { backgroundColor: Colors.success },
  addBtnText: { fontSize: 12, fontWeight: '700', color: Colors.white },
});