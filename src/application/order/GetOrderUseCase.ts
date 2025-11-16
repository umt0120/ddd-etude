import { OrderRepository } from '../../domain/order/OrderRepository';
import { OrderId } from '../../domain/order/OrderId';
import { OrderDto, OrderLineDto } from './dto/OrderDto';

/**
 * 注文参照ユースケース
 *
 * 責務:
 * - 注文を取得してDTOに変換
 * - ドメインモデルをUI層に公開しない
 */
export class GetOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  /**
   * 注文を取得
   *
   * @param orderId 注文ID
   * @returns 注文DTO
   */
  async execute(orderId: string): Promise<OrderDto | null> {
    const order = await this.orderRepository.findById(OrderId.from(orderId));

    if (!order) {
      return null;
    }

    // ドメインモデルをDTOに変換
    return {
      id: order.id.value,
      lines: order.lines.map(
        (line): OrderLineDto => ({
          productId: line.productId,
          productName: line.productName,
          unitPrice: line.unitPrice.value,
          quantity: line.quantity.value,
          subtotal: line.subtotal.value,
        })
      ),
      status: order.status.value,
      totalAmount: order.totalAmount.value,
      createdAt: order.createdAt.toISOString(),
    };
  }
}
