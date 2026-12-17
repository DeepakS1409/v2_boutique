import type { ProductItem } from './product';

export interface GarmentRailEntry extends ProductItem {
  editionCode: string;
  collectionTag: string;
  silhouetteNote: string;
}
