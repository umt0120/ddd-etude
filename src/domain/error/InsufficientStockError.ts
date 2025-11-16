import { DomainError } from './DomainError';
import { ProductId } from '../inventory/ProductId';
import { Quantity } from '../shared/Quantity';

/**
 * 在庫不足エラー
 *
 * 発生条件:
 * - 在庫確保時に、利用可能な在庫数が要求数量より少ない場合
 *
 * 設計判断:
 * - このエラーは業務上「正常な失敗」として扱う
 * - アプリケーション層でキャッチして、適切に処理する
 *   （例: バックオーダー作成、在庫不足通知、注文確定後の別処理など）
 */
export class InsufficientStockError extends DomainError {
  constructor(
    public readonly productId: ProductId,
    public readonly available: Quantity,
    public readonly requested: Quantity
  ) {
    super(
      `在庫不足: 商品${productId.value}の利用可能数${available.value}個に対し、${requested.value}個が要求されました`
    );
    this.name = 'InsufficientStockError';
    Object.setPrototypeOf(this, InsufficientStockError.prototype);
  }
}
