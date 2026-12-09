import { connection } from 'next/server';
import { getCommunityPostsAction } from './actions';
import CommunityClient from './CommunityClient';

export const instant = false;

export default async function CommunityPage() {
  await connection();
  const data = await getCommunityPostsAction();

  return (
    <CommunityClient
      authenticated={data.authenticated}
      initialPosts={data.posts}
    />
  );
}
