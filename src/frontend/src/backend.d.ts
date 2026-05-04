import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type Timestamp = bigint;
export interface Trip {
    id: bigint;
    startTime: bigint;
    status: TripStatus;
    startedAt?: Timestamp;
    destination: string;
    owner: UserId;
    endedAt?: Timestamp;
    open: boolean;
    origin: string;
    description: string;
    seats: bigint;
    vehicle: VehicleType;
    amount?: bigint;
    payment: PaymentPreference;
    startDate: Timestamp;
}
export type TrackingResult = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: TrackingError;
};
export interface Profile {
    bio: string;
    principal: Principal;
    verified: boolean;
    name: string;
    profilePhoto?: ExternalBlob;
    upiId: string;
    phone: string;
}
export type TripResult = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: TripError;
};
export interface SessionInfo {
    principal: UserId;
    token: string;
    expiresAt: Timestamp;
    username: string;
    name: string;
}
export type RegisterResult = {
    __kind__: "ok";
    ok: SessionInfo;
} | {
    __kind__: "err";
    err: AuthError;
};
export interface FoodSuggestion {
    icon: string;
    name: string;
    type: Variant_streetFood_cafe_restaurant;
    description: string;
    rating: number;
    route: string;
    coordinates: [number, number];
}
export interface TripMember {
    status: ApprovalStatus;
    profile: Profile;
}
export interface Review {
    to: Principal;
    from: Principal;
    comment: string;
    rating: bigint;
}
export interface TrackingToken {
    token: string;
    active: boolean;
    contactName: string;
    owner: UserId;
    createdAt: Timestamp;
    tripId: bigint;
    contactEmail: string;
}
export type VehicleType = {
    __kind__: "car";
    car: null;
} | {
    __kind__: "suv";
    suv: null;
} | {
    __kind__: "van";
    van: null;
} | {
    __kind__: "other";
    other: string;
} | {
    __kind__: "bike";
    bike: null;
};
export type UserId = Principal;
export interface UserApprovalInfo {
    status: ApprovalStatus;
    principal: Principal;
}
export interface PublicTripTracking {
    status: TripStatus;
    startedAt?: Timestamp;
    destination: string;
    ownerName: string;
    endedAt?: Timestamp;
    tripId: bigint;
    origin: string;
    locationHistory: Array<LocationUpdate>;
    latestLocation?: LocationUpdate;
}
export interface LocationUpdate {
    lat: number;
    lon: number;
    distanceFromStart: number;
    timestamp: Timestamp;
}
export interface TripJoinRequest {
    id: bigint;
    applicant: UserId;
    tripId: bigint;
    approved: boolean;
    message: string;
}
export type LoginResult = {
    __kind__: "ok";
    ok: SessionInfo;
} | {
    __kind__: "err";
    err: AuthError;
};
export type PublicTrackingResult = {
    __kind__: "ok";
    ok: PublicTripTracking;
} | {
    __kind__: "err";
    err: TrackingError;
};
export enum ApprovalStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum AuthError {
    userNotFound = "userNotFound",
    sessionExpired = "sessionExpired",
    invalidCredentials = "invalidCredentials",
    sessionNotFound = "sessionNotFound",
    usernameAlreadyTaken = "usernameAlreadyTaken"
}
export enum PaymentPreference {
    free = "free",
    fixedContribution = "fixedContribution",
    fuelSplit = "fuelSplit"
}
export enum TrackingError {
    tripNotFound = "tripNotFound",
    tokenRevoked = "tokenRevoked",
    unauthorized = "unauthorized",
    tokenNotFound = "tokenNotFound"
}
export enum TripError {
    notStarted = "notStarted",
    alreadyEnded = "alreadyEnded",
    alreadyCancelled = "alreadyCancelled",
    alreadyStarted = "alreadyStarted",
    tripNotFound = "tripNotFound",
    unauthorized = "unauthorized"
}
export enum TripStatus {
    Started = "Started",
    Ended = "Ended",
    Cancelled = "Cancelled",
    NotStarted = "NotStarted"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_streetFood_cafe_restaurant {
    streetFood = "streetFood",
    cafe = "cafe",
    restaurant = "restaurant"
}
export interface backendInterface {
    addProfilePhoto(photo: ExternalBlob): Promise<void>;
    adminRegister(principal: Principal, name: string, bio: string, phone: string, upiId: string, photo: ExternalBlob | null): Promise<void>;
    approveTripRequest(requestId: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    cancelTrip(tripId: bigint): Promise<TripResult>;
    closeTrip(tripId: bigint): Promise<TripResult>;
    createTrip(origin: string, destination: string, startDate: Timestamp, startTime: bigint, seats: bigint, payment: PaymentPreference, vehicle: VehicleType, amount: bigint | null, description: string): Promise<{
        __kind__: "ok";
        ok: bigint;
    } | {
        __kind__: "err";
        err: string;
    }>;
    endTrip(tripId: bigint): Promise<TripResult>;
    generateTrackingLink(tripId: bigint, contactName: string, contactEmail: string): Promise<TrackingResult>;
    getAllReviews(): Promise<Array<Review>>;
    getAllTripRequests(): Promise<Array<TripJoinRequest>>;
    getAllUsers(): Promise<Array<TripMember>>;
    getCallerUserRole(): Promise<UserRole>;
    getFoodSuggestions(): Promise<Array<FoodSuggestion>>;
    getOpenTrips(): Promise<Array<Trip>>;
    getProfile(user: Principal): Promise<Profile>;
    getPublicTracking(token: string): Promise<PublicTrackingResult>;
    getRouteSuggestions(route: string): Promise<Array<FoodSuggestion>>;
    getSessionUser(sessionToken: string): Promise<SessionInfo | null>;
    getTrip(id: bigint): Promise<Trip>;
    getTripLocations(tripId: bigint): Promise<Array<LocationUpdate>>;
    getTripRequests(tripId: bigint): Promise<Array<TripJoinRequest>>;
    getTripTrackingTokens(tripId: bigint): Promise<Array<TrackingToken>>;
    getTrips(): Promise<Array<Trip>>;
    getUserAverageRating(user: Principal): Promise<number>;
    getUserReviews(user: Principal): Promise<Array<Review>>;
    getUserTripRequests(user: UserId): Promise<Array<TripJoinRequest>>;
    getUserTrips(user: UserId): Promise<Array<Trip>>;
    isCallerAdmin(): Promise<boolean>;
    isCallerApproved(): Promise<boolean>;
    leaveReview(to: Principal, rating: bigint, comment: string): Promise<void>;
    listApprovals(): Promise<Array<UserApprovalInfo>>;
    listProfiles(): Promise<Array<Profile>>;
    login(username: string, passwordHash: string): Promise<LoginResult>;
    logout(sessionToken: string): Promise<void>;
    register(username: string, name: string, passwordHash: string): Promise<RegisterResult>;
    rejectTripRequest(requestId: bigint): Promise<void>;
    requestApproval(): Promise<void>;
    requestTrip(tripId: bigint, message: string): Promise<bigint>;
    revokeTrackingLink(token: string): Promise<TrackingResult>;
    setApproval(user: Principal, status: ApprovalStatus): Promise<void>;
    startTrip(tripId: bigint): Promise<TripResult>;
    updateProfile(name: string, bio: string, phone: string, upiId: string, photo: ExternalBlob | null): Promise<void>;
    updateTripLocation(tripId: bigint, lat: number, lon: number): Promise<TripResult>;
}
