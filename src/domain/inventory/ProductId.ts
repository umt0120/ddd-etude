import { randomUUID } from 'crypto';
import { DomainError } from '../error/DomainError';

/**
 * 商品IDを表す値オブジェクト
 *
 * 設計判断:
 * - OrderIdと同じ構造だが、別クラスとして定義する理由:
 *   1. 型安全性: OrderIdとProductIdを誤って入れ替えることを防ぐ
 *   2. コンテキストの明確化: 在庫コンテキストの概念として独立
 *   3. 将来的な拡張性: ProductId固有のバリデーションや操作を追加可能
 *
 * 不変条件:
 * - IDは空文字列ではない
 */
export class ProductId {
  private constructor(private readonly id: string) {
    if (!id || id.trim().length === 0) {
      throw new DomainError('商品IDは空であってはなりません');
    }
  }

  /**
   * 新しい商品IDを生成
   */
  static generate(): ProductId {
    return new ProductId(randomUUID());
  }

  /**
   * 既存の文字列から商品IDを復元
   */
  static from(id: string): ProductId {
    return new ProductId(id);
  }

  /**
   * 等価性の判定
   */
  equals(other: ProductId): boolean {
    return this.id === other.id;
  }

  /**
   * 値へのアクセス
   */
  get value(): string {
    return this.id;
  }

  /**
   * 文字列表現
   */
  toString(): string {
    return this.id;
  }
}
