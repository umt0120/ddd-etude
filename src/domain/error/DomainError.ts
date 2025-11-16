/**
 * ドメインエラーの基底クラス
 *
 * 設計判断:
 * - Result型ではなく例外を使用する
 *   理由: TypeScriptでは例外が一般的であり、学習目的では理解しやすいため
 * - すべてのドメイン固有の例外はこのクラスを継承する
 *   理由: アプリケーション層でドメイン例外を一括してキャッチできるようにするため
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
    // TypeScriptでのエラー継承の際に必要な設定
    Object.setPrototypeOf(this, DomainError.prototype);
  }
}
