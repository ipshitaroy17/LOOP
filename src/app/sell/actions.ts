'use server';

import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';

export interface SellerOrder {
  id: string;
  user_id: string;
  name: string;
  status: 0 | 1 | 2;
  created_at: string;
}

export interface SellerPricing {
  yarn: number;
  materials: number;
  packaging: number;
  hours: number;
  rate: number;
  feePct: number;
  marginPct: number;
}

const DEFAULT_PRICING: SellerPricing = {
  yarn: 300,
  materials: 50,
  packaging: 30,
  hours: 4,
  rate: 100,
  feePct: 8,
  marginPct: 20,
};

export async function getSellerDataAction(): Promise<{
  authenticated: boolean;
  pricing: SellerPricing;
  orders: SellerOrder[];
}> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { authenticated: false, pricing: DEFAULT_PRICING, orders: [] };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { authenticated: true, pricing: DEFAULT_PRICING, orders: [] };
  }

  try {
    const db = getFirestore(adminApp);
    const [userDoc, ordersSnap] = await Promise.all([
      db.collection('users').doc(user.uid).get(),
      db
        .collection('seller_orders')
        .where('user_id', '==', user.uid)
        .get(),
    ]);

    const savedPricing = userDoc.data()?.seller_pricing as Partial<SellerPricing> | undefined;
    const pricing: SellerPricing = { ...DEFAULT_PRICING, ...(savedPricing ?? {}) };

    const orders: SellerOrder[] = ordersSnap.docs
      .map((doc) => {
        const d = doc.data();
        const rawStatus = Number(d.status);
        const status: 0 | 1 | 2 = rawStatus === 1 ? 1 : rawStatus === 2 ? 2 : 0;
        return {
          id: doc.id,
          user_id: String(d.user_id || user.uid),
          name: String(d.name || ''),
          status,
          created_at: String(d.created_at || ''),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    return { authenticated: true, pricing, orders };
  } catch (err) {
    console.error('[getSellerDataAction] Firestore error:', err);
    return { authenticated: true, pricing: DEFAULT_PRICING, orders: [] };
  }
}

export async function saveSellerPricingAction(
  pricing: SellerPricing
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Sign in to save pricing.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    await db
      .collection('users')
      .doc(user.uid)
      .set(
        {
          seller_pricing: pricing,
          updated_at: new Date().toISOString(),
        },
        { merge: true }
      );
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to save pricing.' };
  }
}

export async function addSellerOrderAction(
  rawName: string
): Promise<{ success: boolean; order?: SellerOrder; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Sign in to add orders.' };

  const name = rawName.trim().slice(0, 80);
  if (!name) return { success: false, error: 'Enter an order name.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const now = new Date().toISOString();
    const docRef = db.collection('seller_orders').doc();
    const payload = {
      user_id: user.uid,
      name,
      status: 0 as const,
      created_at: now,
    };
    await docRef.set(payload);
    return { success: true, order: { id: docRef.id, ...payload } };
  } catch {
    return { success: false, error: 'Failed to add order.' };
  }
}

export async function advanceSellerOrderAction(
  orderId: string
): Promise<{ success: boolean; status?: 0 | 1 | 2; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Authentication required.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docRef = db.collection('seller_orders').doc(orderId);
    const snap = await docRef.get();
    if (!snap.exists) return { success: false, error: 'Order not found.' };
    if (snap.data()?.user_id !== user.uid) {
      return { success: false, error: 'Not authorized.' };
    }
    const curr = Number(snap.data()?.status) || 0;
    const nextStatus: 0 | 1 | 2 = curr === 0 ? 1 : 2;
    await docRef.update({ status: nextStatus });
    return { success: true, status: nextStatus };
  } catch {
    return { success: false, error: 'Failed to update order.' };
  }
}
