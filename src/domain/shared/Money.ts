import { DomainError } from '../error/DomainError';
import { Quantity } from './Quantity';

/**
 * 金額を表す値オブジェクト
 *
 * 設計判断:
 * - なぜ値オブジェクトにするのか:
 *   1. 金額は識別子を持たず、値そのもので区別される
 *   2. 不変性を保証することで、意図しない変更を防ぐ
 *   3. 金額特有のビジネスルール（0以上、加算・乗算など）をカプセル化
 *   4. プリミティブ型（number）を直接使うと、ドメインルールが散在する
 *
 * - プリミティブ型との違い:
 *   - number型: 負の値も許容、ドメインルールなし、型安全でない
 *   - Money型: 0以上のみ許容、ドメインルールを内包、型安全
 *
 * 不変条件:
 * - 金額は0以上である
 * - 金額は整数である（今回は簡略化のため、小数点以下は扱わない）
 */
export class Money {
  /**
   * コンストラクタをprivateにする理由:
   * - 静的ファクトリメソッドを経由させることで、バリデーションを強制
   * - 将来的に生成ロジックを変更しても、利用側に影響しない
   */
  private constructor(private readonly amount: number) {
    if (amount < 0) {
      throw new DomainError('金額は0以上である必要があります');
    }
    if (!Number.isInteger(amount)) {
      throw new DomainError('金額は整数である必要があります');
    }
  }

  /**
   * 静的ファクトリメソッド
   *
   * @param amount 金額（0以上の整数）
   * @returns Money インスタンス
   */
  static of(amount: number): Money {
    return new Money(amount);
  }

  /**
   * 加算操作
   *
   * 設計判断:
   * - 新しいインスタンスを返す（不変性を保つ）
   * - 既存のインスタンスを変更しない
   */
  add(other: Money): Money {
    return new Money(this.amount + other.amount);
  }

  /**
   * 乗算操作（数量との掛け算）
   *
   * 用途: 単価 × 数量 = 小計 の計算
   */
  multiply(quantity: Quantity): Money {
    return new Money(this.amount * quantity.value);
  }

  /**
   * 等価性の判定
   *
   * 値オブジェクトの重要な特性:
   * - 識別子ではなく、値そのもので等価性を判定
   * - 参照の同一性ではなく、値の同一性で比較
   */
  equals(other: Money): boolean {
    return this.amount === other.amount;
  }

  /**
   * 値へのアクセス
   *
   * 読み取り専用のゲッターのみ提供し、セッターは提供しない
   * → 不変性を保証
   */
  get value(): number {
    return this.amount;
  }

  /**
   * 文字列表現
   *
   * デバッグやログ出力時に有用
   */
  toString(): string {
    return `¥${this.amount.toLocaleString()}`;
  }
}
