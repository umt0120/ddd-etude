import { ProductId } from './ProductId';
import { Reservation } from './Reservation';
import { OrderId } from '../order/OrderId';
import { Quantity } from '../shared/Quantity';
import { DomainError } from '../error/DomainError';
import { InsufficientStockError } from '../error/InsufficientStockError';

/**
 * 在庫集約ルート
 *
 * 設計判断:
 * 1. なぜOrderとは別集約なのか:
 *    - Stock: 商品の在庫管理、ライフサイクルは商品単位
 *    - Order: 顧客の購入意思、ライフサイクルは注文単位
 *    - 異なるライフサイクルと整合性要件を持つ
 *    - トランザクション境界を分けることで、ロック競合を回避
 *
 * 2. なぜReservationを内部エンティティとして保持するのか:
 *    - Reservationはstock外では意味を持たない
 *    - 在庫の不変条件（確保済み数量 ≤ 在庫数）を集約ルートが保証
 *    - 外部から直接Reservationを操作させると、不変条件が破られる可能性
 *
 * 3. 結果整合性による連携:
 *    - 注文確定後、在庫確保を別トランザクションで実行
 *    - 在庫確保が失敗しても、注文は確定状態を維持
 *    - この設計により、注文処理と在庫処理の独立性を保つ
 *
 * 集約の不変条件:
 * - 在庫数は0以上
 * - 確保済み数量は在庫数を超えない
 * - 1つの注文に対する確保は1回のみ
 * - 利用可能数量 = 在庫数 - 確保済み数量の合計
 */
export class Stock {
  private constructor(
    /**
     * この在庫がどの商品のものかを示すID
     */
    private readonly _productId: ProductId,
    /**
     * 在庫数（物理的な在庫の総数）
     */
    private _quantity: Quantity,
    /**
     * 確保のリスト
     *
     * 設計判断: 配列をprivateにする理由
     * - 外部から直接操作させず、集約ルートのメソッド経由でのみ変更可能にする
     * - これにより、すべての変更時に不変条件をチェックできる
     */
    private _reservations: Reservation[]
  ) {}

  /**
   * 新規在庫を作成
   */
  static create(productId: ProductId, quantity: Quantity): Stock {
    return new Stock(productId, quantity, []);
  }

  /**
   * 既存の在庫を復元（リポジトリから取得時に使用）
   */
  static reconstruct(
    productId: ProductId,
    quantity: Quantity,
    reservations: Reservation[]
  ): Stock {
    const stock = new Stock(productId, quantity, reservations);
    // 復元時に不変条件を検証
    stock.assertInvariant();
    return stock;
  }

  /**
   * 在庫を確保する
   *
   * ビジネスルール:
   * - 利用可能な在庫数が要求数量以上である必要がある
   * - 同一注文に対する二重確保は不可
   *
   * @param orderId 注文ID
   * @param requestedQuantity 要求数量
   * @throws InsufficientStockError 在庫不足の場合
   * @throws DomainError 既に同一注文で確保済みの場合
   */
  reserve(orderId: OrderId, requestedQuantity: Quantity): void {
    // 二重確保のチェック
    this.assertNotAlreadyReserved(orderId);

    // 利用可能数量の計算
    const available = this.calculateAvailableQuantity();

    // 在庫不足チェック
    if (available.lessThan(requestedQuantity)) {
      throw new InsufficientStockError(
        this._productId,
        available,
        requestedQuantity
      );
    }

    // 確保を追加
    const reservation = Reservation.create(orderId, requestedQuantity);
    this._reservations.push(reservation);
  }

  /**
   * 在庫確保を解放する
   *
   * 用途: 注文キャンセル時など
   *
   * @param orderId 注文ID
   * @throws DomainError 指定した注文の確保が見つからない場合
   */
  release(orderId: OrderId): void {
    const initialLength = this._reservations.length;
    this._reservations = this._reservations.filter(
      (r) => !r.isFor(orderId)
    );

    if (this._reservations.length === initialLength) {
      throw new DomainError(
        `注文${orderId.value}の在庫確保が見つかりません`
      );
    }
  }

  /**
   * 在庫を補充する
   *
   * @param quantity 補充数量
   */
  replenish(quantity: Quantity): void {
    this._quantity = this._quantity.add(quantity);
  }

  /**
   * 利用可能な在庫数を計算
   *
   * ビジネスルール: 利用可能数量 = 在庫数 - 確保済み数量の合計
   *
   * 設計判断:
   * - 利用可能数量をフィールドとして持たず、計算で求める理由:
   *   1. 確保の追加・削除時に常に正しい利用可能数量が得られる
   *   2. データの冗長性を排除し、不整合を防ぐ
   *
   * 注意:
   * - 利用可能数量は0になることがある（在庫が完全に確保されている場合）
   * - Quantityの制約を0以上に変更することで対応
   */
  private calculateAvailableQuantity(): Quantity {
    // 確保済み数量の合計を計算（数値で計算）
    const totalReservedValue = this._reservations.reduce(
      (sum, reservation) => sum + reservation.quantity.value,
      0
    );

    // 在庫数から確保済み数量を引く
    const availableValue = this._quantity.value - totalReservedValue;

    // 負の値（不変条件違反）のチェック
    if (availableValue < 0) {
      throw new DomainError(
        `不変条件違反: 確保済み数量${totalReservedValue}が在庫数${this._quantity.value}を超えています`
      );
    }

    // 利用可能数量を返す（0以上）
    return Quantity.of(availableValue);
  }

  /**
   * 利用可能数量へのアクセス（読み取り専用）
   */
  get availableQuantity(): Quantity {
    return this.calculateAvailableQuantity();
  }

  /**
   * 既に同一注文で確保済みでないことを検証
   *
   * @param orderId 注文ID
   * @throws DomainError 既に確保済みの場合
   */
  private assertNotAlreadyReserved(orderId: OrderId): void {
    const alreadyReserved = this._reservations.some((r) => r.isFor(orderId));
    if (alreadyReserved) {
      throw new DomainError(
        `注文${orderId.value}の在庫は既に確保されています`
      );
    }
  }

  /**
   * 集約の不変条件を検証
   *
   * 不変条件:
   * - 確保済み数量の合計は在庫数を超えない
   */
  private assertInvariant(): void {
    const totalReservedValue = this._reservations.reduce(
      (sum, reservation) => sum + reservation.quantity.value,
      0
    );

    if (totalReservedValue > this._quantity.value) {
      throw new DomainError(
        `不変条件違反: 確保済み数量${totalReservedValue}が在庫数${this._quantity.value}を超えています`
      );
    }
  }

  /**
   * 商品IDへのアクセス
   */
  get productId(): ProductId {
    return this._productId;
  }

  /**
   * 在庫数へのアクセス
   */
  get quantity(): Quantity {
    return this._quantity;
  }

  /**
   * 確保リストへのアクセス（読み取り専用）
   */
  get reservations(): readonly Reservation[] {
    return [...this._reservations];
  }

  /**
   * 特定の注文の確保を取得
   */
  getReservationFor(orderId: OrderId): Reservation | null {
    return (
      this._reservations.find((r) => r.isFor(orderId)) || null
    );
  }
}
