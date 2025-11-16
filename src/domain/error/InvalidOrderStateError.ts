import { DomainError } from './DomainError';
import { OrderStatus } from '../order/OrderStatus';

/**
 * 注文状態が不正な場合のエラー
 *
 * 発生条件:
 * - Draft状態でない注文に明細を追加しようとした
 * - Draft状態でない注文を確定しようとした
 * - Placed状態でない注文を取消しようとした
 */
export class InvalidOrderStateError extends DomainError {
  constructor(
    public readonly operation: string,
    public readonly expectedStatus: string,
    public readonly actualStatus: OrderStatus
  ) {
    super(
      `注文状態が不正です。操作「${operation}」は${expectedStatus}状態でのみ可能ですが、実際は${actualStatus.value}状態です`
    );
    this.name = 'InvalidOrderStateError';
    Object.setPrototypeOf(this, InvalidOrderStateError.prototype);
  }
}
