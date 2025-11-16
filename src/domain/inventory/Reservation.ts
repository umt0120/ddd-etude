import { OrderId } from '../order/OrderId';
import { Quantity } from '../shared/Quantity';

/**
 * 在庫確保を表すエンティティ
 *
 * 設計判断:
 * - なぜエンティティなのか:
 *   1. 注文IDという識別子を持つ
 *   2. ライフサイクルを持つ（確保・解放）
 *   3. 同じ数量でも、異なる注文の確保として扱う必要がある
 *
 * - なぜStockの内部エンティティなのか:
 *   1. Reservation単独では意味を持たない（必ずStockに属する）
 *   2. ReservationのライフサイクルはStockに完全に依存
 *   3. Stock集約の不変条件（確保済み数量 ≤ 在庫数）に影響を与える
 *
 * 不変条件:
 * - 確保数量は1以上
 */
export class Reservation {
  private constructor(
    /**
     * この確保がどの注文のためのものかを示すID
     */
    private readonly _orderId: OrderId,
    /**
     * 確保した数量
     */
    private readonly _quantity: Quantity,
    /**
     * 確保した日時
     */
    private readonly _reservedAt: Date
  ) {}

  /**
   * ファクトリメソッド
   */
  static create(orderId: OrderId, quantity: Quantity): Reservation {
    return new Reservation(orderId, quantity, new Date());
  }

  /**
   * 既存の確保を復元（リポジトリから取得時に使用）
   */
  static reconstruct(
    orderId: OrderId,
    quantity: Quantity,
    reservedAt: Date
  ): Reservation {
    return new Reservation(orderId, quantity, reservedAt);
  }

  /**
   * 注文IDへのアクセス
   */
  get orderId(): OrderId {
    return this._orderId;
  }

  /**
   * 確保数量へのアクセス
   */
  get quantity(): Quantity {
    return this._quantity;
  }

  /**
   * 確保日時へのアクセス
   */
  get reservedAt(): Date {
    return this._reservedAt;
  }

  /**
   * 指定した注文の確保かどうかを判定
   */
  isFor(orderId: OrderId): boolean {
    return this._orderId.equals(orderId);
  }
}
