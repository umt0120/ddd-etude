import { Product } from '../../domain/inventory/Product';
import { ProductId } from '../../domain/inventory/ProductId';
import { ProductRepository } from '../../domain/inventory/ProductRepository';

/**
 * 商品リポジトリのインメモリ実装
 */
export class InMemoryProductRepository implements ProductRepository {
  private products: Map<string, Product> = new Map();

  async findById(id: ProductId): Promise<Product | null> {
    const product = this.products.get(id.value);
    return product || null;
  }

  async findAll(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async save(product: Product): Promise<void> {
    this.products.set(product.id.value, product);
  }

  nextId(): ProductId {
    return ProductId.generate();
  }
}
