import { OrderRepository } from '../../domain/order/OrderRepository';
import { Order } from '../../domain/order/Order';

/**
 * 新規注文作成ユースケース
 *
 * アプリケーションサービスの責務:
 * 1. ユースケースのオーケストレーション（調整）
 * 2. トランザクション境界の管理
 * 3. ドメインモデルの呼び出し
 * 4. DTOへの変換
 *
 * 重要: ビジネスロジックはここに書かない
 * - ビジネスルールはドメイン層に記述
 * - アプリケーション層は「何をする」を定義
 * - ドメイン層は「どうやる」を定義
 */
export class CreateOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  /**
   * 新規注文を作成
   *
   * @returns 作成した注文のID
   */
  async execute(): Promise<string> {
    // 1. 新しい注文IDを生成
    const orderId = this.orderRepository.nextId();

    // 2. 注文を作成（ドメインロジック）
    const order = Order.create(orderId);

    // 3. 注文を保存
    await this.orderRepository.save(order);

    // 4. 結果を返す
    return order.id.value;
  }
}
