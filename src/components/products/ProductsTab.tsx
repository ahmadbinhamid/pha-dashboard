import { useState, useCallback, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Table, TableHeader, TableRow, TableHead, TableBody } from "@/components/ui/Table";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/Tooltip";
import { StickyTableHead } from "@/components/ui/StickyTableColumn";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
} from "@/components/ui/Modal";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { ManageColumns } from "@/components/ui/ManageColumns";
import { useColumnVisibility, type ColumnDef } from "@/hooks/useColumnVisibility";
import { ProductRow } from "@/components/products/ProductRow";
import { ProductSearchField } from "@/components/products/ProductSearchField";
import { ProductVehicleChips } from "@/components/products/ProductVehicleChips";
import { ProductVehicleFilterModal } from "@/components/products/ProductVehicleFilterModal";
import { VEHICLE_SEARCH_FIELDS } from "@/config/fitment";
import { vehicleFilterCount, vehicleSearchFromParams, vehicleSearchToQuery } from "@/lib/products/vehicleSearch";
import { ProductGrid, ProductGridSkeleton } from "@/components/products/ProductGrid";
import type { ViewMode } from "@/components/ui/ViewToggle";
import { getProducts, deleteProduct, updateProduct } from "@/lib/api/products";
import { getCategories } from "@/lib/api/categories";
import { getListings } from "@/lib/api/listings";
import { createGoogleListing } from "@/lib/api/listings";
import { productChannelsPath } from "@/config/salesChannels";
import { useToast } from "@/context";
import type { Product, ProductVehicleSearch } from "@/types/product";
import type { AnyMarketplaceListing } from "@/types/marketplace";
import type { ChannelSummary } from "@/types/channel";
import { Pagination } from "@/components/ui/Pagination";
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZE_GRID, PER_PAGE_OPTIONS_GRID } from "@/config/pagination";
import { GOOGLE_LISTING_FORM_INITIAL } from "@/types/marketplace";
import { Plus, Package, Trash2, AlertTriangle, Info } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { PERMISSIONS } from "@/config/permissions";
import { FilterGroup } from "@/components/shared/FilterGroup";

const STATUS_FILTERS = [
  { label: "All Status", value: "" },
  { label: "Active", value: "active" },
  { label: "Draft", value: "draft" },
];

const STOCK_FILTERS = [
  { label: "All Stock", value: "" },
  { label: "In Stock", value: "in_stock" },
  { label: "Low Stock", value: "low_stock" },
  { label: "Out of Stock", value: "out_of_stock" },
];

// Product and Actions are structural; the rest are hideable, per browser.
const PRODUCT_COLUMNS: ColumnDef[] = [
  { key: "product", label: "Product", alwaysVisible: true },
  { key: "status", label: "Status" },
  { key: "storefront", label: "Storefront" },
  { key: "stock", label: "Stock" },
  { key: "condition", label: "Condition" },
  { key: "authenticity", label: "Authenticity" },
  { key: "channels", label: "Channels" },
  { key: "price", label: "Price" },
  { key: "created", label: "Created" },
];

// Channel set comes from GET /channels, never hardcoded, so new adapters show
export function ProductsTab({ channels }: { channels: ChannelSummary[] }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { visibility, toggleColumn, isVisible } = useColumnVisibility("products", PRODUCT_COLUMNS);
  // Optional visible columns plus the structural Product and Actions columns.
  const columnCount = PRODUCT_COLUMNS.filter((c) => !c.alwaysVisible && isVisible(c.key)).length + 2;

  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const stock = searchParams.get("stock") ?? "";
  const channelFilter = searchParams.get("p_channel") ?? "";
  const categories = searchParams.get("categories") ?? "";
  const vehicle = useMemo(() => vehicleSearchFromParams(searchParams), [searchParams]);
  const vehicleQuery = vehicleSearchToQuery(vehicle);
  const filtered = !!search || Object.keys(vehicleQuery).length > 0;
  const view: ViewMode = searchParams.get("view") === "grid" ? "grid" : "list";
  const page = parseInt(searchParams.get("p_page") ?? "1", 10);
  const limit = parseInt(
    searchParams.get("p_limit") ?? String(view === "grid" ? DEFAULT_PAGE_SIZE_GRID : DEFAULT_PAGE_SIZE),
    10,
  );
  const selectedCategories = categories ? categories.split(",") : [];

  const [inputValue, setInputValue] = useState(search);
  const [vehicleFiltersOpen, setVehicleFiltersOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [productColWidth, setProductColWidth] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const current = prev.get("search") ?? "";
        if (inputValue === current) return prev;
        const next = new URLSearchParams(prev);
        if (inputValue) next.set("search", inputValue);
        else next.delete("search");
        next.set("p_page", "1");
        return next;
      }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, setSearchParams]);

  const setStatus = useCallback(
    (val: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (val) next.set("status", val);
        else next.delete("status");
        next.set("p_page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setStock = useCallback(
    (val: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (val) next.set("stock", val);
        else next.delete("stock");
        next.set("p_page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of ["status", "stock", "categories"]) next.delete(key);
      next.set("p_page", "1");
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setVehicle = useCallback(
    (next: ProductVehicleSearch) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        const query = vehicleSearchToQuery(next);
        for (const { param } of VEHICLE_SEARCH_FIELDS) {
          if (query[param]) params.set(param, query[param]);
          else params.delete(param);
        }
        params.set("p_page", "1");
        return params;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (p: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("p_page", String(p));
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setLimit = useCallback(
    (l: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("p_limit", String(l));
        next.set("p_page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setCategories = useCallback(
    (ids: string[]) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (ids.length) next.set("categories", ids.join(","));
        else next.delete("categories");
        next.set("p_page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["products", { search, status, stock, channel: channelFilter, categories, ...vehicleQuery, page, limit }],
    queryFn: () => getProducts({ search, status, stock, channel: channelFilter, categories, ...vehicleQuery, page, limit }),
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => getCategories({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });
  const categoryOptions = (categoriesRes?.data?.items ?? []).map((c) => ({
    value: c._id,
    label: c.name,
  }));

  const pageProductIds = (data?.data?.items ?? []).map((p) => p._id);

  // Full listings, not names: the channel row shows real sync_status/synced_at
  const { data: listingsData } = useQuery({
    queryKey: ["listings-for-products", pageProductIds],
    queryFn: () => getListings({ product_in: pageProductIds.join(",") }),
    enabled: pageProductIds.length > 0,
    staleTime: 30_000,
  });

  const listingsByProduct = new Map<string, AnyMarketplaceListing[]>();
  ((listingsData?.data?.items ?? []) as AnyMarketplaceListing[])
    .filter((l) => l.product != null)
    .forEach((l) => {
      const id = typeof l.product === "string" ? l.product : l.product._id;
      const existing = listingsByProduct.get(id) ?? [];
      listingsByProduct.set(id, [...existing, l]);
    });

  const listedProductIds = new Set(listingsByProduct.keys());

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      toast({ title: "Product deleted", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast({ title: "Delete failed", description: err.message, tone: "danger" });
      setDeleteTarget(null);
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) => {
      const form = new FormData();
      form.append("is_published_online", String(published));
      return updateProduct(id, form);
    },
    onSuccess: (_data, { published }) => {
      toast({ title: published ? "Product published" : "Product hidden", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err: Error) => toast({ title: "Update failed", description: err.message, tone: "danger" }),
  });

  // Google is a one-click toggle; eBay needs its full create form, so navigate
  const listOnGoogleMutation = useMutation({
    mutationFn: (productId: string) => createGoogleListing(productId, null, GOOGLE_LISTING_FORM_INITIAL),
    onSuccess: () => {
      toast({ title: "Queued for Google Shopping sync", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (err: Error) => toast({ title: err.message, tone: "danger" }),
  });

  // Channels are managed in the product form's Sales Channels section.
  function handleOpenChannel(product: Product, platform: string) {
    navigate(productChannelsPath(product.slug, platform));
  }

  function handleListChannel(product: Product, platform: string) {
    if (platform === "google") {
      listOnGoogleMutation.mutate(product._id);
    } else {
      navigate(productChannelsPath(product.slug, platform));
    }
  }

  const products: Product[] = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = data?.data?.totalPages ?? 1;
  const isDeleteTargetListed = deleteTarget ? listedProductIds.has(deleteTarget._id) : false;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-2 border-b border-border px-5 py-4 sm:flex-wrap sm:justify-between">
          <ProductSearchField
            value={inputValue}
            onChange={setInputValue}
            activeFilterCount={vehicleFilterCount(vehicle)}
            onOpenFilters={() => setVehicleFiltersOpen(true)}
          />

          <div className="flex items-center gap-2 max-sm:shrink-0 sm:flex-wrap sm:gap-3">
            {isFetching && !isLoading && (
              <span className="text-xs text-fg/40 max-sm:hidden">Updating…</span>
            )}
            <FilterGroup
              activeCount={[status, stock, categories].filter(Boolean).length}
              onClear={clearFilters}
              filters={[
                { id: "status", label: "Status", control: <SingleSelect size="sm" options={STATUS_FILTERS} value={status} onChange={setStatus} /> },
                { id: "stock", label: "Stock", control: <SingleSelect size="sm" options={STOCK_FILTERS} value={stock} onChange={setStock} /> },
                {
                  id: "categories",
                  label: "Categories",
                  control: (
                    <MultiSelect
                      options={categoryOptions}
                      value={selectedCategories}
                      onChange={setCategories}
                      placeholder="All categories"
                      searchPlaceholder="Search categories…"
                      className="sm:w-48"
                    />
                  ),
                },
              ]}
            />
            {view === "list" && (
              <ManageColumns columns={PRODUCT_COLUMNS} visibility={visibility} onToggle={toggleColumn} />
            )}
          </div>
        </div>

        <ProductVehicleChips value={vehicle} onChange={setVehicle} onEdit={() => setVehicleFiltersOpen(true)} />
        <ProductVehicleFilterModal open={vehicleFiltersOpen} onOpenChange={setVehicleFiltersOpen} value={vehicle} onApply={setVehicle} />

        {isLoading ? (
          view === "grid" ? <ProductGridSkeleton /> : <ProductsLoadingSkeleton />
        ) : products.length === 0 ? (
          <ProductsEmptyState search={search} filtered={filtered} onNew={() => navigate("/products/new")} />
        ) : view === "grid" ? (
          <ProductGrid
            products={products}
            onProductClick={(product) => navigate(`/products/${product.slug}/edit`)}
            onEdit={(product) => navigate(`/products/${product.slug}/edit`)}
            onDelete={(product) => setDeleteTarget(product)}
            onTogglePublish={(product, published) =>
              publishMutation.mutate({ id: product._id, published })
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-240">
              <TableHeader>
                <TableRow>
                  <StickyTableHead
                    size={64}
                    width={productColWidth ?? undefined}
                    onResize={setProductColWidth}
                  >
                    Product
                  </StickyTableHead>
                  {isVisible("status") && <TableHead>Status</TableHead>}
                  {/* "Storefront": published on own shop differs from listed on channels */}
                  {isVisible("storefront") && <TableHead>Storefront</TableHead>}
                  {isVisible("stock") && <TableHead>Stock</TableHead>}
                  {isVisible("condition") && <TableHead>Condition</TableHead>}
                  {isVisible("authenticity") && <TableHead>Authenticity</TableHead>}
                  {isVisible("channels") && (
                    <TableHead>
                      <span className="inline-flex items-center gap-1.5">
                        Channels ({channels.length})
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button type="button" className="text-fg/35 hover:text-fg/60" aria-label="What the channel dots mean">
                              <Info className="h-3.5 w-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-56 normal-case">
                            <p className="font-semibold text-fg">One dot per sales channel</p>
                            <ul className="mt-1.5 space-y-1">
                              <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Live</li>
                              <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-warn" />Needs a push, or on sale</li>
                              <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-danger" />Error</li>
                              <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-fg/20" />Not listed</li>
                            </ul>
                          </TooltipContent>
                        </Tooltip>
                      </span>
                    </TableHead>
                  )}
                  {isVisible("price") && <TableHead className="text-right">Price</TableHead>}
                  {isVisible("created") && <TableHead className="text-right">Created</TableHead>}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <ProductRow
                    key={product._id}
                    product={product}
                    channels={channels}
                    listings={listingsByProduct.get(product._id) ?? []}
                    isVisible={isVisible}
                    columnCount={columnCount}
                    expanded={expandedIds.has(product._id)}
                    onToggleExpand={() => toggleExpanded(product._id)}
                    onOpenChannel={(platform) => handleOpenChannel(product, platform)}
                    onListChannel={(platform) => handleListChannel(product, platform)}
                    columnWidth={productColWidth ?? undefined}
                    onColumnResize={setProductColWidth}
                    onClick={() => navigate(`/products/${product.slug}/edit`)}
                    onEdit={() => navigate(`/products/${product.slug}/edit`)}
                    onDelete={() => setDeleteTarget(product)}
                    onTogglePublish={(published) =>
                      publishMutation.mutate({ id: product._id, published })
                    }
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={limit}
          perPageOptions={view === "grid" ? PER_PAGE_OPTIONS_GRID : undefined}
          onLimitChange={setLimit}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
      >
        {deleteTarget && (
          <ModalContent className="max-w-sm">
            <ModalHeader>
              <div className={`mb-1 flex h-11 w-11 items-center justify-center rounded-full ${isDeleteTargetListed ? "bg-warn/10" : "bg-danger/10"}`}>
                <AlertTriangle className={`h-5 w-5 ${isDeleteTargetListed ? "text-warn" : "text-danger"}`} />
              </div>
              <ModalTitle>{isDeleteTargetListed ? "Cannot delete product" : "Delete product?"}</ModalTitle>
              <ModalDescription>
                {isDeleteTargetListed ? (
                  <>
                    <span className="font-medium text-fg">{deleteTarget.title}</span>{" "}
                    has a marketplace listing. Remove the listing first, then delete the product.
                  </>
                ) : (
                  <>
                    <span className="font-medium text-fg">{deleteTarget.title}</span>{" "}
                    will be permanently deleted. This action cannot be undone.
                  </>
                )}
              </ModalDescription>
            </ModalHeader>
            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="flex-1"
                disabled={deleteMutation.isPending}
                onClick={() => setDeleteTarget(null)}
              >
                {isDeleteTargetListed ? "Close" : "Cancel"}
              </Button>
              {!isDeleteTargetListed && (
                <Button
                  type="button"
                  variant="danger"
                  size="md"
                  className="flex-1 gap-2"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(deleteTarget._id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deleteMutation.isPending ? "Deleting…" : "Delete"}
                </Button>
              )}
            </ModalFooter>
          </ModalContent>
        )}
      </Modal>
    </div>
  );
}

const SKEL_WIDTHS = [140, 180, 120, 160, 200, 130, 170, 150];

function ProductsLoadingSkeleton() {
  return (
    <div className="divide-y divide-border">
      {SKEL_WIDTHS.map((w, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-xs bg-bg-2" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 animate-pulse rounded-xs bg-bg-2" style={{ width: w }} />
            <div className="h-3 w-20 animate-pulse rounded-xs bg-bg-2" />
          </div>
          <div className="h-5 w-14 animate-pulse rounded-xs bg-bg-2" />
          <div className="h-5 w-16 animate-pulse rounded-xs bg-bg-2" />
          <div className="h-5 w-20 animate-pulse rounded-xs bg-bg-2" />
          <div className="h-5 w-16 animate-pulse rounded-xs bg-bg-2" />
          <div className="h-7 w-7 animate-pulse rounded-xs bg-bg-2" />
        </div>
      ))}
    </div>
  );
}

function ProductsEmptyState({ search, filtered, onNew }: { search: string; filtered: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-xs border border-border bg-bg-2">
        <Package className="h-8 w-8 text-fg/30" />
      </div>
      <div>
        <p className="font-medium text-fg">
          {filtered ? "No products found" : "No products yet"}
        </p>
        <p className="mt-1 text-sm text-fg/50">
          {search
            ? `No results for "${search}" — try a different term or vehicle`
            : filtered
              ? "No products fit this vehicle — try a different make, model or years"
              : "Create your first product to get started"}
        </p>
      </div>
      {!filtered && (
        <Can permission={PERMISSIONS.products.create}>
          <Button variant="primary" size="sm" className="mt-1 gap-1.5" onClick={onNew}>
            <Plus className="h-3.5 w-3.5" />
            New Product
          </Button>
        </Can>
      )}
    </div>
  );
}
