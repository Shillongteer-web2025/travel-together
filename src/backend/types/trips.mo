// Trip domain types — updated with status, startTime, location tracking
import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type TripStatus = {
    #NotStarted;
    #Started;
    #Ended;
    #Cancelled;
  };

  public type PaymentPreference = {
    #fuelSplit;
    #fixedContribution;
    #free;
  };

  public type VehicleType = {
    #car;
    #bike;
    #suv;
    #van;
    #other : Text;
  };

  // Updated Trip — no endDate, has startTime, status, startedAt
  public type Trip = {
    id : Nat;
    owner : UserId;
    origin : Text;
    destination : Text;
    startDate : Timestamp;  // date part (day-level timestamp)
    startTime : Nat;        // seconds-since-midnight for display
    seats : Nat;
    payment : PaymentPreference;
    amount : ?Nat;
    vehicle : VehicleType;
    description : Text;
    open : Bool;
    status : TripStatus;
    startedAt : ?Timestamp; // set when trip transitions to #Started
    endedAt : ?Timestamp;   // set when trip transitions to #Ended
  };

  public type TripJoinRequest = {
    id : Nat;
    tripId : Nat;
    applicant : UserId;
    message : Text;
    approved : Bool;
  };

  // A single GPS location snapshot
  public type LocationUpdate = {
    lat : Float;
    lon : Float;
    timestamp : Timestamp;
    distanceFromStart : Float; // km from first recorded location
  };

  public type TripError = {
    #tripNotFound;
    #unauthorized;
    #alreadyStarted;
    #alreadyEnded;
    #alreadyCancelled;
    #notStarted;
  };

  public type TripResult = Common.Result<(), TripError>;
};
