// /src/models/Article.model.ts
export interface ArticleModel {
  id: number;
  name: string;
  currentStock: number;
  averagePrice: number;
  warehouseId: number;
  warehouseName?: string;
  unitId: number;
  unitName?: string;
  categoryId: number;
  categoryName?: string;
}
