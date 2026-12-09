import { connection } from 'next/server';
import { getFollowedCreatorsAction } from './actions';
import CreatorsClient from './CreatorsClient';

export const instant = false;

export default async function CreatorsPage() {
  await connection();
  const data = await getFollowedCreatorsAction();

  return (
    <CreatorsClient
      authenticated={data.authenticated}
      initialFollowedIds={data.followedIds}
    />
  );
}
