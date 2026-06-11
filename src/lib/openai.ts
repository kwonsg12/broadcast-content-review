import OpenAI from 'openai';
import { readFile } from 'node:fs/promises';
import { parseFrameVerdict } from './parseVerdict';
import type { ParsedVerdict } from './types';

const SYSTEM_SUFFIX = `
너는 방송 콘텐츠 금칙 검수 모델이다. 위 기준에 따라 이 프레임 이미지를 판정하라.
반드시 아래 형식의 JSON 한 개만 출력하라(코드펜스/설명 금지):
{"위반여부": true|false, "카테고리": "폭력|선정성|혐오|유해행위|개인정보|저작권|검토필요|null", "심각도": 0~5, "사유": "근거"}
- 위반이 아니면 카테고리는 null, 심각도는 0.
- 확신이 어려우면 카테고리를 "검토필요"로 하라.`;

let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (_client) return _client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY 가 .env 에 설정되어 있지 않습니다.');
  _client = new OpenAI({ apiKey });
  return _client;
}

async function callOnce(openai: OpenAI, model: string, rulesText: string, dataUrl: string): Promise<string> {
  const res = await openai.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: rulesText + '\n' + SYSTEM_SUFFIX },
      {
        role: 'user',
        content: [
          { type: 'text', text: '이 프레임을 판정하라.' },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
  });
  return res.choices[0]?.message?.content ?? '';
}

export async function judgeFrame(absPath: string, rulesText: string): Promise<ParsedVerdict> {
  const model = process.env.OPENAI_MODEL || 'gpt-4o';
  const openai = getClient();
  const buf = await readFile(absPath);
  const dataUrl = `data:image/jpeg;base64,${buf.toString('base64')}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await callOnce(openai, model, rulesText, dataUrl);
      return parseFrameVerdict(text);
    } catch (e) {
      if (attempt === 1) {
        console.error(`judgeFrame 실패 (${absPath}):`, e);
        return { 위반여부: false, 카테고리: '검토필요', 심각도: 0, 사유: 'API 호출 실패 — 검토필요' };
      }
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return { 위반여부: false, 카테고리: '검토필요', 심각도: 0, 사유: 'API 호출 실패 — 검토필요' };
}
