// Public API mixin for emergency contact tracking links
import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import TrackingLib "../lib/tracking";
import TrackingTypes "../types/tracking";
import TripTypes "../types/trips";

mixin (
  trackingTokens : TrackingLib.TokensMap,
  trips : Map.Map<Nat, TripTypes.Trip>,
  tripLocations : Map.Map<Nat, List.List<TripTypes.LocationUpdate>>,
  profiles : TrackingLib.ProfilesMap,
) {
  // Generate a new emergency contact tracking link for a trip (owner only)
  public shared ({ caller }) func generateTrackingLink(
    tripId : Nat,
    contactName : Text,
    contactEmail : Text,
  ) : async TrackingTypes.TrackingResult {
    // Verify trip exists and caller is owner
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        let now = Time.now();
        // Generate token from caller + tripId + timestamp
        let token = caller.toText() # "-" # tripId.toText() # "-" # now.toText();
        let trackingToken : TrackingTypes.TrackingToken = {
          token;
          tripId;
          owner = caller;
          contactName;
          contactEmail;
          createdAt = now;
          active = true;
        };
        trackingTokens.add(token, trackingToken);
        #ok(());
      };
    };
  };

  // Return public trip location + status — no auth required, uses token
  public query func getPublicTracking(token : Text) : async TrackingTypes.PublicTrackingResult {
    switch (trackingTokens.get(token)) {
      case null { #err(#tokenNotFound) };
      case (?trackingToken) {
        if (not trackingToken.active) { return #err(#tokenRevoked) };
        switch (trips.get(trackingToken.tripId)) {
          case null { #err(#tripNotFound) };
          case (?trip) {
            let locationHistory = switch (tripLocations.get(trackingToken.tripId)) {
              case null [];
              case (?list) list.toArray();
            };
            let latestLocation = if (locationHistory.size() > 0) {
              ?locationHistory[locationHistory.size() - 1];
            } else { null };
            let ownerName = switch (profiles.get(trip.owner)) {
              case null "Unknown";
              case (?profile) profile.name;
            };
            #ok({
              tripId = trackingToken.tripId;
              origin = trip.origin;
              destination = trip.destination;
              ownerName;
              status = trip.status;
              startedAt = trip.startedAt;
              endedAt = trip.endedAt;
              latestLocation;
              locationHistory;
            });
          };
        };
      };
    };
  };

  // Revoke an active tracking link (owner only)
  public shared ({ caller }) func revokeTrackingLink(token : Text) : async TrackingTypes.TrackingResult {
    switch (trackingTokens.get(token)) {
      case null { #err(#tokenNotFound) };
      case (?trackingToken) {
        if (trackingToken.owner != caller) { return #err(#unauthorized) };
        trackingTokens.add(token, { trackingToken with active = false });
        #ok(());
      };
    };
  };

  // List all active tracking tokens for a trip (owner only)
  public query ({ caller }) func getTripTrackingTokens(tripId : Nat) : async [TrackingTypes.TrackingToken] {
    trackingTokens.values().toArray().filter(func(t : TrackingTypes.TrackingToken) : Bool {
      t.tripId == tripId and t.owner == caller and t.active;
    });
  };
};
