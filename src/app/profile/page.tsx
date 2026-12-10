import { redirect } from "next/navigation";

import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { auth } from "~/server/auth";
import { api } from "~/trpc/server";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await api.farmer.getMyProfile();

  if (!user) redirect("/login");
  const profile = user.farmerProfile;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Farmer profile</h1>
        <p className="text-muted-foreground">
          Your information and crop listings from AgroPulse.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{user.name ?? "Farmer"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <ProfileField label="Phone" value={profile?.phone ?? user.phone} />
          <ProfileField label="Village" value={profile?.village} />
          <ProfileField label="District" value={profile?.district.name} />
          <ProfileField label="State" value={profile?.state.name} />
          <ProfileField
            label="Farm size"
            value={
              profile?.farmSizeAcres ? `${profile.farmSizeAcres} acres` : null
            }
          />
          <div>
            <p className="text-muted-foreground text-sm">Primary crops</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {profile?.primaryCrops.length ? (
                profile.primaryCrops.map((crop) => (
                  <Badge key={crop} variant="secondary">
                    {crop}
                  </Badge>
                ))
              ) : (
                <span className="text-sm">Not provided</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Crop listings</h2>
        {user.cropListings.length ? (
          user.cropListings.map((listing) => (
            <Card key={listing.id}>
              <CardContent className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{listing.cropName}</p>
                  <p className="text-muted-foreground text-sm">
                    {listing.quantity} {listing.unit} · ₹{listing.expectedPrice}{" "}
                    per {listing.unit}
                  </p>
                </div>
                <Badge
                  variant={
                    listing.status === "ACTIVE" ? "default" : "secondary"
                  }
                >
                  {listing.status}
                </Badge>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-muted-foreground text-sm">No crop listings yet.</p>
        )}
      </section>
    </main>
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div>
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="font-medium">{value?.trim() ? value : "Not provided"}</p>
    </div>
  );
}
