// Public API mixin for the auth domain
import Map "mo:core/Map";
import AuthLib "../lib/auth";
import AuthTypes "../types/auth";

mixin (
  credentials : AuthLib.Credentials,
  principalIndex : AuthLib.PrincipalIndex,
  sessions : AuthLib.Sessions,
) {
  // Register a new user with username + hashed password.
  // Returns session token on success.
  public shared ({ caller }) func register(
    username : Text,
    name : Text,
    passwordHash : Text,
  ) : async AuthTypes.RegisterResult {
    AuthLib.register(credentials, principalIndex, sessions, caller, username, name, passwordHash);
  };

  // Login with username + password hash.
  // Returns session token on success.
  public shared ({ caller }) func login(
    username : Text,
    passwordHash : Text,
  ) : async AuthTypes.LoginResult {
    AuthLib.login(credentials, sessions, username, passwordHash);
  };

  // Invalidate a session token (logout).
  public shared ({ caller }) func logout(sessionToken : Text) : async () {
    AuthLib.logout(sessions, sessionToken);
  };

  // Return the SessionInfo for a given token.
  // Returns null when token is expired or not found.
  public query func getSessionUser(sessionToken : Text) : async ?AuthTypes.SessionInfo {
    AuthLib.getSessionInfo(credentials, sessions, sessionToken);
  };
};
