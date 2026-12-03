import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/types/product";

interface ProductGridProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onTogglePublish: (product: Product, published: boolean) => void;
}

export function ProductGrid({
  products,
  onProductClick,
  onEdit,
  onDelete,
  onTogglePublish,
}: ProductGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard
          key={product._id}
          product={product}
          onClick={() => onProductClick(product)}
          onEdit={() => onEdit(product)}
          onDelete={() => onDelete(product)}
          onTogglePublish={(published) => onTogglePublish(product, published)}
        />
      ))}
    </div>
  );
}

