import { notFound } from "next/navigation";

import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { api } from "~/trpc/server";

export default async function FarmerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const farmer = await api.farmer.getPublicProfile({ id });

  if (!farmer) notFound();

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>{farmer.name ?? "Farmer"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>
            {[
              farmer.farmerProfile?.district.name ?? farmer.city,
              farmer.farmerProfile?.state.name ?? farmer.state,
            ]
              .filter(Boolean)
              .join(", ") || "Location not provided"}
          </p>
          <p className="text-muted-foreground text-sm">
            Trust rating: {farmer.avgRating.toFixed(1)} / 5 (
            {farmer.totalRatings} ratings)
          </p>
          <p className="text-muted-foreground text-sm">
            Trust score: {farmer.trustScore.toFixed(0)}
          </p>
        </CardContent>
      </Card>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Active listings</h2>
        {farmer.cropListings.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {farmer.cropListings.map((listing) => (
              <Card key={listing.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <CardTitle>{listing.cropName}</CardTitle>
                  <Badge variant="outline">{listing.category}</Badge>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p>
                    {listing.quantity} {listing.unit}
                  </p>
                  <p className="font-semibold">
                    ₹{listing.expectedPrice} per {listing.unit}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    Quality: {listing.qualityGrade ?? "Not specified"}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {[listing.district?.name, listing.state?.name]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No active listings at this time.
          </p>
        )}
      </section>
    </main>
  );
}
