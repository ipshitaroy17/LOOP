// MOCK: Sample seller pricing calculator defaults and orders for preview UI only.

export interface MockOrder {
  id: string;
  name: string;
  status: 0 | 1 | 2; // 0: Requested, 1: Making, 2: Shipped
}

export const INITIAL_MOCK_ORDERS: MockOrder[] = [
  { id: 'o1', name: 'Daisy keychain x3', status: 0 },
  { id: 'o2', name: 'Mini bunny', status: 1 },
  { id: 'o3', name: 'Market tote', status: 2 },
];

export const ORDER_COLUMNS = [
  { title: 'Requested', bg: 'bg-pink' },
  { title: 'Making', bg: 'bg-butter' },
  { title: 'Shipped', bg: 'bg-sage' },
] as const;
