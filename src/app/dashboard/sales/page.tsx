"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { CheckCircle, Clock, Package } from "lucide-react";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Spinner } from "~/components/ui/spinner";
import { useToast } from "~/hooks/use-toast";
import { formatCurrency, formatRelativeTime } from "~/lib/utils";
import { api } from "~/trpc/react";

export default function SalesPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const salesQuery = api.sale.getMine.useQuery();

  const completeMutation = api.sale.markCompleted.useMutation({
    onSuccess: async () => {
      toast({
        title: "Purchase completed",
        description: "The sale has been marked as completed.",
      });
      await salesQuery.refetch();
    },
    onError: (error) => {
      toast({
        title: "Could not update sale",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const isFarmer = session?.user.role === "FARMER";

  if (salesQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (salesQuery.error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not load sales: {salesQuery.error.message}
      </p>
    );
  }

  const sales = salesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{isFarmer ? "My Sales" : "My Purchases"}</h1>
        <p className="text-muted-foreground">
          {isFarmer
            ? "Track accepted bids and completed sales from your listings."
            : "Track purchases made from accepted bids."}
        </p>
      </div>

      {sales.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
            <p className="text-muted-foreground">No sales yet.</p>
            <Button asChild className="mt-4">
              <Link href={isFarmer ? "/dashboard/listings" : "/dashboard/browse"}>
                {isFarmer ? "View my listings" : "Browse crops"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sales.map((sale) => {
            const district = sale.listing.district;
            const stateName = district?.state.name ?? sale.listing.state?.name;
            const counterparty = isFarmer ? sale.buyer : sale.farmer;

            return (
              <Card key={sale.id}>
                <CardContent className="flex flex-col gap-5 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <Link
                      href={
                        isFarmer
                          ? "/dashboard/listings"
                          : `/dashboard/browse/${sale.listing.id}`
                      }
                      className="text-lg font-semibold hover:text-primary"
                    >
                      {sale.cropName}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {isFarmer ? "Buyer" : "Farmer"}:{" "}
                      <Link
                        href={`/dashboard/messages?user=${counterparty.id}`}
                        className="hover:text-primary"
                      >
                        {counterparty.name ?? "AgroPulse member"}
                      </Link>
                    </p>
                    {(district?.name ?? stateName) && (
                      <p className="text-sm text-muted-foreground">
                        {[district?.name, stateName].filter(Boolean).join(", ")}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Created {formatRelativeTime(sale.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <div>
                      <p className="text-xs text-muted-foreground">Quantity</p>
                      <p className="font-medium">
                        {sale.quantity} {sale.unit}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Price / {sale.unit}</p>
                      <p className="font-medium">{formatCurrency(sale.unitPrice)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="font-semibold">{formatCurrency(sale.totalAmount)}</p>
                    </div>
                    <div className="flex flex-col items-start gap-2">
                      <Badge variant={sale.status === "COMPLETED" ? "success" : "secondary"}>
                        {sale.status === "COMPLETED" ? (
                          <CheckCircle className="mr-1 h-3.5 w-3.5" />
                        ) : (
                          <Clock className="mr-1 h-3.5 w-3.5" />
                        )}
                        {sale.status === "COMPLETED" ? "Completed" : "Confirmed"}
                      </Badge>
                      {!isFarmer && sale.status === "CONFIRMED" && (
                        <Button
                          size="sm"
                          onClick={() => completeMutation.mutate({ saleId: sale.id })}
                          disabled={completeMutation.isPending}
                        >
                          Mark received
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
