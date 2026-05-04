// Emergency contact tracking token logic
import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Types "../types/tracking";
import TripTypes "../types/trips";

module {
  // ------- State types -------
  public type TokensMap = Map.Map<Text, Types.TrackingToken>; // token -> TrackingToken

  // Minimal profile shape needed for public tracking display
  public type ProfileEntry = {
    principal : Principal;
    name : Text;
    bio : Text;
    phone : Text;
    upiId : Text;
    verified : Bool;
    profilePhoto : ?Blob;
  };
  public type ProfilesMap = Map.Map<Principal, ProfileEntry>;

  // ------- Functions -------

  // Generate a new tracking token for the given trip
  public func generateToken(
    tokens : TokensMap,
    trips : Map.Map<Nat, TripTypes.Trip>,
    caller : Types.UserId,
    tripId : Nat,
    contactName : Text,
    contactEmail : Text,
    now : Types.Timestamp,
    entropy : Blob,
  ) : Types.TrackingResult {
    switch (trips.get(tripId)) {
      case null { #err(#tripNotFound) };
      case (?trip) {
        if (trip.owner != caller) { return #err(#unauthorized) };
        let token = caller.toText() # "-" # tripId.toText() # "-" # now.toText();
        let trackingToken : Types.TrackingToken = {
          token;
          tripId;
          owner = caller;
          contactName;
          contactEmail;
          createdAt = now;
          active = true;
        };
        tokens.add(token, trackingToken);
        #ok(());
      };
    };
  };

  // Return public tracking view for a valid (non-revoked) token
  public func getPublicTracking(
    tokens : TokensMap,
    trips : Map.Map<Nat, TripTypes.Trip>,
    locations : Map.Map<Nat, List.List<TripTypes.LocationUpdate>>,
    profiles : ProfilesMap,
    token : Text,
  ) : Types.PublicTrackingResult {
    switch (tokens.get(token)) {
      case null { #err(#tokenNotFound) };
      case (?trackingToken) {
        if (not trackingToken.active) { return #err(#tokenRevoked) };
        switch (trips.get(trackingToken.tripId)) {
          case null { #err(#tripNotFound) };
          case (?trip) {
            let locationHistory = switch (locations.get(trackingToken.tripId)) {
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

  // Revoke a tracking token (owner only)
  public func revokeToken(
    tokens : TokensMap,
    caller : Types.UserId,
    token : Text,
  ) : Types.TrackingResult {
    switch (tokens.get(token)) {
      case null { #err(#tokenNotFound) };
      case (?trackingToken) {
        if (trackingToken.owner != caller) { return #err(#unauthorized) };
        tokens.add(token, { trackingToken with active = false });
        #ok(());
      };
    };
  };

  // Expire all tokens belonging to a trip (called on endTrip)
  public func expireTokensForTrip(tokens : TokensMap, tripId : Nat) : () {
    for ((key, token) in tokens.entries()) {
      if (token.tripId == tripId and token.active) {
        tokens.add(key, { token with active = false });
      };
    };
  };
};
