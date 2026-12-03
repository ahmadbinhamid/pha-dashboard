import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { FilterGroup } from "@/components/shared/FilterGroup";
import { Button } from "@/components/ui/Button";
import { Can } from "@/components/auth/Can";
import { PERMISSIONS } from "@/config/permissions";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { FieldDensityProvider } from "@/components/ui/FieldDensity";
import { Switch } from "@/components/ui/Switch";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/Table";
import { StickyTableHead, StickyTableCell } from "@/components/ui/StickyTableColumn";
import { PageHeader } from "@/components/shared/PageHeader";
import { CustomerAccountBadge } from "@/components/customers/CustomerAccountBadge";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";
import { CustomerDeleteModal } from "@/components/customers/CustomerDeleteModal";
import { CustomerStatCards } from "@/components/customers/CustomerStatCards";
import { CustomersEmptyState } from "@/components/customers/CustomersEmptyState";
import { CustomersTableSkeleton } from "@/components/customers/CustomersTableSkeleton";
import { getCustomers } from "@/lib/api/customers";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import type { Customer } from "@/types/customer";
import { Plus, Pencil, Trash2, Search } from "lucide-react";

export default function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = parseInt(searchParams.get("limit") ?? String(DEFAULT_PAGE_SIZE), 10);
  const search = searchParams.get("search") ?? "";
  const showStorefront = searchParams.get("storefront") === "1";

  const [inputValue, setInputValue] = useState(search);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const setPage = (p: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(p));
      return next;
    }, { replace: true });
  };

  const setShowStorefront = (on: boolean) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (on) next.set("storefront", "1");
      else next.delete("storefront");
      next.set("page", "1");
      return next;
    }, { replace: true });
  };

  const setLimit = (l: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("limit", String(l));
      next.set("page", "1");
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const current = prev.get("search") ?? "";
        if (inputValue === current) return prev;
        const next = new URLSearchParams(prev);
        if (inputValue) next.set("search", inputValue);
        else next.delete("search");
        next.set("page", "1");
        return next;
      }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, setSearchParams]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["customers", { page, search, limit, showStorefront }],
    queryFn: () => getCustomers({ page, search, limit, include_storefront: showStorefront }),
  });

  const customers: Customer[] = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = data?.data?.totalPages ?? 1;

  const openCreate = () => {
    setEditingCustomer(null);
    setFormOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description={total > 0 ? `${total} customer${total !== 1 ? "s" : ""} on file` : "Manage your customer records"}
      >
        <Can permission={PERMISSIONS.customers.create}>
          <Button variant="primary" size="md" className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Customer
          </Button>
        </Can>
      </PageHeader>

      <CustomerStatCards />

      <Card>
        <div className="flex items-center gap-2 border-b border-border px-5 py-4 sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none text-fg/40" />
            <Input
              placeholder="Search name, business, email, phone…"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-3">
            {isFetching && !isLoading && <span className="text-xs text-fg/40 max-sm:hidden">Updating…</span>}
            <FilterGroup
              activeCount={showStorefront ? 1 : 0}
              onClear={() => setShowStorefront(false)}
              filters={[
                {
                  id: "storefront",
                  label: "Accounts",
                  control: (
                    <FieldDensityProvider density="compact">
                      <Switch
                        checked={showStorefront}
                        onCheckedChange={setShowStorefront}
                        label="Storefront customers"
                        className="sm:w-60"
                      />
                    </FieldDensityProvider>
                  ),
                },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <CustomersTableSkeleton />
        ) : customers.length === 0 ? (
          <CustomersEmptyState search={search} onNew={openCreate} />
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-200">
              <TableHeader>
                <TableRow>
                  <StickyTableHead size={52}>
                    Name
                  </StickyTableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow
                    key={customer._id}
                    className="group cursor-pointer"
                    onClick={() => navigate(`/customers/${customer._id}`)}
                  >
                    <StickyTableCell size={52}>
                      <div className="truncate font-medium text-fg">{customer.name}</div>
                      <div className="truncate text-xs text-fg/50">
                        {[customer.business?.name, customer.email].filter(Boolean).join(" · ") || "—"}
                      </div>
                    </StickyTableCell>
                    <TableCell className="text-fg/60">{customer.phone || "—"}</TableCell>
                    <TableCell className="text-right text-fg/60">{customer.orders_count}</TableCell>
                    <TableCell className="text-right text-fg/60">
                      {customer.outstanding_invoices_count > 0 ? (
                        <span className="font-medium text-danger">{customer.outstanding_invoices_count}</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <CustomerAccountBadge hasOnlineAccount={customer.has_online_account} source={customer.source} />
                        {customer.marketing_opt_in ? <Badge variant="ok">Subscribed</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-fg/60">
                      {new Date(customer.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Can permission={PERMISSIONS.customers.update}>
                          <Button variant="ghost" size="icon" onClick={() => openEdit(customer)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </Can>
                        <Can permission={PERMISSIONS.customers.delete}>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(customer)}>
                            <Trash2 className="h-3.5 w-3.5 text-danger" />
                          </Button>
                        </Can>
                      </div>
                    </TableCell>
                  </TableRow>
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
          onLimitChange={setLimit}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      </Card>

      <CustomerFormModal open={formOpen} onOpenChange={setFormOpen} customer={editingCustomer} />
      <CustomerDeleteModal customer={deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }} />
    </div>
  );
}
