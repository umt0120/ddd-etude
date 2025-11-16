import { DomainError } from '../error/DomainError';

/**
 * 数量を表す値オブジェクト
 *
 * 設計判断:
 * - なぜ値オブジェクトにするのか:
 *   1. 数量は識別子を持たず、値そのもので区別される
 *   2. 数量特有のビジネスルール（0以上999以下など）をカプセル化
 *   3. プリミティブ型（number）を直接使うと、不正な値（負の数）が混入する可能性
 *
 * - プリミティブ型との違い:
 *   - number型: 負の値も許容、上限チェックなし
 *   - Quantity型: 0以上999以下のみ許容、ドメインルールを内包
 *
 * 不変条件:
 * - 数量は0以上999以下の整数である
 *
 * 用途による制約:
 * - 注文明細の数量: 1以上（0個の注文は不可）
 * - 在庫の利用可能数量: 0以上（在庫が完全に確保されている場合は0）
 */
export class Quantity {
  private static readonly MIN_VALUE = 0;
  private static readonly MAX_VALUE = 999;

  private constructor(private readonly amount: number) {
    if (amount < Quantity.MIN_VALUE || amount > Quantity.MAX_VALUE) {
      throw new DomainError(
        `数量は${Quantity.MIN_VALUE}以上${Quantity.MAX_VALUE}以下である必要があります（指定値: ${amount}）`
      );
    }
    if (!Number.isInteger(amount)) {
      throw new DomainError('数量は整数である必要があります');
    }
  }

  /**
   * 静的ファクトリメソッド
   *
   * @param amount 数量（1以上999以下の整数）
   * @returns Quantity インスタンス
   */
  static of(amount: number): Quantity {
    return new Quantity(amount);
  }

  /**
   * 加算操作
   *
   * 設計判断:
   * - 新しいインスタンスを返す（不変性を保つ）
   * - 上限を超えた場合は例外を投げる（ドメインルールの保護）
   */
  add(other: Quantity): Quantity {
    return new Quantity(this.amount + other.amount);
  }

  /**
   * 減算操作
   *
   * 用途: 在庫数の計算など
   */
  subtract(other: Quantity): Quantity {
    return new Quantity(this.amount - other.amount);
  }

  /**
   * 比較操作: 未満
   */
  lessThan(other: Quantity): boolean {
    return this.amount < other.amount;
  }

  /**
   * 比較操作: 以下
   */
  lessThanOrEqual(other: Quantity): boolean {
    return this.amount <= other.amount;
  }

  /**
   * 比較操作: より大きい
   */
  greaterThan(other: Quantity): boolean {
    return this.amount > other.amount;
  }

  /**
   * 比較操作: 以上
   */
  greaterThanOrEqual(other: Quantity): boolean {
    return this.amount >= other.amount;
  }

  /**
   * 等価性の判定
   */
  equals(other: Quantity): boolean {
    return this.amount === other.amount;
  }

  /**
   * 値へのアクセス
   */
  get value(): number {
    return this.amount;
  }

  /**
   * 文字列表現
   */
  toString(): string {
    return `${this.amount}個`;
  }
}
