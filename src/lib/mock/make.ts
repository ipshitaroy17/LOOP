// MOCK: Sample data for "I want to make this" pattern proposal preview UI only.

export const MOCK_MAKE_OPTIONS = [
  'Pattern and videos',
  'Pattern',
  'Find videos',
  'Explain it',
] as const;

export const MOCK_PROPOSED_PATTERN = {
  materials: 'Yarn and hook to match your photo, stitch markers, yarn needle',
  steps: [
    'Start with a magic ring',
    'Build the centre in rounds',
    'Shape the body with steady increases',
    'Finish and weave in ends',
  ],
  videoCandidates: ['Candidate 1: Beginner Magic Ring', 'Candidate 2: Flat Circle Guide', 'Candidate 3: Weaving Ends'],
};
