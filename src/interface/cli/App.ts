import * as readlineSync from 'readline-sync';
import { InMemoryOrderRepository } from '../../infrastructure/persistence/InMemoryOrderRepository';
import { InMemoryProductRepository } from '../../infrastructure/persistence/InMemoryProductRepository';
import { InMemoryStockRepository } from '../../infrastructure/persistence/InMemoryStockRepository';
import { CreateOrderUseCase } from '../../application/order/CreateOrderUseCase';
import { AddOrderLineUseCase } from '../../application/order/AddOrderLineUseCase';
import { RemoveOrderLineUseCase } from '../../application/order/RemoveOrderLineUseCase';
import { PlaceOrderUseCase } from '../../application/order/PlaceOrderUseCase';
import { GetOrderUseCase } from '../../application/order/GetOrderUseCase';
import { ListProductsUseCase } from '../../application/inventory/ListProductsUseCase';
import { SampleDataInitializer } from './SampleDataInitializer';
import { DomainError } from '../../domain/error/DomainError';

/**
 * CLIアプリケーション
 *
 * 責務:
 * - ユーザーインターフェース層
 * - 依存性の構築（DI）
 * - ユーザー入力の受付とユースケースの呼び出し
 * - 実行結果の表示
 *
 * 設計判断:
 * - インターフェース層はフレームワークに依存してよい
 * - ここでリポジトリの実装を注入（依存性注入）
 * - ドメイン層やアプリケーション層は変更不要
 */
class App {
  // リポジトリ
  private orderRepository = new InMemoryOrderRepository();
  private productRepository = new InMemoryProductRepository();
  private stockRepository = new InMemoryStockRepository();

  // ユースケース
  private createOrderUseCase = new CreateOrderUseCase(this.orderRepository);
  private addOrderLineUseCase = new AddOrderLineUseCase(
    this.orderRepository,
    this.productRepository
  );
  private removeOrderLineUseCase = new RemoveOrderLineUseCase(
    this.orderRepository
  );
  private placeOrderUseCase = new PlaceOrderUseCase(
    this.orderRepository,
    this.stockRepository
  );
  private getOrderUseCase = new GetOrderUseCase(this.orderRepository);
  private listProductsUseCase = new ListProductsUseCase(
    this.productRepository,
    this.stockRepository
  );

  // サンプルデータ初期化
  private initializer = new SampleDataInitializer(
    this.productRepository,
    this.stockRepository
  );

  /**
   * アプリケーションを起動
   */
  async run(): Promise<void> {
    console.log('サンプルデータを初期化中...');
    await this.initializer.initialize();
    console.log('初期化完了\n');

    while (true) {
      this.showMenu();
      const choice = readlineSync.question('選択してください: ');

      try {
        if (choice === '0') {
          console.log('アプリケーションを終了します');
          break;
        }

        await this.handleChoice(choice);
      } catch (error) {
        if (error instanceof DomainError) {
          console.error(`エラー: ${error.message}\n`);
        } else if (error instanceof Error) {
          console.error(`エラー: ${error.message}\n`);
        } else {
          console.error(`予期しないエラーが発生しました\n`);
        }
      }
    }
  }

  /**
   * メニューを表示
   */
  private showMenu(): void {
    console.log('=== 注文管理システム ===');
    console.log('1. 商品一覧を見る');
    console.log('2. 新規注文を作成');
    console.log('3. 注文に明細を追加');
    console.log('4. 注文から明細を削除');
    console.log('5. 注文を確定');
    console.log('6. 注文を参照');
    console.log('0. 終了');
    console.log('');
  }

  /**
   * ユーザーの選択を処理
   */
  private async handleChoice(choice: string): Promise<void> {
    switch (choice) {
      case '1':
        await this.listProducts();
        break;
      case '2':
        await this.createOrder();
        break;
      case '3':
        await this.addOrderLine();
        break;
      case '4':
        await this.removeOrderLine();
        break;
      case '5':
        await this.placeOrder();
        break;
      case '6':
        await this.getOrder();
        break;
      default:
        console.log('無効な選択です\n');
    }
  }

  /**
   * 1. 商品一覧を見る
   */
  private async listProducts(): Promise<void> {
    console.log('\n=== 商品一覧 ===');
    const products = await this.listProductsUseCase.execute();

    if (products.length === 0) {
      console.log('商品がありません\n');
      return;
    }

    console.log('ID                                   | 商品名                | 単価      | 在庫数');
    console.log('------------------------------------------------------------------------------------');
    products.forEach((p) => {
      console.log(
        `${p.id} | ${p.name.padEnd(20)} | ${String(p.unitPrice).padStart(8)}円 | ${p.availableQuantity}個`
      );
    });
    console.log('');
  }

  /**
   * 2. 新規注文を作成
   */
  private async createOrder(): Promise<void> {
    const orderId = await this.createOrderUseCase.execute();
    console.log(`\n新規注文を作成しました。注文ID: ${orderId}\n`);
  }

  /**
   * 3. 注文に明細を追加
   */
  private async addOrderLine(): Promise<void> {
    const orderId = readlineSync.question('\n注文ID: ');
    const productId = readlineSync.question('商品ID: ');
    const quantityStr = readlineSync.question('数量: ');
    const quantity = parseInt(quantityStr, 10);

    if (isNaN(quantity)) {
      console.log('数量は数値で入力してください\n');
      return;
    }

    await this.addOrderLineUseCase.execute(orderId, productId, quantity);
    console.log('注文明細を追加しました\n');
  }

  /**
   * 4. 注文から明細を削除
   */
  private async removeOrderLine(): Promise<void> {
    const orderId = readlineSync.question('\n注文ID: ');
    const productId = readlineSync.question('商品ID: ');

    await this.removeOrderLineUseCase.execute(orderId, productId);
    console.log('注文明細を削除しました\n');
  }

  /**
   * 5. 注文を確定
   */
  private async placeOrder(): Promise<void> {
    const orderId = readlineSync.question('\n注文ID: ');

    const result = await this.placeOrderUseCase.execute(orderId);

    console.log(`\n注文を確定しました。ステータス: ${result.status}`);
    console.log('在庫確保結果:');

    result.reservationResults.forEach((r) => {
      if (r.success) {
        console.log(`  - ${r.productId}: 成功`);
      } else {
        console.log(`  - ${r.productId}: 失敗（${r.reason}）`);
      }
    });
    console.log('');
  }

  /**
   * 6. 注文を参照
   */
  private async getOrder(): Promise<void> {
    const orderId = readlineSync.question('\n注文ID: ');

    const order = await this.getOrderUseCase.execute(orderId);

    if (!order) {
      console.log('注文が見つかりません\n');
      return;
    }

    console.log('\n=== 注文詳細 ===');
    console.log(`注文ID: ${order.id}`);
    console.log(`ステータス: ${order.status}`);
    console.log(`作成日時: ${order.createdAt}`);
    console.log('\n明細:');

    if (order.lines.length === 0) {
      console.log('  明細がありません');
    } else {
      order.lines.forEach((line, index) => {
        console.log(`  ${index + 1}. ${line.productName}`);
        console.log(`     単価: ${line.unitPrice}円 × 数量: ${line.quantity}個 = 小計: ${line.subtotal}円`);
      });
    }

    console.log(`\n合計金額: ${order.totalAmount}円\n`);
  }
}

/**
 * アプリケーションのエントリーポイント
 */
async function main() {
  const app = new App();
  await app.run();
}

// アプリケーションを起動
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
