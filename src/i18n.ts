import merge from "lodash/merge";
import Mustache from "mustache";
import { moment } from "obsidian";

import { LANGS as LANGS_PRO } from "../pro/src/langs";
import { LANGS as LANGS_BASIC } from "./langs";

const LANGS = merge(LANGS_BASIC, LANGS_PRO);

export type LangType = keyof typeof LANGS;
export type LangTypeAndAuto = LangType | "auto";
export type TransItemType = keyof (typeof LANGS)["en"];

export class I18n {
  lang: LangTypeAndAuto;
  readonly saveSettingFunc: (tolang: LangTypeAndAuto) => Promise<void>;
  constructor(
    lang: LangTypeAndAuto,
    saveSettingFunc: (tolang: LangTypeAndAuto) => Promise<void>
  ) {
    this.lang = lang;
    this.saveSettingFunc = saveSettingFunc;
  }
  async changeTo(anotherLang: LangTypeAndAuto) {
    this.lang = anotherLang;
    await this.saveSettingFunc(anotherLang);
  }

  /**
   * Obsidian の設定で選択されている言語を検出する。
   *
   * `moment.locale()` は起動タイミングや他プラグインによる上書きの影響を受けやすいため、
   * まず Obsidian が `localStorage` の `"language"` キーに保存している値を参照し、
   * 取得できない場合のみ `moment.locale()` へフォールバックする。
   */
  private detectLang(): string {
    let raw = "";
    try {
      raw = window.localStorage.getItem("language") ?? "";
    } catch {
      // 一部環境で localStorage が利用できない場合は下のフォールバックを使う
    }
    if (!raw) {
      raw = moment.locale();
    }
    const normalized = raw.toLowerCase().replace("-", "_");
    if (normalized === "zh" || normalized === "zh_hans") {
      return "zh_cn";
    }
    return normalized;
  }

  _get(key: TransItemType) {
    let realLang: LangType = "en";
    if (this.lang === "auto") {
      const detected = this.detectLang();
      if (detected in LANGS) {
        realLang = detected as LangType;
      }
    } else if (this.lang in LANGS) {
      realLang = this.lang;
    }

    const res: string =
      (LANGS[realLang] as (typeof LANGS)["en"])[key] || LANGS["en"][key] || key;
    return res;
  }

  t(key: TransItemType, vars?: Record<string, string>) {
    if (vars === undefined) {
      return this._get(key);
    }
    return Mustache.render(this._get(key), vars);
  }
}
