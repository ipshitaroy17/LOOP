import { connection } from 'next/server';
import { getSellerDataAction } from './actions';
import SellClient from './SellClient';

export const instant = false;

export default async function SellerToolsPage() {
  await connection();
  const data = await getSellerDataAction();

  return (
    <SellClient
      authenticated={data.authenticated}
      initialPricing={data.pricing}
      initialOrders={data.orders}
    />
  );
}
