// MOCK: Sample community posts, likes, and comments for preview UI only.

export type CommunityPostType = 'Show and tell' | 'Question' | 'Review';

export interface MockCommunityPost {
  id: string;
  author: string;
  type: CommunityPostType;
  text: string;
  likes: number;
  comments: Array<{ author: string; text: string }>;
  imageUrl?: string;
}

export const INITIAL_MOCK_POSTS: MockCommunityPost[] = [
  {
    id: 'p1',
    author: 'Juno',
    type: 'Show and tell',
    text: 'Finished my first daisy keychain!',
    likes: 12,
    comments: [
      { author: 'Teddy', text: 'So cute! Which yarn did you use?' },
      { author: 'Sol', text: 'Love the yellow centre.' },
    ],
  },
  {
    id: 'p2',
    author: 'Teddy',
    type: 'Question',
    text: 'My circle keeps curling. Too many increases?',
    likes: 4,
    comments: [
      { author: 'Sol', text: 'Try fewer increases in round 2.' },
      { author: 'Juno', text: 'Count your stitches after every round.' },
    ],
  },
  {
    id: 'p3',
    author: 'Sol',
    type: 'Review',
    text: 'The bunny tutorial was easy to follow.',
    likes: 9,
    comments: [{ author: 'Teddy', text: 'Agreed, the video is clear.' }],
  },
];
