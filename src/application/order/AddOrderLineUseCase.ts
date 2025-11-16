import { OrderRepository } from '../../domain/order/OrderRepository';
import { ProductRepository } from '../../domain/inventory/ProductRepository';
import { OrderId } from '../../domain/order/OrderId';
import { ProductId } from '../../domain/inventory/ProductId';
import { Quantity } from '../../domain/shared/Quantity';

/**
 * 注文明細追加ユースケース
 *
 * ビジネスフロー:
 * 1. 注文を取得
 * 2. 商品情報を取得（名前・単価）
 * 3. 注文に明細を追加（ドメインロジック）
 * 4. 注文を保存
 *
 * 設計判断:
 * - 商品情報の取得はアプリケーション層の責務
 * - 明細追加のビジネスルール（Draft状態のみなど）はドメイン層の責務
 */
export class AddOrderLineUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly productRepository: ProductRepository
  ) {}

  /**
   * 注文に明細を追加
   *
   * @param orderId 注文ID
   * @param productId 商品ID
   * @param quantity 数量
   */
  async execute(
    orderId: string,
    productId: string,
    quantity: number
  ): Promise<void> {
    // 1. 注文を取得
    const order = await this.orderRepository.findById(OrderId.from(orderId));
    if (!order) {
      throw new Error(`注文が見つかりません: ${orderId}`);
    }

    // 2. 商品を取得
    const product = await this.productRepository.findById(
      ProductId.from(productId)
    );
    if (!product) {
      throw new Error(`商品が見つかりません: ${productId}`);
    }

    // 3. 明細を追加（ドメインロジック）
    order.addLine(
      product.id.value,
      product.name,
      product.unitPrice,
      Quantity.of(quantity)
    );

    // 4. 注文を保存
    await this.orderRepository.save(order);
  }
}
