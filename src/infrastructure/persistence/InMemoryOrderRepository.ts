import { Order } from '../../domain/order/Order';
import { OrderId } from '../../domain/order/OrderId';
import { OrderRepository } from '../../domain/order/OrderRepository';

/**
 * 注文リポジトリのインメモリ実装
 *
 * 設計判断:
 * - なぜインフラ層に配置するのか:
 *   1. 永続化技術の実装詳細はインフラ層の責務
 *   2. ドメイン層はインターフェースのみを定義し、実装に依存しない
 *   3. 永続化技術の変更（インメモリ → DB）がドメイン層に影響しない
 *
 * - インメモリ実装の特性:
 *   1. 学習目的のため、データベースの複雑さを排除
 *   2. アプリケーション再起動でデータは消える
 *   3. プロセス内で完結するため、並行性の問題は考慮不要
 *
 * 実際のDB実装への移行:
 * - このクラスをRDBMSOrderRepositoryなどに置き換えるだけで済む
 * - ドメイン層やアプリケーション層のコードは変更不要
 */
export class InMemoryOrderRepository implements OrderRepository {
  /**
   * インメモリストレージ
   *
   * 実装の詳細:
   * - Map<string, Order>として保持
   * - キーは OrderId.value（文字列）
   * - 値は Order オブジェクト
   *
   * 注意:
   * - 実際のDBでは、Orderオブジェクトをそのまま保存できない
   * - ORMを使うか、DTOに変換してから保存する必要がある
   */
  private orders: Map<string, Order> = new Map();

  async findById(id: OrderId): Promise<Order | null> {
    const order = this.orders.get(id.value);
    return order || null;
  }

  async findAll(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async save(order: Order): Promise<void> {
    /**
     * 設計判断: 新規作成と更新を区別しない
     *
     * - Map.set() は存在しなければ追加、存在すれば上書き
     * - ドメイン層は「保存してほしい」という意図のみを伝える
     * - 永続化の詳細（INSERT or UPDATE）はインフラ層が判断
     *
     * 実際のDB実装では:
     * - ORMのsave()やupsert()を使う
     * - または、findById()で存在確認してINSERT/UPDATEを切り替える
     */
    this.orders.set(order.id.value, order);
  }

  nextId(): OrderId {
    /**
     * 設計判断: ID生成をリポジトリに委ねる
     *
     * - インメモリ実装ではUUIDを生成
     * - 実際のDB実装では、DBのシーケンスやAuto Incrementを使うこともある
     * - ドメイン層はID生成戦略を知る必要がない
     */
    return OrderId.generate();
  }
}
