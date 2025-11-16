import { Product } from './Product';
import { ProductId } from './ProductId';

/**
 * 商品リポジトリのインターフェース
 *
 * 責務:
 * - 商品の永続化と取得を抽象化
 */
export interface ProductRepository {
  /**
   * IDで商品を検索
   *
   * @param id 商品ID
   * @returns 商品（見つからない場合はnull）
   */
  findById(id: ProductId): Promise<Product | null>;

  /**
   * すべての商品を取得
   *
   * @returns すべての商品のリスト
   */
  findAll(): Promise<Product[]>;

  /**
   * 商品を保存（新規作成または更新）
   *
   * @param product 保存する商品
   */
  save(product: Product): Promise<void>;

  /**
   * 次の商品IDを生成
   *
   * @returns 新しい商品ID
   */
  nextId(): ProductId;
}
