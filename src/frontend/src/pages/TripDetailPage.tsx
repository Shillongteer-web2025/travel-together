import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  Utensils,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  type LocationUpdate,
  type TrackingToken,
  TripStatus,
} from "../backend.d";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { formatDate, paymentLabel, vehicleLabel } from "../lib/utils";

// ─── helpers ────────────────────────────────────────────────────────────────

function formatTimestamp(ts: bigint): string {
  return new Date(Number(ts / 1_000_000n)).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function statusMeta(status: TripStatus) {
  switch (status) {
    case TripStatus.Started:
      return {
        label: "Trip Started",
        cls: "badge-status-active animate-location-pulse",
        icon: <Navigation className="w-3.5 h-3.5" />,
      };
    case TripStatus.Ended:
      return {
        label: "Trip Ended",
        cls: "badge-status-inactive",
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      };
    case TripStatus.Cancelled:
      return {
        label: "Cancelled",
        cls: "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold bg-destructive/10 text-destructive",
        icon: <XCircle className="w-3.5 h-3.5" />,
      };
    default:
      return {
        label: "Not Started",
        cls: "badge-status-inactive",
        icon: <Clock className="w-3.5 h-3.5" />,
      };
  }
}

// ─── sub-components ─────────────────────────────────────────────────────────

function TripStatusBadge({ status }: { status: TripStatus }) {
  const { label, cls, icon } = statusMeta(status);
  return (
    <span className={cls} data-ocid="tripdetail.status_badge">
      {icon}
      {label}
    </span>
  );
}

function LiveLocationPanel({
  tripId,
  isOwner,
  actor,
}: {
  tripId: bigint;
  isOwner: boolean;
  actor: NonNullable<ReturnType<typeof useActor>["actor"]>;
}) {
  const qc = useQueryClient();
  const [updating, setUpdating] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: locations = [] } = useQuery<LocationUpdate[]>({
    queryKey: ["tripLocations", tripId.toString()],
    queryFn: () => actor.getTripLocations(tripId),
    refetchInterval: false,
  });

  const latest = locations[locations.length - 1];

  // auto-poll every 15 minutes
  useEffect(() => {
    intervalRef.current = setInterval(
      () => {
        qc.invalidateQueries({
          queryKey: ["tripLocations", tripId.toString()],
        });
      },
      15 * 60 * 1000,
    );
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [tripId, qc]);

  const handleUpdateNow = useCallback(async () => {
    if (!isOwner) return;
    setUpdating(true);
    try {
      const pos = await new Promise<GeolocationPosition>((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 10000 }),
      );
      const result = await actor.updateTripLocation(
        tripId,
        pos.coords.latitude,
        pos.coords.longitude,
      );
      if (result.__kind__ === "ok") {
        qc.invalidateQueries({
          queryKey: ["tripLocations", tripId.toString()],
        });
        toast.success("Location updated!");
      } else {
        toast.error("Failed to update location");
      }
    } catch {
      toast.error("Could not get GPS location. Please allow location access.");
    } finally {
      setUpdating(false);
    }
  }, [actor, isOwner, tripId, qc]);

  return (
    <Card
      className="mb-6 overflow-hidden border-primary/20"
      data-ocid="tripdetail.location.panel"
    >
      <CardHeader className="location-grid-bg pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Navigation className="w-4 h-4 text-primary animate-location-pulse" />
          Live Location
          <span className="ml-auto text-xs font-normal text-muted-foreground">
            Auto-updates every 15 min
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {latest ? (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Latitude</p>
              <p className="coords-display font-semibold text-foreground">
                {latest.lat.toFixed(5)}°
              </p>
            </div>
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Longitude</p>
              <p className="coords-display font-semibold text-foreground">
                {latest.lon.toFixed(5)}°
              </p>
            </div>
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Distance</p>
              <p className="coords-display font-semibold text-foreground">
                {latest.distanceFromStart.toFixed(1)} km
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-2">
            No location data yet. Click "Update Location Now" to share your
            position.
          </p>
        )}

        {latest && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Last update: {formatTimestamp(latest.timestamp)}
          </p>
        )}

        {isOwner && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleUpdateNow}
            disabled={updating}
            className="w-full btn-update-location"
            data-ocid="tripdetail.location.update_button"
          >
            {updating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Getting GPS…
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Update Location Now
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function EmergencyContactPanel({
  tripId,
  actor,
}: {
  tripId: bigint;
  actor: NonNullable<ReturnType<typeof useActor>["actor"]>;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [generating, setGenerating] = useState(false);

  const { data: tokens = [] } = useQuery<TrackingToken[]>({
    queryKey: ["trackingTokens", tripId.toString()],
    queryFn: () => actor.getTripTrackingTokens(tripId),
  });

  const activeTokens = tokens.filter((t) => t.active);

  const handleGenerate = async () => {
    if (!name.trim() || !email.trim()) {
      toast.error("Enter contact name and email");
      return;
    }
    setGenerating(true);
    try {
      const result = await actor.generateTrackingLink(
        tripId,
        name.trim(),
        email.trim(),
      );
      if (result.__kind__ === "ok") {
        qc.invalidateQueries({
          queryKey: ["trackingTokens", tripId.toString()],
        });
        toast.success("Tracking link generated!");
        setName("");
        setEmail("");
      } else {
        toast.error("Failed to generate link");
      }
    } catch {
      toast.error("Error generating link");
    } finally {
      setGenerating(false);
    }
  };

  const revokeToken = async (token: string) => {
    try {
      await actor.revokeTrackingLink(token);
      qc.invalidateQueries({ queryKey: ["trackingTokens", tripId.toString()] });
      toast.success("Link revoked");
    } catch {
      toast.error("Failed to revoke link");
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/track/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Tracking link copied!");
  };

  return (
    <Card
      className="mb-6 border-accent/20"
      data-ocid="tripdetail.emergency.panel"
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-accent" />
          Emergency Contact Sharing
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Generate shareable tracking links for trusted contacts. Links expire
          automatically when the trip ends.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ec-name" className="text-xs">
              Contact Name
            </Label>
            <Input
              id="ec-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mom, Brother"
              data-ocid="tripdetail.emergency.name_input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ec-email" className="text-xs">
              Contact Email
            </Label>
            <Input
              id="ec-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@email.com"
              data-ocid="tripdetail.emergency.email_input"
            />
          </div>
        </div>
        <Button
          onClick={handleGenerate}
          disabled={generating}
          size="sm"
          data-ocid="tripdetail.emergency.generate_button"
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Link2 className="w-4 h-4 mr-2" />
              Generate Tracking Link
            </>
          )}
        </Button>

        {activeTokens.length > 0 && (
          <>
            <Separator />
            <p className="text-xs font-medium text-muted-foreground">
              Active Links ({activeTokens.length})
            </p>
            <div className="space-y-2">
              {activeTokens.map((t, i) => (
                <div
                  key={t.token}
                  className="flex items-center justify-between gap-2 bg-muted/50 rounded-lg px-3 py-2"
                  data-ocid={`tripdetail.emergency.token.${i + 1}`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {t.contactName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {t.contactEmail}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8"
                      onClick={() => copyLink(t.token)}
                      data-ocid={`tripdetail.emergency.copy_button.${i + 1}`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 text-destructive hover:text-destructive"
                      onClick={() => revokeToken(t.token)}
                      data-ocid={`tripdetail.emergency.revoke_button.${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTokens.length === 0 && (
          <div
            className="text-center py-3 text-sm text-muted-foreground"
            data-ocid="tripdetail.emergency.empty_state"
          >
            <AlertTriangle className="w-5 h-5 mx-auto mb-1 opacity-50" />
            No active links yet. Generate one above.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { actor } = useActor();
  const qc = useQueryClient();
  const [joinMsg, setJoinMsg] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);

  const tripId = BigInt(id || "0");

  const { data: trip, isLoading } = useQuery({
    queryKey: ["trip", id],
    queryFn: () => actor!.getTrip(tripId),
    enabled: !!actor && !!id,
  });

  const { data: food } = useQuery({
    queryKey: ["food", trip?.origin, trip?.destination],
    queryFn: () =>
      actor!.getRouteSuggestions(`${trip!.origin}-${trip!.destination}`),
    enabled: !!actor && !!trip,
  });

  const { data: ownerProfile } = useQuery({
    queryKey: ["profile", trip?.owner?.toString()],
    queryFn: () => actor!.getProfile(trip!.owner),
    enabled: !!actor && !!trip,
  });

  const joinMutation = useMutation({
    mutationFn: () => actor!.requestTrip(tripId, joinMsg),
    onSuccess: () => {
      toast.success("Join request sent!");
      qc.invalidateQueries({ queryKey: ["trip", id] });
      setJoinMsg("");
    },
    onError: (e: Error) => toast.error(`Failed: ${e.message}`),
  });

  const handleTripAction = async (action: "start" | "end" | "cancel") => {
    if (!actor) return;
    setActionPending(action);
    try {
      const result =
        action === "start"
          ? await actor.startTrip(tripId)
          : action === "end"
            ? await actor.endTrip(tripId)
            : await actor.cancelTrip(tripId);

      if (result.__kind__ === "ok") {
        const labels = {
          start: "Trip started!",
          end: "Trip ended.",
          cancel: "Trip cancelled.",
        };
        toast.success(labels[action]);
        qc.invalidateQueries({ queryKey: ["trip", id] });
      } else {
        toast.error(`Action failed: ${result.err}`);
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setActionPending(null);
    }
  };

  const shareText = trip
    ? `I am traveling from ${trip.origin} to ${trip.destination} on ${formatDate(trip.startDate)}${ownerProfile ? ` with ${ownerProfile.name}` : ""}. Vehicle: ${vehicleLabel(trip.vehicle)}. Trip ID: ${trip.id}. Track on Travel Together: ${window.location.href}`
    : "";

  if (isLoading)
    return (
      <div
        className="max-w-3xl mx-auto px-4 py-16 text-center"
        data-ocid="tripdetail.loading_state"
      >
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
      </div>
    );

  if (!trip)
    return (
      <div
        className="max-w-3xl mx-auto px-4 py-16 text-center"
        data-ocid="tripdetail.error_state"
      >
        <p>Trip not found.</p>
        <Button onClick={() => navigate("/trips")} className="mt-4">
          Browse Trips
        </Button>
      </div>
    );

  const isOwner =
    identity && trip.owner.toString() === identity.getPrincipal().toString();

  const tripStatus: TripStatus =
    (trip.status as unknown as TripStatus) ?? TripStatus.NotStarted;

  const isStarted = tripStatus === TripStatus.Started;
  const isNotStarted = tripStatus === TripStatus.NotStarted;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8" data-ocid="tripdetail.page">
      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            {trip.origin} → {trip.destination}
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            <TripStatusBadge status={tripStatus} />
            <Badge variant={trip.open ? "default" : "secondary"}>
              {trip.open ? "Open" : "Closed"}
            </Badge>
          </div>
        </div>

        <Dialog open={shareOpen} onOpenChange={setShareOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              data-ocid="tripdetail.share.open_modal_button"
            >
              <Share2 className="w-4 h-4 mr-2" /> Share Safety Info
            </Button>
          </DialogTrigger>
          <DialogContent data-ocid="tripdetail.share.dialog">
            <DialogHeader>
              <DialogTitle>Share Safety Info</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground mb-3">
              Share your trip details with someone you trust:
            </p>
            <div className="bg-muted rounded-lg p-3 text-sm mb-3 break-words">
              {shareText}
            </div>
            <Button
              onClick={() => {
                navigator.clipboard.writeText(shareText);
                toast.success("Copied!");
              }}
              data-ocid="tripdetail.share.copy_button"
            >
              <Copy className="w-4 h-4 mr-2" /> Copy Text
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Owner trip-action buttons ── */}
      {isOwner && (
        <div
          className="flex flex-wrap gap-2 mb-6"
          data-ocid="tripdetail.owner.actions"
        >
          {isNotStarted && (
            <Button
              className="btn-start-trip"
              onClick={() => handleTripAction("start")}
              disabled={!!actionPending}
              data-ocid="tripdetail.owner.start_button"
            >
              {actionPending === "start" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4 mr-2" />
              )}
              Start Trip
            </Button>
          )}
          {isNotStarted && (
            <Button
              variant="outline"
              className="btn-cancel-trip"
              onClick={() => handleTripAction("cancel")}
              disabled={!!actionPending}
              data-ocid="tripdetail.owner.cancel_button"
            >
              {actionPending === "cancel" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 mr-2" />
              )}
              Cancel Trip
            </Button>
          )}
          {isStarted && (
            <Button
              className="btn-end-trip"
              onClick={() => handleTripAction("end")}
              disabled={!!actionPending}
              data-ocid="tripdetail.owner.end_button"
            >
              {actionPending === "end" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              End Trip
            </Button>
          )}
        </div>
      )}

      {/* ── Live Location panel (only when Started) ── */}
      {isStarted && actor && (
        <LiveLocationPanel tripId={tripId} isOwner={!!isOwner} actor={actor} />
      )}

      {/* ── Emergency Contact Sharing (owner + Started) ── */}
      {isOwner && isStarted && actor && (
        <EmergencyContactPanel tripId={tripId} actor={actor} />
      )}

      {/* ── Trip Info + Host ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trip Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              {formatDate(trip.startDate)}
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              {trip.seats.toString()} seats available
            </div>
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-primary" />
              {vehicleLabel(trip.vehicle)}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {paymentLabel(String(trip.payment))}
              </Badge>
              {trip.amount && trip.amount > 0n && (
                <span className="font-semibold text-primary">
                  ₹{trip.amount.toString()}
                </span>
              )}
            </div>
            {trip.description && (
              <p className="text-muted-foreground mt-2">{trip.description}</p>
            )}
          </CardContent>
        </Card>

        {ownerProfile && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trip Host</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <button
                type="button"
                className="flex items-center gap-3 w-full text-left cursor-pointer hover:text-primary transition-colors"
                onClick={() => navigate(`/profile/${trip.owner.toString()}`)}
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                  {ownerProfile.name?.[0] || "U"}
                </div>
                <div>
                  <p className="font-semibold">
                    {ownerProfile.name || "Anonymous"}
                  </p>
                  {ownerProfile.verified && (
                    <Badge className="text-xs bg-green-100 text-green-700">
                      Verified
                    </Badge>
                  )}
                </div>
              </button>
              {ownerProfile.bio && (
                <p className="text-muted-foreground">{ownerProfile.bio}</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Food Stops ── */}
      {food && food.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Utensils className="w-4 h-4 text-primary" />
              Food Stops on Route
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {food.map((f) => (
                <div
                  key={f.name}
                  className="shrink-0 w-44 bg-muted rounded-xl p-3"
                >
                  <div className="text-2xl mb-1">{f.icon}</div>
                  <p className="font-semibold text-sm">{f.name}</p>
                  <p className="text-xs text-muted-foreground mb-1">
                    {f.description}
                  </p>
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs">{f.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Join Request ── */}
      {!isOwner && trip.open && (
        <Card data-ocid="tripdetail.join.card">
          <CardHeader>
            <CardTitle className="text-base">Request to Join</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!identity ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Sign in to request to join this trip.
                </p>
                <Button
                  onClick={() => navigate("/login")}
                  data-ocid="tripdetail.join.login_button"
                >
                  Sign In
                </Button>
              </>
            ) : (
              <>
                <Textarea
                  value={joinMsg}
                  onChange={(e) => setJoinMsg(e.target.value)}
                  placeholder="Introduce yourself and why you'd like to join..."
                  rows={3}
                  data-ocid="tripdetail.join.textarea"
                />
                <Button
                  onClick={() => joinMutation.mutate()}
                  disabled={joinMutation.isPending}
                  data-ocid="tripdetail.join.submit_button"
                >
                  {joinMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Join Request"
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
