// MOCK: Sample yarn and hook stash items for preview UI only.

export interface MockYarnItem {
  id: string;
  name: string;
  color: string;
  weight: string;
  yardage: number;
}

export const MOCK_YARN_COLORS = [
  '#F7C4D0',
  '#FBE9A0',
  '#D9CCF2',
  '#BDDBB6',
  '#FFF4DE',
];

export const MOCK_YARN_WEIGHTS = ['Lace', 'Sport', 'Worsted', 'Bulky'];

export const INITIAL_MOCK_STASH: MockYarnItem[] = [
  { id: 'y1', name: 'Cream cotton', color: '#FFF4DE', weight: 'Worsted', yardage: 200 },
  { id: 'y2', name: 'Sage acrylic', color: '#BDDBB6', weight: 'Worsted', yardage: 150 },
];

export const INITIAL_MOCK_HOOKS = ['3.5 mm', '4 mm'];
