import { ProductRepository } from '../../domain/inventory/ProductRepository';
import { StockRepository } from '../../domain/inventory/StockRepository';

/**
 * 商品一覧取得ユースケース
 *
 * 責務:
 * - 商品と在庫情報を結合して返す
 * - UI層で必要な情報のみを提供
 */

export interface ProductWithStockDto {
  id: string;
  name: string;
  unitPrice: number;
  availableQuantity: number;
}

export class ListProductsUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly stockRepository: StockRepository
  ) {}

  /**
   * 商品一覧（在庫数を含む）を取得
   *
   * @returns 商品と在庫のDTO配列
   */
  async execute(): Promise<ProductWithStockDto[]> {
    // 1. すべての商品を取得
    const products = await this.productRepository.findAll();

    // 2. 各商品の在庫情報を取得して結合
    const result: ProductWithStockDto[] = [];

    for (const product of products) {
      const stock = await this.stockRepository.findByProductId(product.id);

      result.push({
        id: product.id.value,
        name: product.name,
        unitPrice: product.unitPrice.value,
        availableQuantity: stock ? stock.availableQuantity.value : 0,
      });
    }

    return result;
  }
}
