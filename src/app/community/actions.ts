'use server';

import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser, getOrCreateFirebaseUserProfile } from '@/lib/firebase/session';

export type CommunityPostType = 'Show and tell' | 'Question' | 'Review';

export interface CommunityComment {
  author_name: string;
  text: string;
  created_at: string;
}

export interface CommunityPost {
  id: string;
  author_id: string;
  author_name: string;
  type: CommunityPostType;
  text: string;
  likes_count: number;
  liked_by_me: boolean;
  comments: CommunityComment[];
  created_at: string;
}

const VALID_TYPES = new Set<CommunityPostType>(['Show and tell', 'Question', 'Review']);

export async function getCommunityPostsAction(): Promise<{
  authenticated: boolean;
  posts: CommunityPost[];
}> {
  const user = await getCurrentFirebaseUser();
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { authenticated: Boolean(user), posts: [] };
  }

  try {
    const db = getFirestore(adminApp);
    const snap = await db
      .collection('community_posts')
      .orderBy('created_at', 'desc')
      .limit(50)
      .get();

    const posts: CommunityPost[] = snap.docs.map((doc) => {
      const d = doc.data();
      const likedBy = Array.isArray(d.liked_by) ? (d.liked_by as string[]) : [];
      const rawComments = Array.isArray(d.comments) ? d.comments : [];
      return {
        id: doc.id,
        author_id: String(d.author_id || ''),
        author_name: String(d.author_name || 'Maker'),
        type: VALID_TYPES.has(d.type as CommunityPostType)
          ? (d.type as CommunityPostType)
          : 'Show and tell',
        text: String(d.text || ''),
        likes_count: typeof d.likes_count === 'number' ? d.likes_count : likedBy.length,
        liked_by_me: user ? likedBy.includes(user.uid) : false,
        comments: rawComments.map((c: Record<string, unknown>) => ({
          author_name: String(c.author_name || 'Maker'),
          text: String(c.text || ''),
          created_at: String(c.created_at || ''),
        })),
        created_at: String(d.created_at || ''),
      };
    });

    return { authenticated: Boolean(user), posts };
  } catch (err) {
    console.error('[getCommunityPostsAction] Firestore error:', err);
    return { authenticated: Boolean(user), posts: [] };
  }
}

export async function createCommunityPostAction(input: {
  type: CommunityPostType;
  text: string;
}): Promise<{ success: boolean; post?: CommunityPost; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please sign in to post in the community.' };
  }

  const text = input.text.trim().slice(0, 1000);
  if (!text) {
    return { success: false, error: 'Write something before posting.' };
  }

  const type = VALID_TYPES.has(input.type) ? input.type : 'Show and tell';
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const profile = await getOrCreateFirebaseUserProfile(user.uid, {
      displayName: typeof user.name === 'string' ? user.name : null,
      email: user.email ?? null,
    });
    const authorName =
      profile?.display_name || user.email?.split('@')[0] || 'Maker';
    const now = new Date().toISOString();

    const db = getFirestore(adminApp);
    const docRef = db.collection('community_posts').doc();
    await docRef.set({
      author_id: user.uid,
      author_name: authorName,
      type,
      text,
      likes_count: 0,
      liked_by: [],
      comments: [],
      created_at: now,
    });

    return {
      success: true,
      post: {
        id: docRef.id,
        author_id: user.uid,
        author_name: authorName,
        type,
        text,
        likes_count: 0,
        liked_by_me: false,
        comments: [],
        created_at: now,
      },
    };
  } catch (err) {
    console.error('[createCommunityPostAction] Firestore error:', err);
    return { success: false, error: 'Failed to publish post.' };
  }
}

export async function toggleCommunityLikeAction(
  postId: string
): Promise<{ success: boolean; liked?: boolean; likes_count?: number; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please sign in to like posts.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docRef = db.collection('community_posts').doc(postId);

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists) {
        throw new Error('POST_NOT_FOUND');
      }
      const d = snap.data()!;
      const likedBy = Array.isArray(d.liked_by) ? (d.liked_by as string[]) : [];
      const alreadyLiked = likedBy.includes(user.uid);

      if (alreadyLiked) {
        const nextCount = Math.max(0, likedBy.length - 1);
        tx.update(docRef, {
          liked_by: FieldValue.arrayRemove(user.uid),
          likes_count: nextCount,
        });
        return { liked: false, likes_count: nextCount };
      } else {
        const nextCount = likedBy.length + 1;
        tx.update(docRef, {
          liked_by: FieldValue.arrayUnion(user.uid),
          likes_count: nextCount,
        });
        return { liked: true, likes_count: nextCount };
      }
    });

    return { success: true, ...result };
  } catch (err) {
    console.error('[toggleCommunityLikeAction] Firestore error:', err);
    return { success: false, error: 'Failed to update like.' };
  }
}

export async function addCommunityCommentAction(input: {
  postId: string;
  text: string;
}): Promise<{ success: boolean; comment?: CommunityComment; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please sign in to comment.' };
  }

  const text = input.text.trim().slice(0, 500);
  if (!text) return { success: false, error: 'Write a comment first.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const profile = await getOrCreateFirebaseUserProfile(user.uid, {
      displayName: typeof user.name === 'string' ? user.name : null,
      email: user.email ?? null,
    });
    const authorName =
      profile?.display_name || user.email?.split('@')[0] || 'Maker';

    const comment: CommunityComment = {
      author_name: authorName,
      text,
      created_at: new Date().toISOString(),
    };

    const db = getFirestore(adminApp);
    await db
      .collection('community_posts')
      .doc(input.postId)
      .update({
        comments: FieldValue.arrayUnion({
          author_id: user.uid,
          ...comment,
        }),
      });

    return { success: true, comment };
  } catch (err) {
    console.error('[addCommunityCommentAction] Firestore error:', err);
    return { success: false, error: 'Failed to post comment.' };
  }
}
