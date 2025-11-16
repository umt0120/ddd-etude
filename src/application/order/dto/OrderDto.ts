/**
 * 注文のデータ転送オブジェクト（DTO）
 *
 * 設計判断:
 * - なぜDTOが必要なのか:
 *   1. ドメインモデルをそのままUIに公開したくない
 *   2. UI層が必要とする情報のみを提供
 *   3. ドメインモデルの変更がUI層に影響しないようにする緩衝材
 *
 * - DTOの特性:
 *   1. データのみを持ち、ビジネスロジックを持たない
 *   2. シリアライズ/デシリアライズが容易
 *   3. プリミティブ型のみで構成
 */

export interface OrderLineDto {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderDto {
  id: string;
  lines: OrderLineDto[];
  status: string;
  totalAmount: number;
  createdAt: string;
}

export interface ReservationResultDto {
  productId: string;
  success: boolean;
  reason?: string;
}

export interface PlaceOrderResultDto {
  orderId: string;
  status: string;
  reservationResults: ReservationResultDto[];
}
