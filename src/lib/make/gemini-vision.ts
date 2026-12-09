import type {
  MakeDifficulty,
  MakeGeneratedProject,
  MakeImageAnalysis,
} from './types';

const CONFIRMED_VISION_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
] as const;

export interface MakeVisionOutput {
  analysis: MakeImageAnalysis;
  project: MakeGeneratedProject | null;
}

export interface MakeVisionResult {
  ok: boolean;
  data?: MakeVisionOutput;
  modelUsed?: string;
  code?:
    | 'MISSING_API_KEY'
    | 'INVALID_API_KEY'
    | 'API_RESTRICTED'
    | 'RATE_LIMITED'
    | 'SERVICE_UNAVAILABLE'
    | 'TIMEOUT'
    | 'INVALID_AI_RESPONSE'
    | 'NETWORK_ERROR'
    | 'API_ERROR';
  error?: string;
  status: number;
}

const VALID_CRAFT_TYPES = new Set([
  'crocheted',
  'knitted',
  'other_textile',
  'non_textile',
  'unclear',
]);

const VALID_DIFFICULTIES = new Set<MakeDifficulty>([
  'beginner',
  'easy',
  'intermediate',
  'advanced',
]);

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function asNonEmptyString(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function validateAiPayload(raw: unknown): MakeVisionOutput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const a = obj.analysis as Record<string, unknown> | undefined;
  if (!a || typeof a !== 'object') return null;

  const suitableForCrochet = Boolean(a.suitableForCrochet);
  const craftType = VALID_CRAFT_TYPES.has(String(a.craftType))
    ? (String(a.craftType) as MakeImageAnalysis['craftType'])
    : 'unclear';
  const difficulty: MakeDifficulty = VALID_DIFFICULTIES.has(
    String(a.difficulty) as MakeDifficulty
  )
    ? (String(a.difficulty) as MakeDifficulty)
    : 'easy';

  const analysis: MakeImageAnalysis = {
    suitableForCrochet,
    ...(typeof a.unsuitableReason === 'string' && a.unsuitableReason.trim()
      ? { unsuitableReason: a.unsuitableReason.trim() }
      : {}),
    objectIdentified: asNonEmptyString(a.objectIdentified, 'Handmade inspiration item'),
    craftType,
    shapeAndConstruction: asNonEmptyString(
      a.shapeAndConstruction,
      'Constructed from modular crochet pieces'
    ),
    visibleStitchPatterns: asStringArray(a.visibleStitchPatterns),
    likelyYarnTypeAndTexture: asNonEmptyString(
      a.likelyYarnTypeAndTexture,
      'Medium-weight smooth yarn (estimated)'
    ),
    approximateColors: asStringArray(a.approximateColors),
    possibleTechniques: asStringArray(a.possibleTechniques),
    constructionComponents: asStringArray(a.constructionComponents),
    difficulty,
    approximateDimensions: asNonEmptyString(
      a.approximateDimensions,
      'Cannot be determined exactly from photo'
    ),
    clearlyVisible: asStringArray(a.clearlyVisible),
    reasonableEstimates: asStringArray(a.reasonableEstimates),
    cannotBeDetermined: asStringArray(a.cannotBeDetermined),
  };

  if (!suitableForCrochet) {
    return { analysis, project: null };
  }

  const p = obj.project as Record<string, unknown> | undefined;
  if (!p || typeof p !== 'object') return null;

  const ov = (p.overview as Record<string, unknown>) ?? {};
  const mat = (p.materials as Record<string, unknown>) ?? {};
  const st = (p.stitchesAndTechniques as Record<string, unknown>) ?? {};
  const pat = (p.pattern as Record<string, unknown>) ?? {};

  const rawSteps = Array.isArray(pat.roundsOrRows) ? pat.roundsOrRows : [];
  const roundsOrRows = rawSteps
    .map((s, idx) => {
      if (!s || typeof s !== 'object') return null;
      const step = s as Record<string, unknown>;
      const instruction = asNonEmptyString(step.instruction, '');
      if (!instruction) return null;
      return {
        stepNumber:
          typeof step.stepNumber === 'number' ? step.stepNumber : idx + 1,
        label: asNonEmptyString(step.label, `Step ${idx + 1}`),
        instruction,
        stitchCount: asNonEmptyString(step.stitchCount, 'Varies by gauge'),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (roundsOrRows.length === 0) return null;

  const projDifficulty: MakeDifficulty = VALID_DIFFICULTIES.has(
    String(ov.difficulty) as MakeDifficulty
  )
    ? (String(ov.difficulty) as MakeDifficulty)
    : difficulty;

  const terminology = st.terminology === 'UK' ? 'UK' : 'US';

  const project: MakeGeneratedProject = {
    overview: {
      name: asNonEmptyString(ov.name, analysis.objectIdentified),
      description: asNonEmptyString(
        ov.description,
        analysis.shapeAndConstruction
      ),
      difficulty: projDifficulty,
      estimatedTime: asNonEmptyString(ov.estimatedTime, '2–4 hours (est.)'),
      estimatedMinutes:
        typeof ov.estimatedMinutes === 'number' && ov.estimatedMinutes > 0
          ? Math.round(ov.estimatedMinutes)
          : 150,
      approximateDimensions: asNonEmptyString(
        ov.approximateDimensions,
        analysis.approximateDimensions
      ),
    },
    materials: {
      yarnType: asNonEmptyString(mat.yarnType, 'Cotton or acrylic (estimated)'),
      yarnWeight: asNonEmptyString(mat.yarnWeight, 'Worsted (4)'),
      estimatedQuantity: asNonEmptyString(
        mat.estimatedQuantity,
        '100–200 yards (estimated)'
      ),
      requiredColors: asStringArray(mat.requiredColors),
      hookSize: asNonEmptyString(mat.hookSize, '4.5mm (estimated)'),
      additionalTools: asStringArray(mat.additionalTools),
    },
    stitchesAndTechniques: {
      requiredStitches: asStringArray(st.requiredStitches),
      abbreviations: Array.isArray(st.abbreviations)
        ? st.abbreviations
            .map((x) => {
              if (!x || typeof x !== 'object') return null;
              const item = x as Record<string, unknown>;
              const abbr = asNonEmptyString(item.abbr, '');
              const meaning = asNonEmptyString(item.meaning, '');
              return abbr && meaning ? { abbr, meaning } : null;
            })
            .filter((x): x is { abbr: string; meaning: string } => x !== null)
        : [],
      unfamiliarExplanations: Array.isArray(st.unfamiliarExplanations)
        ? st.unfamiliarExplanations
            .map((x) => {
              if (!x || typeof x !== 'object') return null;
              const item = x as Record<string, unknown>;
              const technique = asNonEmptyString(item.technique, '');
              const explanation = asNonEmptyString(item.explanation, '');
              return technique && explanation ? { technique, explanation } : null;
            })
            .filter(
              (x): x is { technique: string; explanation: string } => x !== null
            )
        : [],
      terminology,
      terminologyNote: asNonEmptyString(
        st.terminologyNote,
        `Written in ${terminology} crochet terms.`
      ),
    },
    pattern: {
      assumptions: asStringArray(pat.assumptions),
      preparation: asStringArray(pat.preparation),
      roundsOrRows,
      assembly: asStringArray(pat.assembly),
      finishing: asStringArray(pat.finishing),
    },
  };

  return { analysis, project };
}

function buildJsonSchemaPrompt(params: {
  option: string;
  details: string;
  stitchTerms: 'US' | 'UK';
  adjustmentInstruction?: string;
}): string {
  return `You are an expert crochet pattern designer and visual craft analyst for Knots.
Inspect the image carefully and return ONLY valid JSON matching the exact schema below.

Honesty & accuracy rules:
- Distinguish clearly between:
  1. "clearlyVisible": details actually visible in the photo
  2. "reasonableEstimates": inferred yarn weight, hook size, dimensions, or stitch structure
  3. "cannotBeDetermined": things not visible (exact yarn brand, hidden back/interior, exact stitch gauge)
- Never claim to know the exact yarn brand, exact hook size, or exact stitch count of the original photo as a certainty. Mark inferred values as estimates and list assumptions in "pattern.assumptions".
- If the image is knitted, explain that it appears knitted and either propose a crochet-equivalent construction or, if the image is completely unsuitable for crochet recreation (e.g., blank screen, blurry unrecognizable photo, unrelated landscape/text screenshot with no object to crochet), set "suitableForCrochet": false and explain why in "unsuitableReason".
- Use ${params.stitchTerms} crochet terminology consistently and state it clearly in "terminologyNote".
- The generated pattern must be internally consistent with accurate stitch math at the end of every round/row.
- User style preference: "${params.option}".
- User optional notes: "${params.details || 'None'}".
${params.adjustmentInstruction ? `- Requested adjustment: ${params.adjustmentInstruction}` : ''}

Required JSON schema:
{
  "analysis": {
    "suitableForCrochet": boolean,
    "unsuitableReason": string (only when suitableForCrochet is false),
    "objectIdentified": string,
    "craftType": "crocheted" | "knitted" | "other_textile" | "non_textile" | "unclear",
    "shapeAndConstruction": string,
    "visibleStitchPatterns": string[],
    "likelyYarnTypeAndTexture": string,
    "approximateColors": string[],
    "possibleTechniques": string[],
    "constructionComponents": string[],
    "difficulty": "beginner" | "easy" | "intermediate" | "advanced",
    "approximateDimensions": string,
    "clearlyVisible": string[],
    "reasonableEstimates": string[],
    "cannotBeDetermined": string[]
  },
  "project": null | {
    "overview": {
      "name": string,
      "description": string,
      "difficulty": "beginner" | "easy" | "intermediate" | "advanced",
      "estimatedTime": string,
      "estimatedMinutes": number,
      "approximateDimensions": string
    },
    "materials": {
      "yarnType": string,
      "yarnWeight": string,
      "estimatedQuantity": string,
      "requiredColors": string[],
      "hookSize": string,
      "additionalTools": string[]
    },
    "stitchesAndTechniques": {
      "requiredStitches": string[],
      "abbreviations": [{ "abbr": string, "meaning": string }],
      "unfamiliarExplanations": [{ "technique": string, "explanation": string }],
      "terminology": "US" | "UK",
      "terminologyNote": string
    },
    "pattern": {
      "assumptions": string[],
      "preparation": string[],
      "roundsOrRows": [
        { "stepNumber": number, "label": string, "instruction": string, "stitchCount": string }
      ],
      "assembly": string[],
      "finishing": string[]
    }
  }
}`;
}

async function callGeminiVisionJson(
  parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  >
): Promise<MakeVisionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: 'MISSING_API_KEY',
      error: 'GEMINI_API_KEY is not configured in .env.local.',
      status: 503,
    };
  }

  let lastFailure: MakeVisionResult = {
    ok: false,
    code: 'SERVICE_UNAVAILABLE',
    error: 'Gemini Vision AI is temporarily unavailable. Please try again.',
    status: 503,
  };

  for (const model of CONFIRMED_VISION_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(30_000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 2500,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (res.status === 401) {
        return {
          ok: false,
          code: 'INVALID_API_KEY',
          error: 'Gemini API key is invalid.',
          status: 502,
        };
      }
      if (res.status === 403) {
        return {
          ok: false,
          code: 'API_RESTRICTED',
          error: 'Gemini API key lacks permission.',
          status: 403,
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Rate limit reached. Please wait a moment and try again.',
          status: 429,
        };
      }
      if (res.status === 404 || res.status === 503) {
        lastFailure = {
          ok: false,
          code: 'SERVICE_UNAVAILABLE',
          error: 'Gemini Vision AI is experiencing high demand. Please try again.',
          status: 503,
        };
        continue;
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        console.error(`[make-vision] ${model} HTTP ${res.status}:`, errBody.slice(0, 200));
        return {
          ok: false,
          code: 'API_ERROR',
          error: `Gemini Vision returned HTTP ${res.status}.`,
          status: 502,
        };
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

      if (!rawText) {
        lastFailure = {
          ok: false,
          code: 'INVALID_AI_RESPONSE',
          error: 'Gemini returned an empty vision response.',
          status: 502,
        };
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: unknown;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        console.warn(`[make-vision] Invalid JSON from ${model}:`, cleaned.slice(0, 200));
        lastFailure = {
          ok: false,
          code: 'INVALID_AI_RESPONSE',
          error: 'AI response could not be parsed cleanly. Please try again.',
          status: 502,
        };
        continue;
      }

      const validated = validateAiPayload(parsed);
      if (!validated) {
        console.warn(`[make-vision] Schema validation failed from ${model}`);
        lastFailure = {
          ok: false,
          code: 'INVALID_AI_RESPONSE',
          error: 'AI response was incomplete. Please try generating again.',
          status: 502,
        };
        continue;
      }

      return { ok: true, data: validated, modelUsed: model, status: 200 };
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastFailure = isTimeout
        ? {
            ok: false,
            code: 'TIMEOUT',
            error: 'Image analysis timed out. Please try again with a smaller or clearer photo.',
            status: 504,
          }
        : {
            ok: false,
            code: 'NETWORK_ERROR',
            error: 'Could not reach Gemini Vision API from the server.',
            status: 502,
          };
    }
  }

  return lastFailure;
}

export async function analyzeAndGenerateCrochetProject(params: {
  imageBase64: string;
  mimeType: string;
  option: string;
  details: string;
  stitchTerms: 'US' | 'UK';
}): Promise<MakeVisionResult> {
  const prompt = buildJsonSchemaPrompt({
    option: params.option,
    details: params.details,
    stitchTerms: params.stitchTerms,
  });

  return callGeminiVisionJson([
    { inlineData: { mimeType: params.mimeType, data: params.imageBase64 } },
    { text: prompt },
  ]);
}

export async function adjustGeneratedCrochetProject(params: {
  analysis: MakeImageAnalysis;
  currentProject: MakeGeneratedProject;
  option: string;
  details: string;
  stitchTerms: 'US' | 'UK';
  adjustmentInstruction: string;
}): Promise<MakeVisionResult> {
  const prompt = `${buildJsonSchemaPrompt({
    option: params.option,
    details: params.details,
    stitchTerms: params.stitchTerms,
    adjustmentInstruction: params.adjustmentInstruction,
  })}

Existing visual analysis (preserve observed facts):
${JSON.stringify(params.analysis)}

Current generated project to revise:
${JSON.stringify(params.currentProject)}`;

  return callGeminiVisionJson([{ text: prompt }]);
}
