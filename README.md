# DDD学習用サンプルアプリケーション

## プロジェクト概要

このプロジェクトは、**ドメイン駆動設計（Domain-Driven Design; DDD）** を学習するための小規模なサンプルアプリケーションです。

### 学習の重点

本プロジェクトの目的は「実務レベルで完璧な実装」ではなく、以下を体感することです：

1. **ドメイン知識をコードでどう表現するか**
   - ビジネスルールをドメインモデルとして表現
   - ユビキタス言語をコードに反映

2. **なぜその境界・構造になるのかという設計判断の根拠**
   - 集約境界の決定プロセス
   - 値オブジェクト vs エンティティの使い分け
   - 結果整合性の採用理由

3. **ドメイン層の独立性がもたらす利点**
   - 永続化技術からの独立
   - テスタビリティの向上
   - ビジネスロジックの集中管理

### 対象ドメイン

注文管理と在庫管理を題材に、以下を実装しています：

- **Order集約**: 顧客の注文を管理
- **Stock集約**: 商品の在庫を管理
- **結果整合性**: 注文確定と在庫確保を別トランザクションで連携

## セットアップ手順

### 前提条件

- Node.js 20 LTS 以上
- npm

### インストールと実行

```bash
# 依存関係のインストール
npm install

# ビルド
npm run build

# アプリケーションの起動
npm start

# テストの実行
npm test

# テストの監視モード
npm run test:watch
```

## ドメインモデリングの解説

### なぜOrderとStockを別集約にしたのか

```
[Order 集約]                    [Stock 集約]
┌─────────────┐                ┌─────────────┐
│   Order     │                │   Stock     │
│  (集約ルート) │                │  (集約ルート) │
│     │       │                │             │
│  OrderLine  │                │ Reservation │
│  OrderLine  │                │             │
└─────────────┘                └─────────────┘
        │                              │
        └──────── 結果整合性 ───────────┘
```

#### 設計判断の根拠

1. **異なるライフサイクル**
   - Order: 顧客の購入意思を表現、ライフサイクルは注文単位
   - Stock: 商品の在庫管理、ライフサイクルは商品単位

2. **異なる整合性要件**
   - Order: 注文内の明細と合計金額は常に一致（強い整合性）
   - Stock: 在庫数と確保数は常に一致（強い整合性）
   - Order ⇄ Stock: 注文確定後に在庫確保を試みる（結果整合性）

3. **パフォーマンスとスケーラビリティ**
   - 同一トランザクションにすると、注文処理と在庫処理でロック競合が発生
   - 別集約にすることで、並行処理が可能になり、スループットが向上

### 結果整合性を採用した理由

#### ビジネス要件の分析

- **業務上の優先度**: 注文の受付が最優先
- **在庫不足の対処**: 事後的に対処可能（バックオーダー、代替品提案、入荷通知など）
- **ユーザー体験**: 注文確定の即座のフィードバックが重要

#### 実装方針

```typescript
// PlaceOrderUseCase.ts
async execute(orderId: string): Promise<PlaceOrderResultDto> {
  // 1. 注文を確定（常に成功）
  order.place();
  await this.orderRepository.save(order);

  // 2. 在庫確保を試みる（失敗しても注文は確定状態を維持）
  const reservationResults = await this.reserveStock(order);

  // 3. 在庫確保の成否を結果として返す
  return { orderId, status, reservationResults };
}
```

#### トレードオフ

**得たもの**:
- 注文処理と在庫処理の独立性
- スケーラビリティの向上
- ロック競合の回避
- システムの可用性向上

**犠牲にしたもの**:
- 即座の整合性（在庫確保の即時保証）
- 実装の複雑さ（結果整合性の管理）

### 集約境界を決める際の考慮事項

#### 1. トランザクション境界

- **集約内**: 強い整合性が必要な範囲
- **集約間**: 結果整合性で対応可能な範囲

#### 2. 不変条件の範囲

- Order集約の不変条件:
  - 注文明細は1つ以上
  - 合計金額 = 明細の小計の総和
  - 状態遷移ルール

- Stock集約の不変条件:
  - 在庫数 ≥ 0
  - 確保済み数量 ≤ 在庫数

#### 3. 変更頻度とロック競合

- 頻繁に同時変更される場合は、別集約に分離を検討
- Order（注文ごと）とStock（商品ごと）は独立して変更される

## アーキテクチャ解説

### レイヤード アーキテクチャ

```
┌─────────────────────────────────────┐
│  Interface Layer (インターフェース層)  │  CLI, REST API など
│  - App.ts (CLI)                     │
└─────────────────────────────────────┘
              ↓ 依存
┌─────────────────────────────────────┐
│  Application Layer (アプリケーション層) │  ユースケースの調整
│  - CreateOrderUseCase               │
│  - PlaceOrderUseCase                │
└─────────────────────────────────────┘
              ↓ 依存
┌─────────────────────────────────────┐
│  Domain Layer (ドメイン層)           │  ビジネスロジック
│  - Order (集約)                     │
│  - Stock (集約)                     │
│  - Money (値オブジェクト)            │
│  - OrderRepository (インターフェース) │
└─────────────────────────────────────┘
              ↑ 依存（DIP）
┌─────────────────────────────────────┐
│  Infrastructure Layer (インフラ層)   │  技術的詳細
│  - InMemoryOrderRepository          │
│  - InMemoryStockRepository          │
└─────────────────────────────────────┘
```

### 各層の責務

#### Domain Layer（ドメイン層）

**責務**:
- ビジネスルールの実装
- 集約・エンティティ・値オブジェクトの定義
- ドメインイベント（今回は未実装）

**重要な原則**:
- 他の層に依存しない（特にインフラ層）
- フレームワーク非依存
- 永続化技術に依存しない

**例**:
```typescript
// Order.ts - ドメイン層
export class Order {
  place(): void {
    this.assertDraft('注文の確定');
    this.assertHasLines();
    this._status = OrderStatus.createPlaced();
  }
}
```

#### Application Layer（アプリケーション層）

**責務**:
- ユースケースのオーケストレーション
- トランザクション境界の管理
- ドメインモデルの呼び出し
- DTOへの変換

**重要な原則**:
- ビジネスロジックは書かない
- ドメインモデルを調整するのみ

**例**:
```typescript
// PlaceOrderUseCase.ts - アプリケーション層
async execute(orderId: string): Promise<PlaceOrderResultDto> {
  const order = await this.orderRepository.findById(OrderId.from(orderId));
  order.place(); // ドメインロジックに委譲
  await this.orderRepository.save(order);
  // ...
}
```

#### Infrastructure Layer（インフラ層）

**責務**:
- リポジトリの実装
- 外部システムとの連携
- 永続化の詳細

**重要な原則**:
- ドメイン層のインターフェースに依存（DIP）
- 技術的詳細を隠蔽

#### Interface Layer（インターフェース層）

**責務**:
- ユーザーインターフェース
- 依存性の注入（DI）
- 入力の受付と出力の表示

### 依存の向き（依存性逆転の原則）

```
インターフェース層 ──→ アプリケーション層 ──→ ドメイン層
                                           ↑
                    インフラ層 ─────────────┘
```

**なぜこの向きなのか**:

1. **ドメイン層の独立性**
   - ビジネスロジックが技術的詳細に依存しない
   - データベースやフレームワークの変更がドメイン層に影響しない

2. **依存性逆転の原則（DIP）**
   - リポジトリのインターフェースをドメイン層に配置
   - インフラ層がそのインターフェースを実装
   - 高レベル（ドメイン）が低レベル（インフラ）に依存しない

3. **テスタビリティ**
   - ドメイン層は純粋なビジネスロジックのみ
   - モックやスタブで簡単にテスト可能

### なぜドメイン層をフレームワーク非依存にするのか

#### 理由

1. **ビジネスロジックの寿命 > 技術の寿命**
   - フレームワークは数年で変わる
   - ビジネスルールは長期間変わらない

2. **テストの容易さ**
   - フレームワーク不要でテスト実行可能
   - テスト実行が高速

3. **理解の容易さ**
   - ビジネスルールがコードから読み取れる
   - 技術的詳細がビジネスロジックを曇らせない

#### 実例

```typescript
// ❌ 悪い例: ドメイン層がORMに依存
import { Entity, Column } from 'typeorm';

@Entity()
export class Order {
  @Column()
  private totalAmount: number;
}

// ✅ 良い例: ドメイン層は純粋なビジネスロジック
export class Order {
  get totalAmount(): Money {
    return this._lines.reduce(
      (total, line) => total.add(line.subtotal),
      Money.of(0)
    );
  }
}
```

## 実装パターンの解説

### 値オブジェクト vs エンティティの使い分け基準

#### 値オブジェクト（Value Object）

**特徴**:
- 識別子を持たない
- 値そのもので等価性を判定
- 不変（immutable）
- 交換可能

**判断基準**:
「これは**何である**か」で識別されるか？

**例**:
- `Money`: 100円と100円は同じ（識別子不要）
- `OrderId`: UUID値そのものが識別子

```typescript
const money1 = Money.of(100);
const money2 = Money.of(100);
money1.equals(money2); // true（値で比較）
```

#### エンティティ（Entity）

**特徴**:
- 一意の識別子を持つ
- 識別子で等価性を判定
- ライフサイクルを持つ
- 属性が変わっても同一性を保つ

**判断基準**:
「これは**誰である**か」で識別されるか？

**例**:
- `Order`: 注文IDで識別、明細が変わっても同じ注文
- `OrderLine`: 注文内での位置で識別

```typescript
const order1 = Order.create(orderId);
const order2 = Order.reconstruct(orderId, ...);
order1.id.equals(order2.id); // true（IDで比較）
```

#### 判断フローチャート

```
その概念は一意に識別される必要があるか？
  ↓ YES
  エンティティ

  ↓ NO

属性が変わっても同一性を保つ必要があるか？
  ↓ YES
  エンティティ

  ↓ NO

値オブジェクト
```

### リポジトリパターンの利点

#### 1. ドメイン層と永続化層の分離

```typescript
// ドメイン層: インターフェースのみを定義
export interface OrderRepository {
  findById(id: OrderId): Promise<Order | null>;
  save(order: Order): Promise<void>;
}

// インフラ層: 実装を提供
export class InMemoryOrderRepository implements OrderRepository {
  // 永続化の詳細
}
```

#### 2. コレクションのような操作

リポジトリは「ドメインオブジェクトのコレクション」として振る舞う：

```typescript
// コレクションのように扱える
const order = await orderRepository.findById(orderId);
order.addLine(...);
await orderRepository.save(order); // 保存の詳細は隠蔽
```

#### 3. テスト容易性

```typescript
// テスト用のモック実装に差し替え可能
class MockOrderRepository implements OrderRepository {
  private orders = new Map<string, Order>();
  // テスト用の簡易実装
}
```

#### 4. 永続化技術の変更に強い

- インメモリ → PostgreSQL: ドメイン層は変更不要
- PostgreSQL → MongoDB: ドメイン層は変更不要

### アプリケーションサービスの責務

#### ビジネスロジックを含めない理由

```typescript
// ❌ 悪い例: アプリケーション層にビジネスロジック
class PlaceOrderUseCase {
  async execute(orderId: string) {
    const order = await this.orderRepository.findById(orderId);

    // ❌ ビジネスルールがアプリケーション層に散在
    if (order.status !== 'Draft') {
      throw new Error('Draft状態でのみ確定可能');
    }
    if (order.lines.length === 0) {
      throw new Error('明細が必要');
    }
    order.status = 'Placed';
  }
}

// ✅ 良い例: ビジネスロジックはドメイン層に集約
class PlaceOrderUseCase {
  async execute(orderId: string) {
    const order = await this.orderRepository.findById(orderId);

    // ✅ ドメインモデルに委譲
    order.place();

    await this.orderRepository.save(order);
  }
}
```

#### アプリケーションサービスの役割

1. **ユースケースの調整**（オーケストレーション）
2. **トランザクション境界の管理**
3. **ドメインモデルの呼び出し**
4. **DTOへの変換**

#### ドメインサービス vs アプリケーションサービス

| 観点 | ドメインサービス | アプリケーションサービス |
|------|-----------------|------------------------|
| 配置 | ドメイン層 | アプリケーション層 |
| 責務 | 複数の集約にまたがるビジネスロジック | ユースケースの調整 |
| 依存 | ドメインモデルのみ | リポジトリ、ドメインモデル |
| 例 | 在庫確保ポリシー | 注文確定ユースケース |

## 設計判断のトレードオフ

### 今回の設計で得たもの

1. **ドメインモデルの独立性**
   - フレームワーク非依存
   - 永続化技術非依存
   - ビジネスロジックの集中管理

2. **テスタビリティ**
   - ドメイン層の単体テストが容易
   - モックやスタブで外部依存を排除

3. **変更への強さ**
   - データベース変更がドメイン層に影響しない
   - フレームワーク変更がビジネスロジックに影響しない

4. **スケーラビリティ**
   - 集約の分離により並行処理が可能
   - ロック競合の回避

### 今回の設計で犠牲にしたもの

1. **実装の複雑さ**
   - レイヤー分離による学習コストの増加
   - 結果整合性の管理

2. **即座の整合性**
   - 注文確定時に在庫が即座に確保されるとは限らない
   - 業務プロセスで対処が必要

3. **パフォーマンス（一部）**
   - レイヤー間の変換コスト
   - ただし、並行処理可能性により総合的には向上

### 別の設計選択肢とその影響

#### 選択肢1: OrderとStockを同一集約に

**影響**:
- ✅ 即座の整合性（在庫確保を保証）
- ❌ ロック競合の増加（スループット低下）
- ❌ 集約が肥大化（複雑性の増加）

#### 選択肢2: すべてを1つのレイヤーに

**影響**:
- ✅ 実装がシンプル（学習コスト低）
- ❌ ビジネスロジックが散在
- ❌ テストが困難
- ❌ 変更に弱い

#### 選択肢3: CQRSを採用

**影響**:
- ✅ 読み書きの最適化
- ❌ 実装の複雑さが増大
- ❌ 学習目的には過剰

## プロジェクト構造

```
src/
├── domain/                    # ドメイン層
│   ├── order/                 # Order 集約
│   │   ├── Order.ts           # 集約ルート
│   │   ├── OrderLine.ts       # エンティティ
│   │   ├── OrderId.ts         # 値オブジェクト
│   │   ├── OrderStatus.ts     # 値オブジェクト
│   │   └── OrderRepository.ts # リポジトリIF
│   ├── inventory/             # Stock 集約
│   │   ├── Stock.ts           # 集約ルート
│   │   ├── Reservation.ts     # エンティティ
│   │   ├── Product.ts         # エンティティ
│   │   ├── ProductId.ts       # 値オブジェクト
│   │   ├── StockRepository.ts # リポジトリIF
│   │   └── ProductRepository.ts
│   ├── shared/                # 共有カーネル
│   │   ├── Money.ts           # 値オブジェクト
│   │   └── Quantity.ts        # 値オブジェクト
│   └── error/                 # ドメイン例外
│       ├── DomainError.ts
│       ├── InvalidOrderStateError.ts
│       └── InsufficientStockError.ts
├── application/               # アプリケーション層
│   ├── order/                 # 注文ユースケース
│   │   ├── CreateOrderUseCase.ts
│   │   ├── AddOrderLineUseCase.ts
│   │   ├── RemoveOrderLineUseCase.ts
│   │   ├── PlaceOrderUseCase.ts
│   │   ├── GetOrderUseCase.ts
│   │   └── dto/
│   │       └── OrderDto.ts
│   └── inventory/             # 在庫ユースケース
│       └── ListProductsUseCase.ts
├── infrastructure/            # インフラ層
│   └── persistence/
│       ├── InMemoryOrderRepository.ts
│       ├── InMemoryProductRepository.ts
│       └── InMemoryStockRepository.ts
└── interface/                 # インターフェース層
    └── cli/
        ├── App.ts
        └── SampleDataInitializer.ts

__tests__/                     # テスト
├── domain/
│   ├── order/
│   │   └── Order.test.ts
│   ├── inventory/
│   │   └── Stock.test.ts
│   └── shared/
│       ├── Money.test.ts
│       └── Quantity.test.ts
└── application/
```

## ユビキタス言語

プロジェクト内で一貫して使用される用語：

### 注文コンテキスト

| 日本語 | 英語 | 説明 |
|--------|------|------|
| 注文 | Order | 顧客が行う購入行為 |
| 注文明細 | OrderLine | 注文内の個別商品行 |
| 注文を確定する | place | Draft状態の注文を正式に受け付ける |
| 注文ステータス | OrderStatus | Draft / Placed / Cancelled |

### 在庫コンテキスト

| 日本語 | 英語 | 説明 |
|--------|------|------|
| 商品 | Product | 販売対象の品目 |
| 在庫 | Stock | 特定商品の利用可能数量 |
| 在庫を確保する | reserve | 注文のために在庫を一時的に押さえる |
| 在庫確保 | Reservation | 特定注文に対する在庫の割り当て |

## 学習のポイント

### 1. コードを読む際のポイント

- **コメント**: 設計判断の理由が記載されている
- **テスト**: ドメインルールの仕様が明確
- **不変条件**: 集約ルートで保護されているルール

### 2. 試してみよう

1. **在庫不足の確認**
   - 在庫数より多い数量で注文を確定
   - 結果整合性の動作を確認

2. **ドメインルールの検証**
   - Draft状態でない注文に明細を追加しようとする
   - エラーメッセージの内容を確認

3. **テストの追加**
   - 新しいビジネスルールを追加
   - テストを書いてから実装（TDD）

### 3. 拡張してみよう

- 注文のキャンセル機能
- 在庫確保の自動解放（タイムアウト）
- 注文履歴の検索機能
- ドメインイベントの導入

## 意図的に含めていないもの

学習の焦点を絞るため、以下は今回のスコープ外としています：

- ドメインイベントによる非同期連携
- CQRS（コマンドクエリ責務分離）
- Saga パターン
- 認証・認可
- ロギング・モニタリング
- データベース永続化
- API 設計（REST/GraphQL）

## 参考文献

- Eric Evans『ドメイン駆動設計』（原著: Domain-Driven Design）
- Vaughn Vernon『実践ドメイン駆動設計』（原著: Implementing Domain-Driven Design）
- Martin Fowler『エンタープライズアプリケーションアーキテクチャパターン』

## ライセンス

MIT
