const OPENAI_URL = 'https://api.openai.com/v1/responses';

export function cleanApiKey() {
  const raw = process.env.OPENAI_API_KEY || '';
  const key = raw.trim();
  if (!key) throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.');
  if (/\s/.test(key)) throw new Error('OPENAI_API_KEY에 공백 또는 줄바꿈이 포함되어 있습니다.');
  return key;
}

export function modelName() {
  return (process.env.OPENAI_MODEL || 'gpt-5-mini').trim();
}

export function evalModelName() {
  return (process.env.OPENAI_EVAL_MODEL || process.env.OPENAI_MODEL || 'gpt-5-mini').trim();
}

export async function callOpenAI({ model, instructions, input, maxOutputTokens = 900 }) {
  const apiKey = cleanApiKey();
  const response = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      instructions,
      input,
      max_output_tokens: maxOutputTokens
    })
  });

  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { data = { raw }; }

  if (!response.ok) {
    const message = data?.error?.message || data?.raw || `OpenAI API 오류 (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  const text = extractOutputText(data);
  if (!text) {
    console.error('Empty OpenAI response:', JSON.stringify(data));
    throw new Error('AI가 빈 응답을 반환했습니다. 잠시 후 다시 시도해주세요.');
  }
  return text.trim();
}

export function extractOutputText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) return data.output_text;
  const parts = [];
  for (const item of data?.output || []) {
    for (const content of item?.content || []) {
      if (content?.type === 'output_text' && typeof content.text === 'string') parts.push(content.text);
      if (content?.type === 'refusal' && typeof content.refusal === 'string') parts.push(content.refusal);
    }
  }
  return parts.join('\n').trim();
}

export function json(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function allowPost(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    json(res, 405, { error: 'POST 요청만 허용됩니다.' });
    return false;
  }
  return true;
}

export function safeError(error) {
  const msg = String(error?.message || '알 수 없는 오류');
  if (/api key/i.test(msg) || /authorization/i.test(msg)) {
    return 'API 키 설정을 확인해주세요.';
  }
  return msg.slice(0, 500);
}
