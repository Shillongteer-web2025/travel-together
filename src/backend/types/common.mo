// Cross-cutting types shared across all domains
module {
  public type UserId = Principal;
  public type Timestamp = Int; // nanoseconds, from Time.now()

  public type Result<T, E> = { #ok : T; #err : E };
};
