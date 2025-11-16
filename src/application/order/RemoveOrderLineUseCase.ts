import { OrderRepository } from '../../domain/order/OrderRepository';
import { OrderId } from '../../domain/order/OrderId';

/**
 * 注文明細削除ユースケース
 */
export class RemoveOrderLineUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  /**
   * 注文から明細を削除
   *
   * @param orderId 注文ID
   * @param productId 商品ID
   */
  async execute(orderId: string, productId: string): Promise<void> {
    // 1. 注文を取得
    const order = await this.orderRepository.findById(OrderId.from(orderId));
    if (!order) {
      throw new Error(`注文が見つかりません: ${orderId}`);
    }

    // 2. 明細を削除（ドメインロジック）
    order.removeLine(productId);

    // 3. 注文を保存
    await this.orderRepository.save(order);
  }
}
