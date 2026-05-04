// Public API mixin for trip management (status, lifecycle, location)
import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import TripsLib "../lib/trips";
import TripTypes "../types/trips";

mixin (
  trips : TripsLib.TripsMap,
  tripRequests : TripsLib.RequestsMap,
  tripLocations : TripsLib.LocationsMap,
  nextTripId : Nat,
  nextRequestId : Nat,
) {
  // Create a new trip — no end time; seats must be between 2 and 4
  public shared ({ caller }) func createTrip(
    origin : Text,
    destination : Text,
    startDate : TripTypes.Timestamp,
    startTime : Nat,
    seats : Nat,
    payment : TripTypes.PaymentPreference,
    vehicle : TripTypes.VehicleType,
    amount : ?Nat,
    description : Text,
  ) : async { #ok : Nat; #err : Text } {
    let id = trips.size() + 1;
    TripsLib.createTrip(
      trips, id, caller,
      origin, destination, startDate, startTime,
      seats, payment, vehicle, amount, description,
    );
  };

  // Start the trip (owner only) — transitions status to #Started
  public shared ({ caller }) func startTrip(tripId : Nat) : async TripTypes.TripResult {
    TripsLib.startTrip(trips, caller, tripId);
  };

  // Cancel the trip (owner only)
  public shared ({ caller }) func cancelTrip(tripId : Nat) : async TripTypes.TripResult {
    TripsLib.cancelTrip(trips, caller, tripId);
  };

  // End the trip manually (owner only)
  public shared ({ caller }) func endTrip(tripId : Nat) : async TripTypes.TripResult {
    TripsLib.endTrip(trips, caller, tripId);
  };

  // Close trip to new join requests (owner only)
  public shared ({ caller }) func closeTrip(tripId : Nat) : async TripTypes.TripResult {
    TripsLib.closeTrip(trips, caller, tripId);
  };

  // Push a GPS location update for a started trip (owner only)
  public shared ({ caller }) func updateTripLocation(
    tripId : Nat,
    lat : Float,
    lon : Float,
  ) : async TripTypes.TripResult {
    TripsLib.updateLocation(tripLocations, trips, caller, tripId, lat, lon, Time.now());
  };

  // Return all recorded location snapshots for a trip
  public query func getTripLocations(tripId : Nat) : async [TripTypes.LocationUpdate] {
    TripsLib.getLocations(tripLocations, tripId);
  };

  // Queries — public read access
  public query func getTrip(id : Nat) : async TripTypes.Trip {
    switch (trips.get(id)) {
      case (?trip) trip;
      case null Runtime.trap("Trip not found");
    };
  };

  public query func getOpenTrips() : async [TripTypes.Trip] {
    trips.values().toArray().filter(func(t : TripTypes.Trip) : Bool {
      switch (t.status) {
        case (#Cancelled) false;
        case (#Ended) false;
        case (_) true;
      };
    });
  };

  public query func getUserTrips(user : TripTypes.UserId) : async [TripTypes.Trip] {
    trips.values().toArray().filter(func(t : TripTypes.Trip) : Bool {
      t.owner == user;
    });
  };

  public query func getTrips() : async [TripTypes.Trip] {
    trips.values().toArray();
  };

  // Join request methods
  public shared ({ caller }) func requestTrip(tripId : Nat, message : Text) : async Nat {
    let reqId = tripRequests.size() + 1;
    let req : TripTypes.TripJoinRequest = {
      id = reqId;
      tripId;
      applicant = caller;
      message;
      approved = false;
    };
    tripRequests.add(reqId, req);
    reqId;
  };

  public shared ({ caller }) func approveTripRequest(requestId : Nat) : async () {
    switch (tripRequests.get(requestId)) {
      case null {};
      case (?req) {
        // Verify caller is the trip owner
        switch (trips.get(req.tripId)) {
          case null {};
          case (?trip) {
            if (trip.owner == caller) {
              tripRequests.add(requestId, { req with approved = true });
            };
          };
        };
      };
    };
  };

  public shared ({ caller }) func rejectTripRequest(requestId : Nat) : async () {
    switch (tripRequests.get(requestId)) {
      case null {};
      case (?req) {
        // Verify caller is the trip owner
        switch (trips.get(req.tripId)) {
          case null {};
          case (?trip) {
            if (trip.owner == caller) {
              tripRequests.remove(requestId);
            };
          };
        };
      };
    };
  };

  public query ({ caller }) func getUserTripRequests(user : TripTypes.UserId) : async [TripTypes.TripJoinRequest] {
    tripRequests.values().toArray().filter(func(r : TripTypes.TripJoinRequest) : Bool {
      r.applicant == user;
    });
  };

  public query ({ caller }) func getTripRequests(tripId : Nat) : async [TripTypes.TripJoinRequest] {
    tripRequests.values().toArray().filter(func(r : TripTypes.TripJoinRequest) : Bool {
      r.tripId == tripId;
    });
  };

  public query ({ caller }) func getAllTripRequests() : async [TripTypes.TripJoinRequest] {
    tripRequests.values().toArray();
  };
};
