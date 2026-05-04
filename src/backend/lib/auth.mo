// Auth domain logic — custom username/password, session tokens
import Map "mo:core/Map";
import Time "mo:core/Time";
import Nat8 "mo:core/Nat8";
import Types "../types/auth";

module {
  // ------- State types -------
  public type Credentials = Map.Map<Text, Types.UserCredentials>; // keyed by username
  public type PrincipalIndex = Map.Map<Types.UserId, Text>;       // principal -> username
  public type Sessions = Map.Map<Text, Types.Session>;            // token -> Session

  // Session TTL: 30 days in nanoseconds (pre-computed constant)
  let SESSION_TTL : Int = 2_592_000_000_000_000;

  // Internal: generate a token string from principal + timestamp
  func makeToken(principal : Types.UserId, timestamp : Int) : Text {
    principal.toText() # "-" # timestamp.toText();
  };

  // Check if a session is still valid
  func isSessionValid(session : Types.Session, now : Int) : Bool {
    session.expiresAt > now;
  };

  // ------- Functions -------

  // Register a new user — returns SessionInfo on success
  public func register(
    creds : Credentials,
    principalIndex : PrincipalIndex,
    sessions : Sessions,
    caller : Types.UserId,
    username : Text,
    name : Text,
    passwordHash : Text,
  ) : Types.RegisterResult {
    // Check username not already taken
    switch (creds.get(username)) {
      case (?_existing) { return #err(#usernameAlreadyTaken) };
      case null {};
    };

    let now = Time.now();
    let userCred : Types.UserCredentials = {
      username;
      name;
      passwordHash;
      principal = caller;
      createdAt = now;
    };
    creds.add(username, userCred);
    principalIndex.add(caller, username);

    // Create a session token
    let token = makeToken(caller, now);
    let session : Types.Session = {
      token;
      principal = caller;
      username;
      createdAt = now;
      expiresAt = now + SESSION_TTL;
    };
    sessions.add(token, session);

    #ok({
      token;
      principal = caller;
      username;
      name;
      expiresAt = session.expiresAt;
    });
  };

  // Login with username + password hash — returns SessionInfo
  public func login(
    creds : Credentials,
    sessions : Sessions,
    username : Text,
    passwordHash : Text,
  ) : Types.LoginResult {
    switch (creds.get(username)) {
      case null { #err(#invalidCredentials) };
      case (?userCred) {
        if (userCred.passwordHash != passwordHash) {
          return #err(#invalidCredentials);
        };
        let now = Time.now();
        let token = makeToken(userCred.principal, now);
        let session : Types.Session = {
          token;
          principal = userCred.principal;
          username;
          createdAt = now;
          expiresAt = now + SESSION_TTL;
        };
        sessions.add(token, session);
        #ok({
          token;
          principal = userCred.principal;
          username;
          name = userCred.name;
          expiresAt = session.expiresAt;
        });
      };
    };
  };

  // Invalidate a session token
  public func logout(sessions : Sessions, token : Text) : () {
    sessions.remove(token);
  };

  // Resolve a session token to a principal; null if expired/not found (read-only)
  public func getSessionPrincipal(sessions : Sessions, token : Text) : ?Types.UserId {
    switch (sessions.get(token)) {
      case null null;
      case (?session) {
        let now = Time.now();
        if (not isSessionValid(session, now)) {
          null; // expired
        } else {
          ?session.principal;
        };
      };
    };
  };

  // Return full SessionInfo for a valid token (read-only, no cleanup)
  public func getSessionInfo(
    creds : Credentials,
    sessions : Sessions,
    token : Text,
  ) : ?Types.SessionInfo {
    switch (sessions.get(token)) {
      case null null;
      case (?session) {
        let now = Time.now();
        if (session.expiresAt <= now) {
          return null; // expired — caller will clean up on next update
        };
        switch (creds.get(session.username)) {
          case null null;
          case (?userCred) {
            ?{
              token;
              principal = session.principal;
              username = session.username;
              name = userCred.name;
              expiresAt = session.expiresAt;
            };
          };
        };
      };
    };
  };

  // Generate a hex string from a Blob (for entropy-based tokens)
  public func generateToken(seed : Blob) : Text {
    let hexChars = ["0","1","2","3","4","5","6","7","8","9","a","b","c","d","e","f"];
    var result = "";
    for (byte in seed.vals()) {
      let hi = byte.toNat() / 16;
      let lo = byte.toNat() % 16;
      result := result # hexChars[hi] # hexChars[lo];
    };
    result;
  };
};
