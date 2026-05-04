import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { PaymentPreference, VehicleType } from "../backend.d";
import { CityCombobox } from "../components/CityCombobox";
import { useAuth } from "../contexts/AuthContext";
import { useActor } from "../hooks/useActor";
import { dateToNs, timeToMinutes } from "../lib/utils";

export function PostTripPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { actor } = useActor();
  const qc = useQueryClient();

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [seats, setSeats] = useState("2");
  const [vehicle, setVehicle] = useState("");
  const [vehicleOther, setVehicleOther] = useState("");
  const [payment, setPayment] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const postTrip = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");

      const vehicleType: VehicleType =
        vehicle === "other"
          ? { __kind__: "other", other: vehicleOther }
          : ({
              __kind__: vehicle as "car" | "suv" | "van" | "bike",
              [vehicle]: null,
            } as unknown as VehicleType);

      const paymentPref = payment as unknown as PaymentPreference;

      const result = await actor.createTrip(
        origin,
        destination,
        dateToNs(startDate),
        timeToMinutes(startTime),
        BigInt(seats),
        paymentPref,
        vehicleType,
        amount ? BigInt(amount) : null,
        description,
      );
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: (id: bigint) => {
      qc.invalidateQueries({ queryKey: ["openTrips"] });
      toast.success("Trip posted successfully!");
      navigate(`/trips/${id.toString()}`);
    },
    onError: (e: Error) => toast.error(`Failed to post trip: ${e.message}`),
  });

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">
          Please sign in to post a trip.
        </p>
        <Button
          onClick={() => navigate("/login")}
          data-ocid="posttrip.login.button"
        >
          Sign In
        </Button>
      </div>
    );
  }

  const seatsNum = Number.parseInt(seats, 10);
  const seatsError =
    seats !== "" && (Number.isNaN(seatsNum) || seatsNum < 2 || seatsNum > 4)
      ? "Please enter a value between 2 and 4"
      : "";

  const isFormValid =
    !!origin &&
    !!destination &&
    !!startDate &&
    !!vehicle &&
    !!payment &&
    !seatsError &&
    seats !== "";

  return (
    <div className="max-w-2xl mx-auto px-4 py-8" data-ocid="posttrip.page">
      <h1 className="font-display text-3xl font-bold mb-6">Post a Trip</h1>
      <Card>
        <CardHeader>
          <CardTitle>Trip Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Route */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">From *</Label>
              <CityCombobox
                value={origin}
                onChange={setOrigin}
                placeholder="Origin city"
                data-ocid="posttrip.origin.select"
              />
            </div>
            <div>
              <Label className="mb-1.5 block">To *</Label>
              <CityCombobox
                value={destination}
                onChange={setDestination}
                placeholder="Destination"
                data-ocid="posttrip.destination.select"
              />
            </div>
          </div>

          {/* Date + Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Start Date *</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                data-ocid="posttrip.startdate.input"
              />
            </div>
            <div>
              <Label className="mb-1.5 block flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Departure Time *
              </Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                data-ocid="posttrip.starttime.input"
              />
            </div>
          </div>

          {/* Seats + Vehicle */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Available Seats *</Label>
              <Input
                type="number"
                min="2"
                max="4"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className={
                  seatsError
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
                data-ocid="posttrip.seats.input"
              />
              {seatsError ? (
                <p
                  className="text-xs text-destructive mt-1"
                  data-ocid="posttrip.seats.field_error"
                >
                  {seatsError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">
                  Cars typically seat 2–4 passengers
                </p>
              )}
            </div>
            <div>
              <Label className="mb-1.5 block">Vehicle Type *</Label>
              <Select value={vehicle} onValueChange={setVehicle}>
                <SelectTrigger data-ocid="posttrip.vehicle.select">
                  <SelectValue placeholder="Select vehicle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="suv">SUV</SelectItem>
                  <SelectItem value="van">Van</SelectItem>
                  <SelectItem value="bike">Bike</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {vehicle === "other" && (
            <div>
              <Label className="mb-1.5 block">Specify Vehicle</Label>
              <Input
                value={vehicleOther}
                onChange={(e) => setVehicleOther(e.target.value)}
                placeholder="e.g. Tempo Traveller"
                data-ocid="posttrip.vehicleother.input"
              />
            </div>
          )}

          {/* Payment */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Payment Option *</Label>
              <Select value={payment} onValueChange={setPayment}>
                <SelectTrigger data-ocid="posttrip.payment.select">
                  <SelectValue placeholder="Select payment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free (just company)</SelectItem>
                  <SelectItem value="fuelSplit">Fuel Split</SelectItem>
                  <SelectItem value="fixedContribution">
                    Fixed Contribution
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {payment !== "free" && payment !== "" && (
              <div>
                <Label className="mb-1.5 block">Amount (₹)</Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 500"
                  data-ocid="posttrip.amount.input"
                />
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <Label className="mb-1.5 block">Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell travelers about yourself, pickup point, luggage policy..."
              rows={3}
              data-ocid="posttrip.description.textarea"
            />
          </div>

          <Button
            className="w-full"
            disabled={!isFormValid || postTrip.isPending}
            onClick={() => postTrip.mutate()}
            data-ocid="posttrip.submit_button"
          >
            {postTrip.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Posting...
              </>
            ) : (
              "Post Trip"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
