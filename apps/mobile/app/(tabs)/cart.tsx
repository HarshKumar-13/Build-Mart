import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { useCart } from '../../context/cart-context';
import { formatGstRate, formatPaiseToInr } from '../../lib/format';

export default function CartScreen() {
  const router = useRouter();
  const {
    items,
    subtotalPaise,
    taxPaise,
    totalPaise,
    updateQuantity,
    removeItem,
  } = useCart();

  return (
    <SafeAreaView style={styles.outer} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <Text style={styles.heading}>Your Procurement Cart</Text>

          {items.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="cart-outline"
                size={40}
                color={Colors.inkMuted}
              />
              <Text style={styles.emptyTitle}>Cart is empty</Text>
              <Text style={styles.emptySub}>
                Add materials from the catalog to see live GST totals and lock
                yard stock.
              </Text>
              <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={styles.browseBtn}
              >
                <Text style={styles.browseBtnText}>Browse Catalog</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {items.map((item) => (
                <View key={item.skuId} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex}>
                      <Text style={styles.brand}>{item.brand}</Text>
                      <Text style={styles.title}>{item.productTitle}</Text>
                      <Text style={styles.meta}>
                        {item.variantName} • HSN {item.hsnCode} • GST{' '}
                        {formatGstRate(item.gstRateBps)}
                      </Text>
                    </View>
                    <Pressable onPress={() => removeItem(item.skuId)}>
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#DC2626"
                      />
                    </Pressable>
                  </View>

                  <View style={styles.itemBottom}>
                    <Text style={styles.price}>
                      {formatPaiseToInr(item.unitPricePaise * item.quantity)}
                    </Text>
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() =>
                          updateQuantity(item.skuId, item.quantity - 1)
                        }
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepText}>−</Text>
                      </Pressable>
                      <Text style={styles.qtyText}>{item.quantity}</Text>
                      <Pressable
                        onPress={() =>
                          updateQuantity(item.skuId, item.quantity + 1)
                        }
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepText}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}

              <View style={styles.summaryCard}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Subtotal</Text>
                  <Text style={styles.rowVal}>
                    {formatPaiseToInr(subtotalPaise)}
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Estimated GST</Text>
                  <Text style={styles.rowVal}>
                    {formatPaiseToInr(taxPaise)}
                  </Text>
                </View>
                <View style={[styles.row, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total Payable</Text>
                  <Text style={styles.totalVal}>
                    {formatPaiseToInr(totalPaise)}
                  </Text>
                </View>
                <Text style={styles.nextHint}>
                  Next step: Site address selection &amp; atomic checkout.
                </Text>
              </View>
            </>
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
    padding: 18,
    gap: 14,
  },
  flex: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.inkPrimary },
  emptyBox: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.inkPrimary },
  emptySub: {
    fontSize: 13,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  browseBtn: {
    marginTop: 8,
    backgroundColor: Colors.brandOrange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  browseBtnText: { fontSize: 13, fontWeight: '700', color: Colors.white },
  itemCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  itemTop: { flexDirection: 'row', gap: 10 },
  brand: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.brandOrange,
    textTransform: 'uppercase',
  },
  title: { fontSize: 15, fontWeight: '700', color: Colors.inkPrimary },
  meta: { fontSize: 12, color: Colors.inkSecondary, marginTop: 2 },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  price: { fontSize: 16, fontWeight: '800', color: Colors.inkPrimary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepText: { fontSize: 16, fontWeight: '700', color: Colors.inkPrimary },
  qtyText: { fontSize: 14, fontWeight: '700', color: Colors.inkPrimary },
  summaryCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabel: { fontSize: 13, color: Colors.inkSecondary },
  rowVal: { fontSize: 13, fontWeight: '600', color: Colors.inkPrimary },
  totalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: Colors.inkPrimary },
  totalVal: { fontSize: 17, fontWeight: '800', color: Colors.brandOrange },
  nextHint: {
    marginTop: 6,
    fontSize: 12,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
});