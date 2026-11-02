import { TranslationsDictionary } from './types';
import { en } from './locales/en';
import { ko } from './locales/ko';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { pt } from './locales/pt';
import { ar } from './locales/ar';
import { bn } from './locales/bn';
import { hi } from './locales/hi';
import { zhCN } from './locales/zhCN';
import { zhTW } from './locales/zhTW';
import { ja } from './locales/ja';

export const TRANSLATIONS: Record<string, TranslationsDictionary> = {
  en,
  ko,
  es,
  fr,
  de,
  pt,
  ar,
  bn,
  hi,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  ja,
};
