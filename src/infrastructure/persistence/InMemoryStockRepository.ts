import { Stock } from '../../domain/inventory/Stock';
import { ProductId } from '../../domain/inventory/ProductId';
import { StockRepository } from '../../domain/inventory/StockRepository';

/**
 * 在庫リポジトリのインメモリ実装
 *
 * 設計判断:
 * - StockはProductIdで識別される
 * - 1つの商品に対して1つの在庫が対応する
 */
export class InMemoryStockRepository implements StockRepository {
  /**
   * インメモリストレージ
   *
   * キー: ProductId.value（文字列）
   * 値: Stock オブジェクト
   */
  private stocks: Map<string, Stock> = new Map();

  async findByProductId(productId: ProductId): Promise<Stock | null> {
    const stock = this.stocks.get(productId.value);
    return stock || null;
  }

  async findAll(): Promise<Stock[]> {
    return Array.from(this.stocks.values());
  }

  async save(stock: Stock): Promise<void> {
    this.stocks.set(stock.productId.value, stock);
  }
}
