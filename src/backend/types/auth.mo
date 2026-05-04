// Auth domain types — custom username/password login
import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  // Stored user credentials
  public type UserCredentials = {
    username : Text;
    name : Text;
    passwordHash : Text; // SHA-256 hex hash provided by client
    principal : UserId;
    createdAt : Timestamp;
  };

  // Session token record
  public type Session = {
    token : Text;
    principal : UserId;
    username : Text;
    createdAt : Timestamp;
    expiresAt : Timestamp;
  };

  // Public session info returned to caller
  public type SessionInfo = {
    token : Text;
    principal : UserId;
    username : Text;
    name : Text;
    expiresAt : Timestamp;
  };

  public type AuthError = {
    #usernameAlreadyTaken;
    #invalidCredentials;
    #sessionExpired;
    #sessionNotFound;
    #userNotFound;
  };

  public type RegisterResult = Common.Result<SessionInfo, AuthError>;
  public type LoginResult = Common.Result<SessionInfo, AuthError>;
};
