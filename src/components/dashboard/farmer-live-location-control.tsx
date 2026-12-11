"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { api } from "~/trpc/react";

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 15_000,
  timeout: 15_000,
};

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred";
}

export function FarmerLiveLocationControl() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const watchId = useRef<number | null>(null);
  const utils = api.useUtils();

  const {
    data: sharing,
    error: sharingError,
    isLoading,
    refetch,
  } = api.location.getMyLiveLocationSharing.useQuery(undefined, {
    refetchInterval: 30_000,
  });
  const enableSharing = api.location.enableLiveLocationSharing.useMutation();
  const updateLocation = api.location.updateMyLiveLocation.useMutation({
    onError: (error) =>
      setErrorMessage(`Location update failed: ${error.message}`),
  });
  const disableSharing = api.location.disableLiveLocationSharing.useMutation();

  useEffect(() => {
    if (!sharing?.enabled || !navigator.geolocation) return;

    let lastSentAt = 0;
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        if (Date.now() - lastSentAt < 25_000) return;
        lastSentAt = Date.now();
        updateLocation.mutate({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        setErrorMessage(`Could not read your live location: ${error.message}`);
      },
      GEOLOCATION_OPTIONS,
    );

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    };
  }, [sharing?.enabled, updateLocation.mutate]);

  const startSharing = async () => {
    setErrorMessage(null);

    if (!navigator.geolocation) {
      setErrorMessage("This browser does not support live location sharing.");
      return;
    }

    let enabledOnServer = false;
    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            GEOLOCATION_OPTIONS,
          ),
      );

      await enableSharing.mutateAsync();
      enabledOnServer = true;
      await updateLocation.mutateAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      await utils.location.getMyLiveLocationSharing.invalidate();
    } catch (error) {
      if (enabledOnServer) {
        try {
          await disableSharing.mutateAsync();
          await utils.location.getMyLiveLocationSharing.invalidate();
        } catch (disableError) {
          setErrorMessage(
            `Could not start sharing: ${getErrorMessage(error)}. Sharing could not be turned off automatically: ${getErrorMessage(disableError)}.`,
          );
          return;
        }
      }

      setErrorMessage(`Could not start sharing: ${getErrorMessage(error)}`);
    }
  };

  const stopSharing = async () => {
    setErrorMessage(null);
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    try {
      await disableSharing.mutateAsync();
      await utils.location.getMyLiveLocationSharing.invalidate();
    } catch (error) {
      setErrorMessage(`Could not stop sharing: ${getErrorMessage(error)}`);
      await utils.location.getMyLiveLocationSharing.invalidate();
    }
  };

  const isPending =
    enableSharing.isPending ||
    updateLocation.isPending ||
    disableSharing.isPending;

  return (
    <Card className="border-primary/20 mb-6">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="text-primary h-4 w-4" />
            Live location sharing
          </CardTitle>
          <CardDescription className="mt-1">
            Buyers see your town or district before you accept a bid. Your exact
            location is shared only with a buyer whose bid you accept.
          </CardDescription>
        </div>
        <Button
          type="button"
          size="sm"
          variant={sharing?.enabled ? "outline" : "default"}
          disabled={isLoading || isPending || !sharing}
          onClick={() =>
            void (sharing?.enabled ? stopSharing() : startSharing())
          }
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {sharing?.enabled ? "Stop sharing" : "Share my location"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {sharingError && (
          <div
            className="text-destructive flex items-center gap-3"
            role="alert"
          >
            <span>Could not load sharing status: {sharingError.message}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        )}
        {sharing?.enabled && (
          <p aria-live="polite" className="text-muted-foreground">
            {sharing.isLive && sharing.updatedAt
              ? `Sharing is on. Last location update: ${sharing.updatedAt.toLocaleTimeString()}.`
              : "Sharing is on; waiting for a fresh location update."}
          </p>
        )}
        {errorMessage && (
          <p className="text-destructive" role="alert">
            {errorMessage}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
