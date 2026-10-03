import { ProductCard, type CatalogueProduct } from './ProductCard';

// Back-compat re-exports: `rupees` and `CatalogueProduct` were historically
// imported from this module across the sevashop tree. Keep them re-exported.
export { rupees } from '@/lib/sahayog-bazaar/format';
export type { CatalogueProduct };

export function ProductGrid({ products }: { products: CatalogueProduct[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
