import { useRouter } from 'expo-router';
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
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/auth-context';
import { apiFetch } from '../../lib/api';
import { formatPaiseToInr } from '../../lib/format';

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  createdAt: string;
  subOrders?: { id: string; subOrderNumber: string; status: string }[];
}

export default function OrdersScreen() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiFetch<OrderSummary[]>('/orders', { token })
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <SafeAreaView style={styles.outer} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <Text style={styles.heading}>My Orders</Text>

          {!user ? (
            <View style={styles.card}>
              <Text style={styles.sub}>
                Sign in with your mobile number to track orders and GST invoices.
              </Text>
              <Pressable
                onPress={() => router.push('/login')}
                style={styles.btn}
              >
                <Text style={styles.btnText}>Sign In</Text>
              </Pressable>
            </View>
          ) : loading ? (
            <ActivityIndicator color={Colors.brandOrange} />
          ) : orders.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.sub}>No orders placed yet.</Text>
            </View>
          ) : (
            orders.map((order) => (
              <View key={order.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.orderNum}>{order.orderNumber}</Text>
                  <Text style={styles.status}>{order.status}</Text>
                </View>
                <Text style={styles.amount}>
                  {formatPaiseToInr(order.totalPaise)} • Payment:{' '}
                  {order.paymentStatus}
                </Text>
                {order.subOrders?.map((sub) => (
                  <Text key={sub.id} style={styles.subLine}>
                    Shipment {sub.subOrderNumber}: {sub.status}
                  </Text>
                ))}
              </View>
            ))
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
    gap: 12,
  },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.inkPrimary },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 6,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  orderNum: { fontSize: 15, fontWeight: '800', color: Colors.inkPrimary },
  status: { fontSize: 12, fontWeight: '700', color: Colors.brandOrange },
  amount: { fontSize: 14, fontWeight: '600', color: Colors.inkPrimary },
  subLine: { fontSize: 12, color: Colors.inkSecondary },
  sub: { fontSize: 13, color: Colors.inkSecondary },
  btn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.brandOrange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { fontSize: 13, fontWeight: '700', color: Colors.white },
});