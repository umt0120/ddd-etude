import { ProductRepository } from '../../domain/inventory/ProductRepository';
import { StockRepository } from '../../domain/inventory/StockRepository';
import { Product } from '../../domain/inventory/Product';
import { Stock } from '../../domain/inventory/Stock';
import { Money } from '../../domain/shared/Money';
import { Quantity } from '../../domain/shared/Quantity';

/**
 * サンプルデータ初期化クラス
 *
 * 責務:
 * - アプリケーション起動時にサンプル商品と在庫を登録
 * - デモンストレーション用のデータを提供
 */
export class SampleDataInitializer {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly stockRepository: StockRepository
  ) {}

  /**
   * サンプルデータを初期化
   */
  async initialize(): Promise<void> {
    // サンプル商品1: ノートPC
    const product1Id = this.productRepository.nextId();
    const product1 = Product.create(
      product1Id,
      'ノートPC',
      Money.of(120000)
    );
    await this.productRepository.save(product1);

    const stock1 = Stock.create(product1Id, Quantity.of(10));
    await this.stockRepository.save(stock1);

    // サンプル商品2: マウス
    const product2Id = this.productRepository.nextId();
    const product2 = Product.create(
      product2Id,
      'ワイヤレスマウス',
      Money.of(3000)
    );
    await this.productRepository.save(product2);

    const stock2 = Stock.create(product2Id, Quantity.of(50));
    await this.stockRepository.save(stock2);

    // サンプル商品3: キーボード
    const product3Id = this.productRepository.nextId();
    const product3 = Product.create(
      product3Id,
      'メカニカルキーボード',
      Money.of(15000)
    );
    await this.productRepository.save(product3);

    const stock3 = Stock.create(product3Id, Quantity.of(5));
    await this.stockRepository.save(stock3);

    // サンプル商品4: モニター（在庫少な目）
    const product4Id = this.productRepository.nextId();
    const product4 = Product.create(
      product4Id,
      '27インチモニター',
      Money.of(45000)
    );
    await this.productRepository.save(product4);

    const stock4 = Stock.create(product4Id, Quantity.of(2));
    await this.stockRepository.save(stock4);
  }
}
