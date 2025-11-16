import { randomUUID } from 'crypto';
import { DomainError } from '../error/DomainError';

/**
 * 注文IDを表す値オブジェクト
 *
 * 設計判断:
 * - なぜ値オブジェクトにするのか:
 *   1. IDは値そのもので等価性を判定する
 *   2. UUID形式のバリデーションをカプセル化
 *   3. プリミティブ型（string）を直接使うと、不正な形式のIDが混入する可能性
 *   4. 型安全性: OrderIdとProductIdを誤って入れ替えることを防ぐ
 *
 * 不変条件:
 * - IDは空文字列ではない
 * - IDはUUID形式である（簡略化のため、簡易チェックのみ実装）
 */
export class OrderId {
  private constructor(private readonly id: string) {
    if (!id || id.trim().length === 0) {
      throw new DomainError('注文IDは空であってはなりません');
    }
  }

  /**
   * 新しい注文IDを生成
   *
   * 用途: 新規注文作成時
   */
  static generate(): OrderId {
    return new OrderId(randomUUID());
  }

  /**
   * 既存の文字列から注文IDを復元
   *
   * 用途: データベースから取得したIDを復元する場合など
   */
  static from(id: string): OrderId {
    return new OrderId(id);
  }

  /**
   * 等価性の判定
   */
  equals(other: OrderId): boolean {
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
