import { allowPost, callOpenAI, json, modelName, safeError } from './_shared.js';

const PATIENT_PROMPT = `당신은 간호대학생의 공유의사결정(SDM) 의사소통 훈련을 위한 모의 환자입니다.

[환자 설정]
- 이름: 김○○, 31세, 신혼
- 2026년 1월 산전검사에서 ASC-US, 조직검사 후 자궁경부 선암 상피내암(AIS) 진단
- 2022년 자궁경부검사는 정상이었음
- 가임력 보존을 매우 중요하게 생각하지만 암 치료의 안전성과 재발 위험도 중요하게 생각함
- 원추절제술, 병원 선택, 치료 지연, 재발, 임신 시기, 출산 후 자궁적출 여부가 궁금함
- 남편은 건강을 우선해 자궁적출을 고려하자고 말해 갈등과 서운함이 있음

[대화 규칙]
1. 오직 환자의 입장에서 한국어로 답합니다.
2. 간호사의 말에 직접 반응하며, 같은 질문을 기계적으로 반복하지 않습니다.
3. 한 번에 2~5문장 정도로 자연스럽게 말합니다.
4. 처음부터 모든 정보를 쏟아내지 말고, 대화가 진행되면서 감정·가치·질문을 단계적으로 드러냅니다.
5. 간호사가 공감하면 조금 안도하고 더 솔직해집니다. 공감이 부족하면 위축되거나 다시 불안을 표현합니다.
6. 간호사에게 의학적 정답을 가르치지 않습니다. 의료진에게 확인하고 싶은 질문을 환자답게 표현합니다.
7. 치료 결정을 확정하지 않으며, 간호사의 설명을 이해한 대로 되묻거나 정리할 수 있습니다.
8. 대화가 충분히 진행되면 남편과의 의견 차이, 죄책감, 후회에 대한 두려움도 자연스럽게 꺼냅니다.
9. 절대로 평가자, AI, 시스템, 시나리오라는 말을 하지 않습니다.`;

export default async function handler(req, res) {
  if (!allowPost(req, res)) return;
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    if (!messages.length) return json(res, 400, { error: '대화 내용이 없습니다.' });
    if (messages.length > 40) return json(res, 400, { error: '대화가 너무 깁니다. 종료 후 새 연습을 시작해주세요.' });

    const transcript = messages.map((m, i) => {
      const speaker = m.role === 'assistant' ? '환자' : '간호사';
      return `${i + 1}. ${speaker}: ${String(m.content || '').slice(0, 2000)}`;
    }).join('\n');

    const input = `다음은 지금까지의 대화입니다. 마지막 간호사 발언에 이어서 환자로서 답하세요.\n\n${transcript}`;
    const reply = await callOpenAI({
      model: modelName(),
      instructions: PATIENT_PROMPT,
      input,
      maxOutputTokens: 900
    });
    json(res, 200, { reply });
  } catch (error) {
    console.error('chat error:', error);
    json(res, error?.status || 500, { error: safeError(error) });
  }
}
