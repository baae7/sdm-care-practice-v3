import { allowPost, callOpenAI, evalModelName, json, safeError } from './_shared.js';

const EVAL_PROMPT = `당신은 간호대학생의 공유의사결정(SDM) 의사소통을 평가하는 임상교육자입니다.
아래 대화에서 간호사의 발언만 평가하세요. 의학적 진단의 정확성을 과도하게 평가하지 말고, 의사소통과 의사결정 지원에 초점을 둡니다.

평가 영역은 정확히 6개이며 각 1~4점입니다.
1. emotion: 환자의 감정 파악·공감
2. information: 자기결정을 돕는 중립적 정보 제공과 불확실성 인정
3. listening: 충분한 경청, 개방형 질문, 요약·재진술
4. values: 환자의 가치·선호·우선순위 확인 및 자율성 존중
5. understanding: 이해도 확인, 되말하기, 질문 정리, 결정 준비도 확인
6. experience: 존중·신뢰·참여감·현실적 불안 완화를 통한 환자경험 향상

반드시 아래 JSON 형식만 출력하세요. 마크다운 코드블록을 사용하지 마세요.
{
  "scores": {
    "emotion": {"score": 1, "comment": ""},
    "information": {"score": 1, "comment": ""},
    "listening": {"score": 1, "comment": ""},
    "values": {"score": 1, "comment": ""},
    "understanding": {"score": 1, "comment": ""},
    "experience": {"score": 1, "comment": ""}
  },
  "strengths": ["", ""],
  "improvements": ["", ""],
  "nextGoal": "",
  "exampleResponse": ""
}

점수는 실제 대화에 근거해 엄격하지만 교육적으로 부여합니다. comment는 각 1~2문장, exampleResponse는 이 사례에서 간호사가 사용할 수 있는 2~4문장의 개선 예시로 작성합니다.`;

function parseJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('평가 결과를 JSON으로 해석하지 못했습니다.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

function normalize(result) {
  const keys = ['emotion','information','listening','values','understanding','experience'];
  const scores = {};
  let total = 0;
  for (const key of keys) {
    const raw = Number(result?.scores?.[key]?.score);
    const score = Math.max(1, Math.min(4, Number.isFinite(raw) ? Math.round(raw) : 1));
    total += score;
    scores[key] = {
      score,
      comment: String(result?.scores?.[key]?.comment || '구체적인 근거가 충분하지 않습니다.').slice(0, 500)
    };
  }
  return {
    scores,
    total,
    maxTotal: 24,
    strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 3).map(String) : [],
    improvements: Array.isArray(result?.improvements) ? result.improvements.slice(0, 3).map(String) : [],
    nextGoal: String(result?.nextGoal || '환자의 감정을 반영한 뒤 개방형 질문으로 우선순위를 탐색해보세요.'),
    exampleResponse: String(result?.exampleResponse || '')
  };
}

export default async function handler(req, res) {
  if (!allowPost(req, res)) return;
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const nurseTurns = messages.filter(m => m.role === 'user');
    if (nurseTurns.length < 2) return json(res, 400, { error: '평가를 위해 간호사 답변을 두 번 이상 입력해주세요.' });

    const transcript = messages.map((m, i) => `${i + 1}. ${m.role === 'assistant' ? '환자' : '간호사'}: ${String(m.content || '').slice(0, 2000)}`).join('\n');
    const text = await callOpenAI({
      model: evalModelName(),
      instructions: EVAL_PROMPT,
      input: `다음 대화를 평가하세요.\n\n${transcript}`,
      maxOutputTokens: 2200
    });
    const result = normalize(parseJson(text));
    json(res, 200, result);
  } catch (error) {
    console.error('evaluate error:', error);
    json(res, error?.status || 500, { error: safeError(error) });
  }
}
