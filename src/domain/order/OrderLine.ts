import { Money } from '../shared/Money';
import { Quantity } from '../shared/Quantity';
import { DomainError } from '../error/DomainError';

/**
 * 注文明細を表すエンティティ
 *
 * 設計判断:
 * - なぜエンティティなのか（値オブジェクトではなく）:
 *   1. 注文内での位置（インデックス）によって識別される
 *   2. 同じ商品・数量・単価でも、別々の明細行として扱う必要がある
 *   3. ライフサイクルを持つ（作成・削除）
 *
 * - なぜOrderの内部エンティティなのか:
 *   1. OrderLine単独では意味を持たない（必ずOrderに属する）
 *   2. OrderLineのライフサイクルはOrderに完全に依存
 *   3. Order集約の不変条件に影響を与える
 *
 * 不変条件:
 * - 商品名は空文字列ではない
 * - 単価は0以上
 * - 数量は1以上
 */
export class OrderLine {
  private constructor(
    /**
     * 商品ID（在庫コンテキストのProductを参照）
     *
     * 注意: ProductIdクラスは在庫コンテキストに属するが、
     * 注文コンテキストでは文字列として扱う選択肢もある。
     * 今回は型安全性のため、同じProductIdクラスを使用する。
     */
    private readonly _productId: string,
    /**
     * 商品名（注文確定時点でのスナップショット）
     *
     * 設計判断:
     * - 商品名をOrderLineに保持する理由:
     *   1. 注文確定後に商品マスタが変更されても、注文情報は変わらない
     *   2. 注文履歴として、確定時点の商品名を保持する必要がある
     *   3. 在庫コンテキストへの依存を最小化（参照のみで済む）
     */
    private readonly _productName: string,
    /**
     * 単価（注文確定時点でのスナップショット）
     */
    private readonly _unitPrice: Money,
    /**
     * 数量
     */
    private readonly _quantity: Quantity
  ) {
    if (!_productName || _productName.trim().length === 0) {
      throw new DomainError('商品名は空であってはなりません');
    }
  }

  /**
   * ファクトリメソッド
   */
  static create(
    productId: string,
    productName: string,
    unitPrice: Money,
    quantity: Quantity
  ): OrderLine {
    return new OrderLine(productId, productName, unitPrice, quantity);
  }

  /**
   * 小計を計算
   *
   * ビジネスルール: 小計 = 単価 × 数量
   */
  get subtotal(): Money {
    return this._unitPrice.multiply(this._quantity);
  }

  /**
   * 商品IDへのアクセス
   */
  get productId(): string {
    return this._productId;
  }

  /**
   * 商品名へのアクセス
   */
  get productName(): string {
    return this._productName;
  }

  /**
   * 単価へのアクセス
   */
  get unitPrice(): Money {
    return this._unitPrice;
  }

  /**
   * 数量へのアクセス
   */
  get quantity(): Quantity {
    return this._quantity;
  }

  /**
   * 同じ商品の明細かどうかを判定
   *
   * 用途: 明細の削除時などに使用
   */
  isSameProduct(productId: string): boolean {
    return this._productId === productId;
  }
}
