import Text "mo:core/Text";
import Order "mo:core/Order";
import Array "mo:core/Array";
import Time "mo:core/Time";
import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Storage "mo:caffeineai-object-storage/Storage";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinObjectStorage "mo:caffeineai-object-storage/Mixin";
import UserApproval "mo:caffeineai-user-approval/approval";


// New domain mixins
import AuthMixin "mixins/auth-api";
import TripsMixin "mixins/trips-api";
import TrackingMixin "mixins/tracking-api";

// New domain types
import AuthTypes "types/auth";
import TripTypes "types/trips";
import TrackingTypes "types/tracking";

// Domain libs (state helpers)
import AuthLib "lib/auth";
import TripsLib "lib/trips";
import TrackingLib "lib/tracking";


actor {
  include MixinObjectStorage();

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  let approvalState = UserApproval.initState(accessControlState);

  // ---------------------------------------------------------------------------
  // Custom auth state
  // ---------------------------------------------------------------------------
  let authCredentials : AuthLib.Credentials = Map.empty<Text, AuthTypes.UserCredentials>();
  let authPrincipalIndex : AuthLib.PrincipalIndex = Map.empty<AuthTypes.UserId, Text>();
  let authSessions : AuthLib.Sessions = Map.empty<Text, AuthTypes.Session>();

  include AuthMixin(authCredentials, authPrincipalIndex, authSessions);

  // ---------------------------------------------------------------------------
  // Profile state (kept inline — existing shape)
  // ---------------------------------------------------------------------------
  type Profile = {
    principal : Principal;
    name : Text;
    bio : Text;
    phone : Text;
    upiId : Text;
    verified : Bool;
    profilePhoto : ?Storage.ExternalBlob;
  };

  module ProfileFinder {
    public func compare(a : Profile, b : Profile) : Order.Order {
      Text.compare(a.name, b.name);
    };
  };

  let profiles = Map.empty<Principal, Profile>();

  // ---------------------------------------------------------------------------
  // Trip state (updated schema)
  // ---------------------------------------------------------------------------
  var nextTripId = 1;
  var nextRequestId = 1;

  let trips : TripsLib.TripsMap = Map.empty<Nat, TripTypes.Trip>();
  let tripRequests : TripsLib.RequestsMap = Map.empty<Nat, TripTypes.TripJoinRequest>();
  let tripLocations : TripsLib.LocationsMap = Map.empty<Nat, List.List<TripTypes.LocationUpdate>>();

  // ---------------------------------------------------------------------------
  // Sample trip seeding
  // ---------------------------------------------------------------------------
  func initSampleTrips() : () {
    let anon = Principal.fromText("2vxsx-fae");
    // Nanosecond timestamps for each date (midnight UTC):
    // 2026-05-03  = 1746230400 * 1_000_000_000
    // 2026-05-10  = 1746835200 * 1_000_000_000
    // 2026-05-18  = 1747526400 * 1_000_000_000
    // 2026-05-25  = 1748131200 * 1_000_000_000
    // 2026-06-01  = 1748736000 * 1_000_000_000
    // 2026-06-08  = 1749340800 * 1_000_000_000
    // 2026-06-15  = 1749945600 * 1_000_000_000
    // 2026-06-22  = 1750550400 * 1_000_000_000
    // 2026-07-01  = 1751328000 * 1_000_000_000
    // 2026-07-06  = 1751760000 * 1_000_000_000
    // 2026-07-13  = 1752364800 * 1_000_000_000
    // 2026-07-20  = 1752969600 * 1_000_000_000
    let samples : [TripTypes.Trip] = [
      {
        id = 1;
        owner = anon;
        origin = "Delhi";
        destination = "Jaipur";
        startDate = 1746230400_000_000_000;
        startTime = 25200; // 7:00 AM
        seats = 3;
        payment = #fuelSplit;
        amount = ?500;
        vehicle = #car;
        description = "Road trip to Pink City! Comfortable sedan, AC on, music welcome. Splitting fuel cost equally. Starting from Rajiv Chowk metro.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 2;
        owner = anon;
        origin = "Mumbai";
        destination = "Pune";
        startDate = 1746835200_000_000_000;
        startTime = 28800; // 8:00 AM
        seats = 2;
        payment = #fixedContribution;
        amount = ?300;
        vehicle = #suv;
        description = "Weekend trip to Pune. Innova Crysta, comfortable for long drives. Pickup from Bandra station. Fixed ₹300 per seat.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 3;
        owner = anon;
        origin = "Bangalore";
        destination = "Mysore";
        startDate = 1747526400_000_000_000;
        startTime = 21600; // 6:00 AM
        seats = 4;
        payment = #fuelSplit;
        amount = ?200;
        vehicle = #car;
        description = "Early morning drive to Mysore Palace. Swift Dzire, fuel to be split 5 ways. Leave from Majestic bus stand.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 4;
        owner = anon;
        origin = "Delhi";
        destination = "Agra";
        startDate = 1748131200_000_000_000;
        startTime = 18000; // 5:00 AM
        seats = 3;
        payment = #free;
        amount = null;
        vehicle = #car;
        description = "Sunrise visit to Taj Mahal! Leaving very early to beat the crowd. Only 3 seats, no charge — just good company requested.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 5;
        owner = anon;
        origin = "Hyderabad";
        destination = "Vizag";
        startDate = 1748736000_000_000_000;
        startTime = 43200; // 12:00 PM
        seats = 2;
        payment = #fixedContribution;
        amount = ?800;
        vehicle = #suv;
        description = "Long drive from Hyderabad to Vizag beach city. Toyota Fortuner, ₹800 per head. Stops at Rajahmundry for lunch. Starting from Secunderabad.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 6;
        owner = anon;
        origin = "Chennai";
        destination = "Pondicherry";
        startDate = 1749340800_000_000_000;
        startTime = 27000; // 7:30 AM
        seats = 3;
        payment = #fuelSplit;
        amount = ?150;
        vehicle = #car;
        description = "Weekend getaway to French Quarter, Pondicherry. Honda City, will split fuel 4 ways. Pickup from T. Nagar. Back Sunday evening.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 7;
        owner = anon;
        origin = "Kolkata";
        destination = "Darjeeling";
        startDate = 1749945600_000_000_000;
        startTime = 72000; // 8:00 PM (overnight drive)
        seats = 4;
        payment = #fixedContribution;
        amount = ?600;
        vehicle = #van;
        description = "Overnight drive to Queen of Hills. Tempo Traveller, ₹600 per seat. Reach Darjeeling by early morning for sunrise at Tiger Hill. Pick up from Esplanade.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 8;
        owner = anon;
        origin = "Ahmedabad";
        destination = "Surat";
        startDate = 1750550400_000_000_000;
        startTime = 32400; // 9:00 AM
        seats = 2;
        payment = #fuelSplit;
        amount = ?200;
        vehicle = #car;
        description = "Quick trip to Surat for the day. Maruti Ertiga, split fuel costs. Back by evening. Seat for 2 more near SG Highway.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 9;
        owner = anon;
        origin = "Delhi";
        destination = "Manali";
        startDate = 1751328000_000_000_000;
        startTime = 75600; // 9:00 PM (night departure)
        seats = 5;
        payment = #fixedContribution;
        amount = ?1200;
        vehicle = #suv;
        description = "Manali road trip for long weekend! Toyota Innova, ₹1200 per person. Scenic route via Kullu. Pickup from ISBT Kashmere Gate. 2-3 days trip.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 10;
        owner = anon;
        origin = "Jaipur";
        destination = "Udaipur";
        startDate = 1751760000_000_000_000;
        startTime = 25200; // 7:00 AM
        seats = 3;
        payment = #fuelSplit;
        amount = ?400;
        vehicle = #car;
        description = "Lake City road trip! Hyundai Creta, AC. Route via Ajmer and Nathdwara. Splitting fuel. Perfect for solo travelers, good music guaranteed.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 11;
        owner = anon;
        origin = "Pune";
        destination = "Goa";
        startDate = 1752364800_000_000_000;
        startTime = 18000; // 5:00 AM
        seats = 4;
        payment = #fixedContribution;
        amount = ?700;
        vehicle = #van;
        description = "Goa beach vacation! Tempo Traveller. ₹700 per person. Scenic Tamhini Ghat route. Leave early to enjoy the whole day. Pickup from Shivaji Nagar.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
      {
        id = 12;
        owner = anon;
        origin = "Lucknow";
        destination = "Varanasi";
        startDate = 1752969600_000_000_000;
        startTime = 21600; // 6:00 AM
        seats = 3;
        payment = #fuelSplit;
        amount = ?300;
        vehicle = #car;
        description = "Spiritual journey to Kashi! Tata Nexon, comfortable ride via Ayodhya for a short halt. Splitting fuel 4 ways. Start from Hazratganj.";
        open = true;
        status = #NotStarted;
        startedAt = null;
        endedAt = null;
      },
    ];
    for (trip in samples.vals()) {
      trips.add(trip.id, trip);
    };
  };

  initSampleTrips();
  nextTripId := 13;

  include TripsMixin(trips, tripRequests, tripLocations, nextTripId, nextRequestId);

  // ---------------------------------------------------------------------------
  // Tracking state
  // ---------------------------------------------------------------------------
  let trackingTokens : TrackingLib.TokensMap = Map.empty<Text, TrackingTypes.TrackingToken>();

  // NOTE: TrackingMixin receives trips and tripLocations by reference; profiles
  // is wrapped as a record projection inside the mixin implementation.
  include TrackingMixin(trackingTokens, trips, tripLocations, profiles);

  // ---------------------------------------------------------------------------
  // Reviews state (kept inline)
  // ---------------------------------------------------------------------------
  type Review = {
    from : Principal;
    to : Principal;
    rating : Nat;
    comment : Text;
  };

  let reviews = List.empty<Review>();

  // ---------------------------------------------------------------------------
  // Static food/route data (kept inline)
  // ---------------------------------------------------------------------------
  type FoodSuggestion = {
    route : Text;
    name : Text;
    description : Text;
    coordinates : (Float, Float);
    type_ : { #restaurant; #cafe; #streetFood };
    rating : Float;
    icon : Text;
  };

  type TripMember = {
    profile : Profile;
    status : UserApproval.ApprovalStatus;
  };

  let foodSuggestions = List.fromArray<FoodSuggestion>([
    {
      route = "Chandigarh-Delhi";
      name = "Pahalwan Dhaba";
      description = "Famous for parathas and chai by the highway.";
      coordinates = (30.7333, 76.7794);
      type_ = #restaurant;
      rating = 4.5;
      icon = "🌮";
    },
    {
      route = "Mumbai-Pune";
      name = "Shree Dutt Snacks";
      description = "Vada pav and misal pav specialties.";
      coordinates = (19.076, 72.8777);
      type_ = #streetFood;
      rating = 4.7;
      icon = "🥪";
    },
    {
      route = "Chandigarh-Delhi";
      name = "Jalandhar Hatti";
      description = "Vegetarian dhaba with great north Indian cuisine.";
      coordinates = (30.7333, 76.7794);
      type_ = #restaurant;
      rating = 4.1;
      icon = "🌮";
    },
    {
      route = "Mumbai-Pune";
      name = "Hotel Jagtap";
      description = "Family-style restaurant with diverse menu.";
      coordinates = (18.5204, 73.8567);
      type_ = #restaurant;
      rating = 4.3;
      icon = "🥘";
    },
    {
      route = "Chandigarh-Delhi";
      name = "Sardarji's Dhaba";
      description = "Traditional Punjabi dhaba with homemade feel.";
      coordinates = (30.7333, 76.7794);
      type_ = #restaurant;
      rating = 4.6;
      icon = "🍲";
    },
    {
      route = "Mumbai-Pune";
      name = "Shree Krishna Misal";
      description = "Spicy misal pav and Maharashtrian snacks.";
      coordinates = (19.076, 72.8777);
      type_ = #streetFood;
      rating = 4.8;
      icon = "🌯";
    },
    {
      route = "Chandigarh-Delhi";
      name = "Giani Tea Stall";
      description = "Famous tea and samosas stop.";
      coordinates = (30.7333, 76.7794);
      type_ = #cafe;
      rating = 4.7;
      icon = "🍵";
    },
    {
      route = "Mumbai-Pune";
      name = "Sunny's Cafe";
      description = "Cozy cafe with good coffee and snacks.";
      coordinates = (18.5204, 73.8567);
      type_ = #cafe;
      rating = 4.0;
      icon = "🍞";
    },
    {
      route = "Chandigarh-Delhi";
      name = "Billing Dairy Farm";
      description = "Fresh dairy products and North Indian dishes.";
      coordinates = (30.7333, 76.7794);
      type_ = #restaurant;
      rating = 4.4;
      icon = "🥛";
    },
    {
      route = "Mumbai-Pune";
      name = "Dosa Delight";
      description = "Variety of dosas and South Indian cuisine.";
      coordinates = (19.076, 72.8777);
      type_ = #streetFood;
      rating = 4.6;
      icon = "🧇";
    },
  ]);

  // ---------------------------------------------------------------------------
  // APPROVAL SYSTEM
  // ---------------------------------------------------------------------------
  public query ({ caller }) func isCallerApproved() : async Bool {
    AccessControl.hasPermission(accessControlState, caller, #admin) or UserApproval.isApproved(approvalState, caller);
  };

  public shared ({ caller }) func requestApproval() : async () {
    UserApproval.requestApproval(approvalState, caller);
  };

  public shared ({ caller }) func setApproval(user : Principal, status : UserApproval.ApprovalStatus) : async () {
    guardAdmin(caller);
    UserApproval.setApproval(approvalState, user, status);
  };

  public query ({ caller }) func listApprovals() : async [UserApproval.UserApprovalInfo] {
    guardAdmin(caller);
    UserApproval.listApprovals(approvalState);
  };

  // ---------------------------------------------------------------------------
  // User Profile
  // ---------------------------------------------------------------------------
  public shared ({ caller }) func updateProfile(name : Text, bio : Text, phone : Text, upiId : Text, photo : ?Storage.ExternalBlob) : async () {
    guardAccess(caller, #user);
    let newProfile : Profile = {
      principal = caller;
      name;
      bio;
      phone;
      upiId;
      verified = false;
      profilePhoto = photo;
    };
    profiles.add(caller, newProfile);
  };

  public query ({ caller }) func getProfile(user : Principal) : async Profile {
    switch (profiles.get(user)) {
      case (?profile) { profile };
      case (null) { Runtime.trap("Profile not found") };
    };
  };

  public query ({ caller }) func listProfiles() : async [Profile] {
    profiles.values().toArray().sort();
  };

  public query ({ caller }) func getAllUsers() : async [TripMember] {
    guardAdmin(caller);
    let tempList = List.empty<TripMember>();
    for ((principal, profile) in profiles.entries()) {
      let status = if (UserApproval.isApproved(approvalState, principal)) {
        #approved;
      } else if (AccessControl.hasPermission(accessControlState, principal, #admin)) {
        #approved;
      } else { #pending };
      let tripMember : TripMember = { profile; status };
      tempList.add(tripMember);
    };
    tempList.toArray();
  };

  public shared ({ caller }) func adminRegister(principal : Principal, name : Text, bio : Text, phone : Text, upiId : Text, photo : ?Storage.ExternalBlob) : async () {
    guardAdmin(caller);
    let newProfile : Profile = {
      principal;
      name;
      bio;
      phone;
      upiId;
      verified = false;
      profilePhoto = photo;
    };
    profiles.add(principal, newProfile);
  };

  public shared ({ caller }) func addProfilePhoto(photo : Storage.ExternalBlob) : async () {
    guardAccess(caller, #user);
    switch (profiles.get(caller)) {
      case (?profile) {
        let updatedProfile = { profile with profilePhoto = ?photo };
        profiles.add(caller, updatedProfile);
      };
      case (null) { Runtime.trap("Profile not found") };
    };
  };

  // ---------------------------------------------------------------------------
  // Reviews
  // ---------------------------------------------------------------------------
  public shared ({ caller }) func leaveReview(to : Principal, rating : Nat, comment : Text) : async () {
    guardAccess(caller, #user);
    if (rating < 1 or rating > 5) {
      Runtime.trap("Rating must be between 1 and 5");
    };
    let review : Review = { from = caller; to; rating; comment };
    reviews.add(review);
  };

  public query ({ caller }) func getUserReviews(user : Principal) : async [Review] {
    reviews.toArray().filter(func(r) { r.to == user });
  };

  public query ({ caller }) func getUserAverageRating(user : Principal) : async Float {
    let userReviews = reviews.toArray().filter(func(r) { r.to == user });
    if (userReviews.size() == 0) { return 0.0 };
    let total = userReviews.foldLeft(0, func(sum, review) { sum + review.rating });
    total.toFloat() / (userReviews.size()).toInt().toFloat();
  };

  public query ({ caller }) func getAllReviews() : async [Review] {
    reviews.toArray();
  };

  // ---------------------------------------------------------------------------
  // Food Suggestions
  // ---------------------------------------------------------------------------
  public query ({ caller }) func getFoodSuggestions() : async [FoodSuggestion] {
    foodSuggestions.toArray();
  };

  public query ({ caller }) func getRouteSuggestions(route : Text) : async [FoodSuggestion] {
    foodSuggestions.toArray().filter(func(s) { Text.equal(s.route, route) });
  };

  // ---------------------------------------------------------------------------
  // Helper functions
  // ---------------------------------------------------------------------------
  func guardAccess(caller : Principal, role : AccessControl.UserRole) : () {
    if (not AccessControl.hasPermission(accessControlState, caller, role)) {
      switch (role) {
        case (#guest) { Runtime.trap("Unauthorized: Only guests can perform this action") };
        case (#user) { Runtime.trap("Unauthorized: Only users can perform this action") };
        case (#admin) { Runtime.trap("Unauthorized: Only admins can perform this action") };
      };
    };
  };

  func guardAdmin(caller : Principal) : () {
    guardAccess(caller, #admin);
  };
};
