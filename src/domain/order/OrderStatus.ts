import { DomainError } from '../error/DomainError';

/**
 * 注文ステータスを表す値オブジェクト
 *
 * 設計判断:
 * - なぜ値オブジェクトにするのか:
 *   1. ステータスは値そのもので区別される
 *   2. 状態遷移ルールをカプセル化できる
 *   3. 文字列リテラルを直接使うと、タイポや不正な値が混入する可能性
 *
 * - なぜ列挙型ではなくクラスにするのか:
 *   1. 状態遷移のビジネスルールをメソッドとして持てる
 *   2. 将来的に追加のロジックを持たせやすい
 *
 * 状態遷移ルール:
 * - Draft → Placed → Cancelled
 * - 逆方向の遷移は許可しない
 */
export class OrderStatus {
  private static readonly DRAFT = 'Draft';
  private static readonly PLACED = 'Placed';
  private static readonly CANCELLED = 'Cancelled';

  private constructor(private readonly status: string) {}

  /**
   * 下書き状態の注文を生成
   */
  static createDraft(): OrderStatus {
    return new OrderStatus(OrderStatus.DRAFT);
  }

  /**
   * 確定済み状態の注文を生成
   */
  static createPlaced(): OrderStatus {
    return new OrderStatus(OrderStatus.PLACED);
  }

  /**
   * 取消済み状態の注文を生成
   */
  static createCancelled(): OrderStatus {
    return new OrderStatus(OrderStatus.CANCELLED);
  }

  /**
   * 文字列から復元
   *
   * 用途: データベースから取得したステータスを復元する場合など
   */
  static from(status: string): OrderStatus {
    if (
      status !== OrderStatus.DRAFT &&
      status !== OrderStatus.PLACED &&
      status !== OrderStatus.CANCELLED
    ) {
      throw new DomainError(`不正な注文ステータス: ${status}`);
    }
    return new OrderStatus(status);
  }

  /**
   * Draft状態かどうかを判定
   */
  isDraft(): boolean {
    return this.status === OrderStatus.DRAFT;
  }

  /**
   * Placed状態かどうかを判定
   */
  isPlaced(): boolean {
    return this.status === OrderStatus.PLACED;
  }

  /**
   * Cancelled状態かどうかを判定
   */
  isCancelled(): boolean {
    return this.status === OrderStatus.CANCELLED;
  }

  /**
   * 確定（Draft → Placed）への状態遷移が可能かを検証
   */
  canPlace(): boolean {
    return this.isDraft();
  }

  /**
   * 取消（Placed → Cancelled）への状態遷移が可能かを検証
   */
  canCancel(): boolean {
    return this.isPlaced();
  }

  /**
   * 等価性の判定
   */
  equals(other: OrderStatus): boolean {
    return this.status === other.status;
  }

  /**
   * 値へのアクセス
   */
  get value(): string {
    return this.status;
  }

  /**
   * 文字列表現
   */
  toString(): string {
    return this.status;
  }
}
