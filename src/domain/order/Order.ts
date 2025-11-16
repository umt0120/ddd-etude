import { OrderId } from './OrderId';
import { OrderLine } from './OrderLine';
import { OrderStatus } from './OrderStatus';
import { Money } from '../shared/Money';
import { Quantity } from '../shared/Quantity';
import { DomainError } from '../error/DomainError';
import { InvalidOrderStateError } from '../error/InvalidOrderStateError';

/**
 * 注文集約ルート
 *
 * 設計判断:
 * 1. なぜOrderとStockを別集約にしたのか:
 *    - Order: 顧客の購入意思を表現、ライフサイクルは注文単位
 *    - Stock: 商品の在庫管理、ライフサイクルは商品単位
 *    - 異なるライフサイクルと整合性要件を持つため、別集約として分離
 *    - 注文確定と在庫確保を同一トランザクションにすると、ロック競合が発生しやすい
 *
 * 2. なぜOrderLineを内部エンティティとして保持するのか:
 *    - OrderLineはOrder外では意味を持たない
 *    - 集約の不変条件（合計金額の一貫性など）を集約ルートが保証
 *    - 外部から直接OrderLineを操作させると、不変条件が破られる可能性
 *
 * 3. 結果整合性の採用:
 *    - 注文確定時、在庫確保は別トランザクションで非同期に実行
 *    - 在庫確保失敗時も注文は確定状態を維持（業務上許容可能）
 *    - 在庫不足は事後的に検知・対処（バックオーダー、通知など）
 *
 * 集約の不変条件:
 * - 注文は1つ以上の注文明細を持つ（確定時に検証）
 * - 合計金額は常に全明細の小計の総和と一致
 * - 状態遷移は Draft → Placed → Cancelled の順のみ
 * - Draft状態でのみ明細の追加・削除が可能
 */
export class Order {
  private constructor(
    private readonly _id: OrderId,
    /**
     * 注文明細のリスト
     *
     * 設計判断: 配列をprivateにする理由
     * - 外部から直接操作させず、集約ルートのメソッド経由でのみ変更可能にする
     * - これにより、すべての変更時に不変条件をチェックできる
     */
    private _lines: OrderLine[],
    private _status: OrderStatus,
    private readonly _createdAt: Date
  ) {}

  /**
   * 新規注文を作成
   *
   * 初期状態:
   * - ステータス: Draft
   * - 明細: 空
   *
   * 設計判断: 空の明細で作成を許可する理由
   * - 注文作成と明細追加は別々の操作として実行される
   * - 不変条件「1つ以上の明細」は確定時に検証する
   * - これにより、注文を作成してから明細を追加するUIフローが自然に実現できる
   */
  static create(id: OrderId): Order {
    return new Order(id, [], OrderStatus.createDraft(), new Date());
  }

  /**
   * 既存の注文を復元（リポジトリから取得時に使用）
   */
  static reconstruct(
    id: OrderId,
    lines: OrderLine[],
    status: OrderStatus,
    createdAt: Date
  ): Order {
    return new Order(id, lines, status, createdAt);
  }

  /**
   * 注文明細を追加
   *
   * ビジネスルール:
   * - Draft状態でのみ追加可能
   * - 同じ商品を複数回追加した場合、別々の明細行として扱う
   *   （実際のシステムでは統合する選択肢もあるが、今回は簡略化）
   *
   * @throws InvalidOrderStateError Draft状態でない場合
   */
  addLine(
    productId: string,
    productName: string,
    unitPrice: Money,
    quantity: Quantity
  ): void {
    this.assertDraft('明細の追加');

    const line = OrderLine.create(productId, productName, unitPrice, quantity);
    this._lines.push(line);
  }

  /**
   * 注文明細を削除
   *
   * ビジネスルール:
   * - Draft状態でのみ削除可能
   * - 指定した商品IDに一致する明細をすべて削除
   *
   * @throws InvalidOrderStateError Draft状態でない場合
   */
  removeLine(productId: string): void {
    this.assertDraft('明細の削除');

    const initialLength = this._lines.length;
    this._lines = this._lines.filter((line) => !line.isSameProduct(productId));

    if (this._lines.length === initialLength) {
      throw new DomainError(`商品ID ${productId} の明細が見つかりません`);
    }
  }

  /**
   * 注文を確定する（Draft → Placed）
   *
   * ビジネスルール:
   * - Draft状態でのみ確定可能
   * - 1つ以上の明細が必要
   *
   * 状態遷移後の処理:
   * - 在庫確保はアプリケーションサービス層で別途実行
   * - 結果整合性により、在庫確保の成否は注文の確定状態に影響しない
   *
   * @throws InvalidOrderStateError Draft状態でない場合
   * @throws DomainError 明細が空の場合
   */
  place(): void {
    this.assertDraft('注文の確定');
    this.assertHasLines();

    this._status = OrderStatus.createPlaced();
  }

  /**
   * 注文を取消す（Placed → Cancelled）
   *
   * ビジネスルール:
   * - Placed状態でのみ取消可能
   *
   * @throws InvalidOrderStateError Placed状態でない場合
   */
  cancel(): void {
    if (!this._status.canCancel()) {
      throw new InvalidOrderStateError('注文の取消', 'Placed', this._status);
    }

    this._status = OrderStatus.createCancelled();
  }

  /**
   * 合計金額を計算
   *
   * ビジネスルール: 合計金額 = 全明細の小計の総和
   *
   * 設計判断:
   * - 合計金額をフィールドとして持たず、計算で求める理由:
   *   1. 明細の変更時に常に正しい合計金額が得られる
   *   2. データの冗長性を排除し、不整合を防ぐ
   *   3. 「単一真実の源」の原則に従う
   */
  get totalAmount(): Money {
    if (this._lines.length === 0) {
      return Money.of(0);
    }

    return this._lines.reduce(
      (total, line) => total.add(line.subtotal),
      Money.of(0)
    );
  }

  /**
   * Draft状態であることを検証
   *
   * @param operation 実行しようとしている操作名（エラーメッセージ用）
   * @throws InvalidOrderStateError Draft状態でない場合
   */
  private assertDraft(operation: string): void {
    if (!this._status.isDraft()) {
      throw new InvalidOrderStateError(operation, 'Draft', this._status);
    }
  }

  /**
   * 明細が1つ以上存在することを検証
   *
   * @throws DomainError 明細が空の場合
   */
  private assertHasLines(): void {
    if (this._lines.length === 0) {
      throw new DomainError('注文を確定するには、1つ以上の明細が必要です');
    }
  }

  /**
   * 注文IDへのアクセス
   */
  get id(): OrderId {
    return this._id;
  }

  /**
   * 注文明細リストへのアクセス（読み取り専用）
   *
   * 設計判断:
   * - 配列のコピーを返すことで、外部から直接変更されることを防ぐ
   * - パフォーマンスとのトレードオフだが、学習目的では安全性を優先
   */
  get lines(): readonly OrderLine[] {
    return [...this._lines];
  }

  /**
   * ステータスへのアクセス
   */
  get status(): OrderStatus {
    return this._status;
  }

  /**
   * 作成日時へのアクセス
   */
  get createdAt(): Date {
    return this._createdAt;
  }
}
