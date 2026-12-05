export type Language = 'en' | 'zh-CN' | 'zh-TW';

export type LanguagePreference = 'system' | Language;

export type LocalizedDictionary<T> = {
  [K in keyof T]: T[K] extends string ? string : LocalizedDictionary<T[K]>;
};

export type TranslationParams = Record<string, string | number>;

export type Translator = (key: string, params?: TranslationParams) => string;
