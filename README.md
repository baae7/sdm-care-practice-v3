# SDM Care Practice v3

모바일형 AI 모의 환자 대화 및 SDM 의사소통 평가 웹앱입니다.

## Vercel 배포
1. 이 폴더의 내용물을 GitHub 저장소 최상위에 업로드합니다.
2. Vercel에서 저장소를 Import합니다.
3. Environment Variables에 다음을 추가합니다.
   - `OPENAI_API_KEY`: OpenAI API 키 한 줄
   - `OPENAI_MODEL`: `gpt-5-mini`
   - 선택: `OPENAI_EVAL_MODEL`: `gpt-5-mini`
4. Deploy를 누릅니다.

## 중요
- API 키를 GitHub 코드에 입력하지 마세요.
- 키에 공백, 줄바꿈, 따옴표, `OPENAI_API_KEY=`를 포함하지 마세요.
- 로그나 화면 캡처에 키가 노출되면 즉시 폐기하고 새 키를 발급하세요.

## 파일 구조
- `index.html`: 모바일 UI
- `api/chat.js`: 모의 환자 대화
- `api/evaluate.js`: 6개 영역 자동 평가
- `api/_shared.js`: OpenAI 호출 공통 처리
