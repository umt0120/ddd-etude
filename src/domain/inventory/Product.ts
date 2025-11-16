import { ProductId } from './ProductId';
import { Money } from '../shared/Money';
import { DomainError } from '../error/DomainError';

/**
 * 商品を表すエンティティ
 *
 * 設計判断:
 * - なぜエンティティなのか:
 *   1. ProductIdという一意の識別子を持つ
 *   2. ライフサイクルを持つ（商品の登録・更新・削除）
 *   3. 同じ名前・単価でも、異なる商品として扱う必要がある
 *
 * - StockとProductの関係:
 *   - Product: 商品のマスタ情報（名前、単価など）
 *   - Stock: 特定商品の在庫数と確保状況
 *   - 今回は簡略化のため、Productを独立した集約ではなく、
 *     在庫コンテキスト内のエンティティとして扱う
 *
 * 不変条件:
 * - 商品名は空文字列ではない
 * - 単価は0以上
 */
export class Product {
  private constructor(
    private readonly _id: ProductId,
    private _name: string,
    private _unitPrice: Money
  ) {
    if (!_name || _name.trim().length === 0) {
      throw new DomainError('商品名は空であってはなりません');
    }
  }

  /**
   * ファクトリメソッド
   */
  static create(id: ProductId, name: string, unitPrice: Money): Product {
    return new Product(id, name, unitPrice);
  }

  /**
   * 既存の商品を復元（リポジトリから取得時に使用）
   */
  static reconstruct(id: ProductId, name: string, unitPrice: Money): Product {
    return new Product(id, name, unitPrice);
  }

  /**
   * 商品IDへのアクセス
   */
  get id(): ProductId {
    return this._id;
  }

  /**
   * 商品名へのアクセス
   */
  get name(): string {
    return this._name;
  }

  /**
   * 単価へのアクセス
   */
  get unitPrice(): Money {
    return this._unitPrice;
  }
}
