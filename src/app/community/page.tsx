'use client';

import React, { useState } from 'react';
import {
  INITIAL_MOCK_POSTS,
  type CommunityPostType,
  type MockCommunityPost,
} from '@/lib/mock/community';

const POST_TYPES: CommunityPostType[] = ['Show and tell', 'Question', 'Review'];

const TYPE_BG: Record<CommunityPostType, string> = {
  'Show and tell': 'bg-pink',
  Question: 'bg-lilac',
  Review: 'bg-sage',
};

export default function CommunityPage() {
  const [posts, setPosts] = useState<MockCommunityPost[]>(INITIAL_MOCK_POSTS);
  const [filter, setFilter] = useState<'All' | CommunityPostType>('All');

  // New post form state
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState<CommunityPostType>('Show and tell');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewImage(URL.createObjectURL(file));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim() && !newImage) return;
    const post: MockCommunityPost = {
      id: `p-${Date.now()}`,
      author: 'You',
      type: newType,
      text: newText.trim() || 'Shared a photo',
      likes: 0,
      comments: [],
      imageUrl: newImage || undefined,
    };
    setPosts((prev) => [post, ...prev]);
    setNewText('');
    setNewImage(null);
    setFilter('All');
  };

  const toggleLike = (id: string) => {
    const currentlyLiked = Boolean(likedIds[id]);
    setLikedIds((prev) => ({ ...prev, [id]: !currentlyLiked }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, likes: p.likes + (currentlyLiked ? -1 : 1) } : p
      )
    );
  };

  const addComment = (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: [...p.comments, { author: 'You', text }] }
          : p
      )
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const visiblePosts = posts.filter(
    (p) => filter === 'All' || p.type === filter
  );

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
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

        <div className="flex items-center gap-3 flex-wrap">
          <label className="tb text-xs cursor-pointer bg-card">
            Add a photo of your work
            <input type="file" accept="image/*" onChange={handlePhotoUpload} hidden />
          </label>
          {newImage && (
            <button
              type="button"
              onClick={() => setNewImage(null)}
              className="tag bg-pink text-xs cursor-pointer"
            >
              Remove photo ✕
            </button>
          )}
        </div>

        {newImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={newImage}
            alt="Photo preview"
            className="max-w-[220px] max-h-[160px] border-3 border-ink rounded-[12px] shadow-[4px_4px_0_#2A2528]"
          />
        )}

        <button type="submit" className="bt bg-sage self-end px-6">
          Post
        </button>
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
        {visiblePosts.map((post) => {
          const liked = Boolean(likedIds[post.id]);
          const commentsOpen = Boolean(openComments[post.id]);

          return (
            <article key={post.id} className="c bg-card p-5 flex flex-col gap-3">
              <div className="flex gap-3 items-center flex-wrap">
                <div
                  className={`c ${TYPE_BG[post.type]} w-11 h-11 rounded-[10px] flex items-center justify-center font-display font-bold text-lg shadow-[3px_3px_0_#2A2528]`}
                >
                  {post.author[0]}
                </div>
                <b className="font-display text-base">{post.author}</b>
                <span className={`tag ${TYPE_BG[post.type]} text-xs px-2.5 py-0`}>
                  {post.type}
                </span>
              </div>

              <p className="text-base text-ink">{post.text}</p>

              {post.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.imageUrl}
                  alt="Shared community work"
                  className="w-full max-w-[320px] border-3 border-ink rounded-[14px] shadow-[4px_4px_0_#2A2528]"
                />
              )}

              <div className="flex gap-2.5 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => toggleLike(post.id)}
                  className={`tb text-xs px-4 py-1 min-h-[38px] ${
                    liked ? 'bg-pink' : 'bg-card'
                  }`}
                >
                  Like {post.likes}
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
                          {c.author[0]}
                        </div>
                        <div className="c bg-butter px-3 py-1.5 rounded-[12px] shadow-[3px_3px_0_#2A2528]">
                          <b className="text-xs block">{c.author}</b>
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
                      addComment(post.id);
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
                      className="bt bg-sage px-4 py-1.5 min-h-[42px] text-sm"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
