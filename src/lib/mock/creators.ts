// MOCK: Sample crochet creators list for preview UI only.

export interface MockCreator {
  id: string;
  name: string;
  specialty: string;
  color: string;
}

export const MOCK_CREATORS: MockCreator[] = [
  { id: 'c1', name: 'Mira Knots', specialty: 'Amigurumi', color: 'bg-pink' },
  { id: 'c2', name: 'Juno Loops', specialty: 'Flowers', color: 'bg-butter' },
  { id: 'c3', name: 'Teddy Hooks', specialty: 'Bags', color: 'bg-lilac' },
  { id: 'c4', name: 'Sol Stitch', specialty: 'Home decor', color: 'bg-sage' },
  { id: 'c5', name: 'Pip Yarn', specialty: 'Keychains', color: 'bg-pink' },
  { id: 'c6', name: 'Wren Weaves', specialty: 'Clothing', color: 'bg-butter' },
];
