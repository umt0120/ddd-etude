import { Stock } from './Stock';
import { ProductId } from './ProductId';

/**
 * 在庫リポジトリのインターフェース
 *
 * 責務:
 * - 在庫の永続化と取得を抽象化
 *
 * 設計判断:
 * - StockはProductIdで識別される
 *   理由: 1つの商品に対して1つの在庫が対応する
 */
export interface StockRepository {
  /**
   * 商品IDで在庫を検索
   *
   * @param productId 商品ID
   * @returns 在庫（見つからない場合はnull）
   */
  findByProductId(productId: ProductId): Promise<Stock | null>;

  /**
   * すべての在庫を取得
   *
   * @returns すべての在庫のリスト
   */
  findAll(): Promise<Stock[]>;

  /**
   * 在庫を保存（新規作成または更新）
   *
   * @param stock 保存する在庫
   */
  save(stock: Stock): Promise<void>;
}
