// MOCK: Sample AI Coach context and canned responses for preview UI only.

export interface MockCoachMessage {
  id: string;
  sender: 'user' | 'coach';
  text: string;
}

export const MOCK_COACH_CONTEXT = {
  projectTitle: 'Daisy keychain',
  videoTimestamp: 'Video at 3:40',
  currentStep: 'Step 3 of 5',
};

export const MOCK_COACH_SUGGESTIONS = [
  'What does inc mean?',
  'Explain the magic ring',
  'How do I count rounds?',
];

export function getMockCoachReply(question: string): string {
  if (/inc|two stitch/i.test(question)) {
    return 'An increase is two stitches in one hole. It adds width so your circle stays flat. At 3:40 you are building the centre.';
  }
  if (/ring/i.test(question)) {
    return 'The magic ring is a loop you pull tight at the end, so the centre has no hole.';
  }
  if (/count|round/i.test(question)) {
    return 'Count your stitches at the end of each round and compare with the number in brackets in the pattern.';
  }
  return 'I would explain this using your current step. This is a sample reply; the real AI coach is not connected yet.';
}
