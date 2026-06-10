import { readFile } from 'node:fs/promises';
import path from 'node:path';

const RULES_PATH = path.join(process.cwd(), 'rules', '금칙기준.md');

export async function loadRules(): Promise<string> {
  try {
    const text = await readFile(RULES_PATH, 'utf8');
    if (!text.trim()) throw new Error('빈 파일');
    return text;
  } catch {
    throw new Error(
      'rules/금칙기준.md 를 찾을 수 없거나 비어 있습니다. 방통위 심의규정 등 금칙 판단 기준을 이 파일에 작성하세요.',
    );
  }
}
