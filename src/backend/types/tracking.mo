// Emergency contact tracking link types
import Common "common";
import Trips "trips";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  // A tracking token shared with an emergency contact
  public type TrackingToken = {
    token : Text;           // random opaque token
    tripId : Nat;
    owner : UserId;         // trip owner who generated the link
    contactName : Text;
    contactEmail : Text;
    createdAt : Timestamp;
    active : Bool;          // false = revoked or trip ended
  };

  // Public data returned for an emergency contact (no auth required)
  public type PublicTripTracking = {
    tripId : Nat;
    origin : Text;
    destination : Text;
    ownerName : Text;
    status : Trips.TripStatus;
    startedAt : ?Timestamp;
    endedAt : ?Timestamp;
    latestLocation : ?Trips.LocationUpdate;
    locationHistory : [Trips.LocationUpdate];
  };

  public type TrackingError = {
    #tokenNotFound;
    #tokenRevoked;
    #tripNotFound;
    #unauthorized;
  };

  public type TrackingResult = Common.Result<(), TrackingError>;
  public type PublicTrackingResult = Common.Result<PublicTripTracking, TrackingError>;
};
