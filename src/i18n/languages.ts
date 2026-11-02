import { SupportedLanguage } from './types';

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    direction: 'ltr',
    script: 'Latin',
    region: 'Global',
    isFullyImplemented: true,
    samplePhrase: 'Understand the research. Compare the evidence.',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    direction: 'ltr',
    script: 'Hangul',
    region: 'Korea',
    isFullyImplemented: true,
    samplePhrase: '연구를 이해하고 증거를 비교하며 주장을 검증합니다.',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    direction: 'ltr',
    script: 'Bengali',
    region: 'South Asia',
    isFullyImplemented: true,
    samplePhrase: 'গবেষণা বুঝুন। প্রমাণ তুলনা করুন। প্রতিটি দাবি যাচাই করুন।',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    direction: 'ltr',
    script: 'Devanagari',
    region: 'India',
    isFullyImplemented: true,
    samplePhrase: 'शोध को समझें। साक्ष्य की तुलना करें। हर दावे को सत्यापित करें।',
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    direction: 'ltr',
    script: 'Latin',
    region: 'Spain / Americas',
    isFullyImplemented: true,
    samplePhrase: 'Comprenda la investigación. Compare la evidencia.',
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    direction: 'ltr',
    script: 'Latin',
    region: 'France / Global',
    isFullyImplemented: true,
    samplePhrase: 'Comprendre la recherche. Comparer les données probantes.',
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    direction: 'ltr',
    script: 'Latin',
    region: 'Germany / DACH',
    isFullyImplemented: true,
    samplePhrase: 'Forschung verstehen. Evidenz vergleichen.',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    direction: 'ltr',
    script: 'Latin',
    region: 'Brazil / Portugal',
    isFullyImplemented: true,
    samplePhrase: 'Compreenda a pesquisa. Compare as evidências.',
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    direction: 'rtl',
    script: 'Arabic',
    region: 'Middle East & North Africa',
    isFullyImplemented: true,
    samplePhrase: 'افهم البحث العلمي. قارن الأدلة. تحقق من كل ادعاء بدقة.',
  },
  {
    code: 'zh-CN',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    direction: 'ltr',
    script: 'Han (Simplified)',
    region: 'China',
    isFullyImplemented: true,
    samplePhrase: '理解学术研究，对比实验证据，基于原文严格核验。',
  },
  {
    code: 'zh-TW',
    name: 'Chinese (Traditional)',
    nativeName: '繁體中文',
    direction: 'ltr',
    script: 'Han (Traditional)',
    region: 'Taiwan / HK',
    isFullyImplemented: true,
    samplePhrase: '理解學術研究，對比實驗證據，基於原文嚴格核驗。',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    direction: 'ltr',
    script: 'Japanese (Kanji/Kana)',
    region: 'Japan',
    isFullyImplemented: true,
    samplePhrase: '論文を深く理解し、実験的エビデンスを比較・検証する。',
  },
];

export const DEFAULT_LANGUAGE = 'en';

export function getLanguageConfig(code: string): SupportedLanguage {
  const normalized = code.toLowerCase().trim();
  const directMatch = SUPPORTED_LANGUAGES.find(
    (l) => l.code.toLowerCase() === normalized
  );
  if (directMatch) return directMatch;

  // Prefix match (e.g., 'es-MX' -> 'es', 'zh-hans' -> 'zh-CN')
  if (normalized.startsWith('zh-')) {
    if (normalized.includes('tw') || normalized.includes('hant') || normalized.includes('hk')) {
      return SUPPORTED_LANGUAGES.find((l) => l.code === 'zh-TW') || SUPPORTED_LANGUAGES[0];
    }
    return SUPPORTED_LANGUAGES.find((l) => l.code === 'zh-CN') || SUPPORTED_LANGUAGES[0];
  }

  const prefix = normalized.split('-')[0];
  const prefixMatch = SUPPORTED_LANGUAGES.find(
    (l) => l.code.toLowerCase() === prefix
  );
  if (prefixMatch) return prefixMatch;

  return SUPPORTED_LANGUAGES[0]; // fallback English
}
