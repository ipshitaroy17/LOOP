'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  addCommunityCommentAction,
  createCommunityPostAction,
  toggleCommunityLikeAction,
  type CommunityPost,
  type CommunityPostType,
} from './actions';

const POST_TYPES: CommunityPostType[] = ['Show and tell', 'Question', 'Review'];

const TYPE_BG: Record<CommunityPostType, string> = {
  'Show and tell': 'bg-pink',
  Question: 'bg-lilac',
  Review: 'bg-sage',
};

interface CommunityClientProps {
  authenticated: boolean;
  initialPosts: CommunityPost[];
}

export default function CommunityClient({
  authenticated,
  initialPosts,
}: CommunityClientProps) {
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [filter, setFilter] = useState<'All' | CommunityPostType>('All');
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState<CommunityPostType>('Show and tell');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) {
      setErrorMsg('Write something before posting.');
      return;
    }
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createCommunityPostAction({
        type: newType,
        text: newText.trim(),
      });
      if (!res.success || !res.post) {
        setErrorMsg(res.error || 'Could not publish post.');
        return;
      }
      setPosts((prev) => [res.post!, ...prev]);
      setNewText('');
      setFilter('All');
    });
  };

  const handleToggleLike = (postId: string) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await toggleCommunityLikeAction(postId);
      if (!res.success) {
        setErrorMsg(res.error || 'Could not update like.');
        return;
      }
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                liked_by_me: Boolean(res.liked),
                likes_count: res.likes_count ?? p.likes_count,
              }
            : p
        )
      );
    });
  };

  const handleAddComment = (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await addCommunityCommentAction({ postId, text });
      if (!res.success || !res.comment) {
        setErrorMsg(res.error || 'Could not add comment.');
        return;
      }
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: [...p.comments, res.comment!] }
            : p
        )
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    });
  };

  const visiblePosts = posts.filter(
    (p) => filter === 'All' || p.type === filter
  );

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Community</span>
          <span className="tag bg-pink text-xs">Share and ask</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Community
        </h1>
      </div>

      {/* Create Post Card */}
      <form onSubmit={handlePublish} className="c bg-butter p-5 flex flex-col gap-3">
        <textarea
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          rows={3}
          placeholder="Share a finished project or ask a question"
          aria-label="New post"
          className="in min-h-[84px]"
        />

        <div className="flex gap-2 flex-wrap">
          {POST_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setNewType(t)}
              className={`tb text-xs px-3.5 py-1 min-h-[36px] ${
                newType === t ? 'on bg-card' : TYPE_BG[t]
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {errorMsg && (
          <span className="tag bg-pink text-xs self-start" role="alert">
            {errorMsg}
          </span>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap">
          {!authenticated ? (
            <Link href="/login?redirect=/community" className="text-xs font-bold underline">
              Sign in to post, like, or comment
            </Link>
          ) : (
            <span />
          )}
          <button type="submit" disabled={isPending} className="bt bg-sage px-6">
            {isPending ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {(['All', ...POST_TYPES] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`tb text-xs px-4 py-1.5 min-h-[38px] ${
              filter === t ? 'on bg-butter' : 'bg-card'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="flex flex-col gap-5">
        {visiblePosts.length > 0 ? (
          visiblePosts.map((post) => {
            const commentsOpen = Boolean(openComments[post.id]);

            return (
              <article key={post.id} className="c bg-card p-5 flex flex-col gap-3">
                <div className="flex gap-3 items-center flex-wrap">
                  <div
                    className={`c ${TYPE_BG[post.type]} w-11 h-11 rounded-[10px] flex items-center justify-center font-display font-bold text-lg shadow-[3px_3px_0_#2A2528]`}
                  >
                    {post.author_name[0]?.toUpperCase() || 'M'}
                  </div>
                  <b className="font-display text-base">{post.author_name}</b>
                  <span className={`tag ${TYPE_BG[post.type]} text-xs px-2.5 py-0`}>
                    {post.type}
                  </span>
                </div>

                <p className="text-base text-ink">{post.text}</p>

                <div className="flex gap-2.5 flex-wrap pt-1">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleLike(post.id)}
                    className={`tb text-xs px-4 py-1 min-h-[38px] ${
                      post.liked_by_me ? 'bg-pink' : 'bg-card'
                    }`}
                  >
                    Like {post.likes_count}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenComments((prev) => ({ ...prev, [post.id]: !commentsOpen }))
                    }
                    className={`tb text-xs px-4 py-1 min-h-[38px] ${
                      commentsOpen ? 'bg-butter' : 'bg-card'
                    }`}
                  >
                    Comment {post.comments.length}
                  </button>
                </div>

                {commentsOpen && (
                  <div className="pt-3 border-t-3 border-dashed border-ink flex flex-col gap-2.5">
                    {post.comments.length > 0 ? (
                      post.comments.map((c, idx) => (
                        <div key={idx} className="flex gap-2.5 items-start">
                          <div className="c bg-lilac w-8 h-8 rounded-[8px] flex items-center justify-center font-display font-bold text-sm shadow-[2px_2px_0_#2A2528] shrink-0">
                            {c.author_name[0]?.toUpperCase() || 'M'}
                          </div>
                          <div className="c bg-butter px-3 py-1.5 rounded-[12px] shadow-[3px_3px_0_#2A2528]">
                            <b className="text-xs block">{c.author_name}</b>
                            <p className="text-sm">{c.text}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-ink/70">No comments yet. Be the first!</p>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddComment(post.id);
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        value={commentInputs[post.id] || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a comment"
                        aria-label="Write a comment"
                        className="in min-h-[42px] py-1.5 text-sm flex-1"
                      />
                      <button
                        type="submit"
                        disabled={isPending}
                        className="bt bg-sage px-4 py-1.5 min-h-[42px] text-sm"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })
        ) : (
          <div className="c bg-card p-8 text-center flex flex-col gap-2">
            <h2 className="font-display font-bold text-xl">No posts yet</h2>
            <p className="text-sm text-ink/75">
              Be the first maker to share a project or ask a crochet question!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
