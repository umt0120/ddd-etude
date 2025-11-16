import { OrderRepository } from '../../domain/order/OrderRepository';
import { StockRepository } from '../../domain/inventory/StockRepository';
import { OrderId } from '../../domain/order/OrderId';
import { ProductId } from '../../domain/inventory/ProductId';
import { InsufficientStockError } from '../../domain/error/InsufficientStockError';
import {
  PlaceOrderResultDto,
  ReservationResultDto,
} from './dto/OrderDto';

/**
 * 注文確定ユースケース
 *
 * 設計判断:
 * - 結果整合性の実現:
 *   1. 注文確定と在庫確保を別々のトランザクションとして扱う
 *   2. 注文確定は常に成功
 *   3. 在庫確保は失敗する可能性があるが、注文の確定状態に影響しない
 *   4. 在庫確保の成否は結果として返し、呼び出し側で対処
 *
 * - なぜこの設計を選ぶのか:
 *   1. 注文処理と在庫処理を独立させ、スケーラビリティを向上
 *   2. ロック競合を避け、スループットを向上
 *   3. 業務上、在庫不足は事後的に対処可能（バックオーダー、通知など）
 *
 * - トレードオフ:
 *   得たもの: 独立性、スケーラビリティ、ロック競合の回避
 *   犠牲にしたもの: 即座の整合性（在庫確保の即時保証）
 */
export class PlaceOrderUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly stockRepository: StockRepository
  ) {}

  /**
   * 注文を確定し、在庫確保を試みる
   *
   * @param orderId 注文ID
   * @returns 注文確定と在庫確保の結果
   */
  async execute(orderId: string): Promise<PlaceOrderResultDto> {
    // 1. 注文を取得
    const order = await this.orderRepository.findById(OrderId.from(orderId));
    if (!order) {
      throw new Error(`注文が見つかりません: ${orderId}`);
    }

    // 2. 注文を確定（ドメインロジック）
    order.place();
    await this.orderRepository.save(order);

    // 3. 在庫確保を試みる（結果整合性）
    const reservationResults = await this.reserveStock(order.id, order.lines);

    // 4. 結果を返す
    return {
      orderId: order.id.value,
      status: order.status.value,
      reservationResults,
    };
  }

  /**
   * 在庫確保を試みる（プライベートメソッド）
   *
   * 設計判断:
   * - 各明細ごとに在庫確保を試みる
   * - 一部の明細で在庫確保が失敗しても、処理を継続
   * - 成功・失敗の結果を配列で返す
   */
  private async reserveStock(
    orderId: OrderId,
    lines: readonly any[]
  ): Promise<ReservationResultDto[]> {
    const results: ReservationResultDto[] = [];

    for (const line of lines) {
      try {
        // 在庫を取得
        const stock = await this.stockRepository.findByProductId(
          ProductId.from(line.productId)
        );

        if (!stock) {
          results.push({
            productId: line.productId,
            success: false,
            reason: '在庫情報が見つかりません',
          });
          continue;
        }

        // 在庫確保を試みる（ドメインロジック）
        stock.reserve(orderId, line.quantity);
        await this.stockRepository.save(stock);

        results.push({
          productId: line.productId,
          success: true,
        });
      } catch (error) {
        if (error instanceof InsufficientStockError) {
          // 在庫不足エラーは業務上の正常な失敗
          results.push({
            productId: line.productId,
            success: false,
            reason: error.message,
          });
        } else {
          // 予期しないエラーは再スロー
          throw error;
        }
      }
    }

    return results;
  }
}
