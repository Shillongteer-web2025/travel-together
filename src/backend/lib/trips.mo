// Trip domain logic — status transitions, location tracking
import Map "mo:core/Map";
import List "mo:core/List";
import Float "mo:core/Float";
import Time "mo:core/Time";
import Types "../types/trips";

module {
  // ------- State types -------
  public type TripsMap = Map.Map<Nat, Types.Trip>;
  public type RequestsMap = Map.Map<Nat, Types.TripJoinRequest>;
  public type LocationsMap = Map.Map<Nat, List.List<Types.LocationUpdate>>; // tripId -> ordered updates

  // ------- Trip lifecycle -------

  // Create a new trip; returns #ok(id) or #err(message) if seats out of [2,4]
  public func createTrip(
    trips : TripsMap,
    nextId : Nat,
    caller : Types.UserId,
    origin : Text,
    destination : Text,
    startDate : Types.Timestamp,
    startTime : Nat,
    seats : Nat,
    payment : Types.PaymentPreference,
    vehicle : Types.VehicleType,
    amount : ?Nat,
    description : Text,
  ) : { #ok : Nat; #err : Text } {
    if (seats < 2) { return #err("Seats must be at least 2") };
    if (seats > 4) { return #err("Seats cannot exceed 4") };
    let trip : Types.Trip = {
      id = nextId;
      owner = caller;
      origin;
      destination;
      startDate;
      startTime;
      seats;
      payment;
      amount;
      vehicle;
      description;
      open = true;
      status = #NotStarted;
      startedAt = null;
      endedAt = null;
    };
    trips.add(nextId, trip);
    #ok(nextId);
  };

  // Start a trip — sets status #Started and records startedAt
  public func startTrip(trips : TripsMap, caller : Types.UserId, tripId : Nat) : Types.TripResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        switch (trip.status) {
          case (#Started) { #err(#alreadyStarted) };
          case (#Ended) { #err(#alreadyEnded) };
          case (#Cancelled) { #err(#alreadyCancelled) };
          case (#NotStarted) {
            let updated = { trip with status = #Started; startedAt = ?Time.now() };
            trips.add(tripId, updated);
            #ok(());
          };
        };
      };
    };
  };

  // Cancel a trip — sets status #Cancelled
  public func cancelTrip(trips : TripsMap, caller : Types.UserId, tripId : Nat) : Types.TripResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        switch (trip.status) {
          case (#Cancelled) { #err(#alreadyCancelled) };
          case (#Ended) { #err(#alreadyEnded) };
          case (_) {
            trips.add(tripId, { trip with status = #Cancelled; open = false });
            #ok(());
          };
        };
      };
    };
  };

  // End a trip — sets status #Ended and records endedAt
  public func endTrip(trips : TripsMap, caller : Types.UserId, tripId : Nat) : Types.TripResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        switch (trip.status) {
          case (#Ended) { #err(#alreadyEnded) };
          case (#Cancelled) { #err(#alreadyCancelled) };
          case (#NotStarted) { #err(#notStarted) };
          case (#Started) {
            let updated = { trip with status = #Ended; endedAt = ?Time.now(); open = false };
            trips.add(tripId, updated);
            #ok(());
          };
        };
      };
    };
  };

  // Close trip for new joiners (set open = false)
  public func closeTrip(trips : TripsMap, caller : Types.UserId, tripId : Nat) : Types.TripResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        trips.add(tripId, { trip with open = false });
        #ok(());
      };
    };
  };

  // ------- Location updates -------

  // Store a new location snapshot; computes distanceFromStart from previous
  public func updateLocation(
    locations : LocationsMap,
    trips : TripsMap,
    caller : Types.UserId,
    tripId : Nat,
    lat : Float,
    lon : Float,
    now : Types.Timestamp,
  ) : Types.TripResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        switch (trip.status) {
          case (#NotStarted) { return #err(#notStarted) };
          case (#Ended) { return #err(#alreadyEnded) };
          case (#Cancelled) { return #err(#alreadyCancelled) };
          case (#Started) {
            let locationList = switch (locations.get(tripId)) {
              case (?list) list;
              case null {
                let newList = List.empty<Types.LocationUpdate>();
                locations.add(tripId, newList);
                newList;
              };
            };
            // Compute cumulative distance from the first recorded location
            let distanceFromStart = switch (locationList.first()) {
              case null 0.0;
              case (?first) haversineKm(first.lat, first.lon, lat, lon);
            };
            locationList.add({
              lat;
              lon;
              timestamp = now;
              distanceFromStart;
            });
            #ok(());
          };
        };
      };
    };
  };

  // Return all location updates for a trip in chronological order
  public func getLocations(locations : LocationsMap, tripId : Nat) : [Types.LocationUpdate] {
    switch (locations.get(tripId)) {
      case null [];
      case (?list) list.toArray();
    };
  };

  // Haversine distance in km between two coordinates
  public func haversineKm(lat1 : Float, lon1 : Float, lat2 : Float, lon2 : Float) : Float {
    let r = 6371.0; // Earth radius in km
    let dLat = (lat2 - lat1) * Float.pi / 180.0;
    let dLon = (lon2 - lon1) * Float.pi / 180.0;
    let a =
      Float.sin(dLat / 2.0) * Float.sin(dLat / 2.0) +
      Float.cos(lat1 * Float.pi / 180.0) *
      Float.cos(lat2 * Float.pi / 180.0) *
      Float.sin(dLon / 2.0) * Float.sin(dLon / 2.0);
    let c = 2.0 * Float.arctan2(Float.sqrt(a), Float.sqrt(1.0 - a));
    r * c;
  };
};
