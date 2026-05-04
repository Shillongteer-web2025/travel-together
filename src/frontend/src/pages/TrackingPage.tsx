import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { LocationUpdate, PublicTripTracking } from "../backend.d";
import { TrackingError, TripStatus } from "../backend.d";
import { useActor } from "../hooks/useActor";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatCoord(val: number, decimals = 6): string {
  return val.toFixed(decimals);
}

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  const d = new Date(ms);
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getStatusLabel(status: TripStatus): string {
  switch (status) {
    case TripStatus.Started:
      return "Live — Trip In Progress";
    case TripStatus.NotStarted:
      return "Waiting to Start";
    case TripStatus.Ended:
      return "Trip Ended";
    case TripStatus.Cancelled:
      return "Trip Cancelled";
  }
}

function isTerminal(status: TripStatus): boolean {
  return status === TripStatus.Ended || status === TripStatus.Cancelled;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function LiveBadge({ status }: { status: TripStatus }) {
  if (status === TripStatus.Started) {
    return (
      <span
        className="badge-status-active animate-location-pulse"
        data-ocid="tracking.live_badge"
      >
        <span className="w-2 h-2 rounded-full bg-primary-foreground inline-block" />
        {getStatusLabel(status)}
      </span>
    );
  }
  if (status === TripStatus.NotStarted) {
    return (
      <Badge
        variant="secondary"
        className="text-sm px-3 py-1"
        data-ocid="tracking.status_badge"
      >
        {getStatusLabel(status)}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="text-sm px-3 py-1 text-muted-foreground"
      data-ocid="tracking.status_badge"
    >
      {getStatusLabel(status)}
    </Badge>
  );
}

function CoordPanel({ loc }: { loc: LocationUpdate }) {
  return (
    <div
      className="location-grid-bg rounded-xl border border-border p-6 flex flex-col items-center gap-4"
      data-ocid="tracking.coords_panel"
    >
      {/* Pulsing pin */}
      <div className="relative flex items-center justify-center">
        <span className="absolute w-12 h-12 rounded-full bg-primary/20 animate-ping" />
        <span className="relative w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-md">
          <MapPin className="w-4 h-4 text-primary-foreground" />
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
        <div className="bg-card/80 rounded-lg p-3 text-center border border-border">
          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-widest">
            Latitude
          </p>
          <p className="coords-display text-lg font-semibold text-foreground">
            {formatCoord(loc.lat)}
          </p>
        </div>
        <div className="bg-card/80 rounded-lg p-3 text-center border border-border">
          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-widest">
            Longitude
          </p>
          <p className="coords-display text-lg font-semibold text-foreground">
            {formatCoord(loc.lon)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Navigation className="w-3.5 h-3.5 text-accent" />
        <span className="font-medium text-foreground">
          {loc.distanceFromStart.toFixed(1)} km
        </span>
        <span>from start</span>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock className="w-3 h-3" />
        <span className="coords-display">{formatTimestamp(loc.timestamp)}</span>
      </div>
    </div>
  );
}

function NoLocationPanel() {
  return (
    <div
      className="location-grid-bg rounded-xl border border-border p-8 flex flex-col items-center gap-3 text-center"
      data-ocid="tracking.no_location_panel"
    >
      <MapPin className="w-8 h-8 text-muted-foreground opacity-40" />
      <p className="text-sm text-muted-foreground">
        Location update not yet available.
      </p>
      <p className="text-xs text-muted-foreground/60">
        Refreshes automatically every 60 seconds.
      </p>
    </div>
  );
}

function ExpiredPanel({ status }: { status: TripStatus }) {
  const isCancelled = status === TripStatus.Cancelled;
  return (
    <div
      className="rounded-xl border border-border bg-muted/40 p-8 flex flex-col items-center gap-4 text-center"
      data-ocid="tracking.expired_panel"
    >
      <AlertTriangle className="w-10 h-10 text-muted-foreground opacity-50" />
      <h3 className="text-lg font-semibold text-foreground">
        {isCancelled ? "Trip was cancelled" : "Tracking link expired"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        {isCancelled
          ? "This trip was cancelled by the owner. No live tracking is available."
          : "The trip has ended and this tracking link is no longer active."}
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function TrackingPage() {
  const { token } = useParams<{ token: string }>();
  const { actor, isFetching: actorLoading } = useActor();

  const [data, setData] = useState<PublicTripTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(60);

  const fetchTracking = useCallback(async () => {
    if (!actor || !token) return;
    try {
      const result = await actor.getPublicTracking(token);
      if (result.__kind__ === "ok") {
        setData(result.ok);
        setError(null);
      } else {
        const errKey = result.err as TrackingError;
        if (
          errKey === TrackingError.tokenNotFound ||
          errKey === TrackingError.tokenRevoked
        ) {
          setError("This tracking link is invalid or has been revoked.");
        } else if (errKey === TrackingError.tripNotFound) {
          setError("Trip not found.");
        } else {
          setError("Unable to load tracking data.");
        }
      }
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
      setCountdown(60);
    }
  }, [actor, token]);

  // Initial load
  useEffect(() => {
    if (!actorLoading && actor) {
      fetchTracking();
    }
  }, [actor, actorLoading, fetchTracking]);

  // Auto-refresh every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      if (actor && !loading) fetchTracking();
    }, 60_000);
    return () => clearInterval(interval);
  }, [actor, loading, fetchTracking]);

  // Countdown ticker
  useEffect(() => {
    const tick = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1_000);
    return () => clearInterval(tick);
  }, []);

  // ── Render states ───────────────────────────────────────────────────────────

  if (loading || actorLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg space-y-4">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center p-4"
        data-ocid="tracking.error_state"
      >
        <Card className="w-full max-w-md p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
          <h2 className="text-xl font-semibold text-foreground">
            Link unavailable
          </h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <p className="text-xs text-muted-foreground/60 pt-2">
            Powered by{" "}
            <a
              href="https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=travel-together"
              className="underline underline-offset-2 hover:text-foreground transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              Travel Together
            </a>
          </p>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const terminal = isTerminal(data.status);

  return (
    <div
      className="min-h-screen bg-background flex flex-col"
      data-ocid="tracking.page"
    >
      {/* Header */}
      <header className="bg-card border-b shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold text-foreground text-lg">
              Travel Together
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wifi className="w-3.5 h-3.5" />
            <span>Live Tracking</span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-8 space-y-6">
        {/* Trip Route Card */}
        <Card className="p-6 space-y-4" data-ocid="tracking.route_card">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-widest">
                Trip Route
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl font-display font-bold text-foreground">
                  {data.origin}
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="text-xl font-display font-bold text-foreground">
                  {data.destination}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Traveler:{" "}
                <span className="font-medium text-foreground">
                  {data.ownerName}
                </span>
              </p>
            </div>
            <LiveBadge status={data.status} />
          </div>

          {data.startedAt && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-3">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Started:{" "}
                <span className="coords-display">
                  {formatTimestamp(data.startedAt)}
                </span>
              </span>
            </div>
          )}
          {data.endedAt && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Ended:{" "}
                <span className="coords-display">
                  {formatTimestamp(data.endedAt)}
                </span>
              </span>
            </div>
          )}
        </Card>

        {/* Location Section */}
        <section data-ocid="tracking.location_section">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-foreground uppercase tracking-wide">
              {terminal ? "Last Known Location" : "Current Location"}
            </p>
            {!terminal && (
              <div
                className="flex items-center gap-2 text-xs text-muted-foreground"
                data-ocid="tracking.refresh_indicator"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refreshes in {countdown}s</span>
              </div>
            )}
          </div>

          {terminal ? (
            <ExpiredPanel status={data.status} />
          ) : data.latestLocation ? (
            <CoordPanel loc={data.latestLocation} />
          ) : (
            <NoLocationPanel />
          )}
        </section>

        {/* Distance Summary */}
        {data.locationHistory.length > 0 && (
          <Card className="p-4" data-ocid="tracking.distance_card">
            <p className="text-xs text-muted-foreground uppercase tracking-widest mb-3">
              Journey Summary
            </p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-lg font-bold text-foreground font-display">
                  {data.locationHistory.length}
                </p>
                <p className="text-xs text-muted-foreground">Updates</p>
              </div>
              <div>
                <p className="text-lg font-bold text-foreground font-display">
                  {data.latestLocation
                    ? `${data.latestLocation.distanceFromStart.toFixed(1)}`
                    : "—"}
                </p>
                <p className="text-xs text-muted-foreground">KM Covered</p>
              </div>
              <div>
                <p className="text-lg font-bold text-foreground font-display">
                  {data.locationHistory.length > 0
                    ? `${data.locationHistory[data.locationHistory.length - 1].distanceFromStart.toFixed(1)}`
                    : "—"}
                </p>
                <p className="text-xs text-muted-foreground">Total KM</p>
              </div>
            </div>
          </Card>
        )}

        {/* Manual refresh button for active trips */}
        {!terminal && (
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchTracking();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-border bg-card text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-smooth"
            data-ocid="tracking.refresh_button"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Now
          </button>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-muted/40 border-t py-5 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "travel-together")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground transition-colors"
          >
            Powered by Travel Together
          </a>{" "}
          · Built with love using caffeine.ai
        </p>
      </footer>
    </div>
  );
}
