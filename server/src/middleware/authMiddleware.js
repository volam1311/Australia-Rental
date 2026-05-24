import jwt from "jsonwebtoken";

// Parse the authorization header
function parseAuthHeader(req)
{
    const header = req.headers.authorization;
    if(!header){
        return {error: "missing"};
    }
    if(!header.startsWith("Bearer ")){
        return {error: "malformed"};
    }
    return {token: header.slice(7)};
}

// Verify the token
function verifyToken(token){
    try {
        return jwt.verify(token, process.env.JWT_SECRET)
    }
    catch(error)
    {
        if(error.name === "TokenExpiredError"){
            return {error: "expired"};
        }
        return {error: "invalid"};
    }
}

// Send an authentication error if token is missing, malformed, expired, or invalid
function sendAuthError(res, type, missingMessage)
{
    if (type === "missing") {
        return res.status(401).json({
          error: true,
          message:
            missingMessage || "Authorization header ('Bearer token') not found",
        });
      }
      if (type === "malformed") {
        return res.status(401).json({
          error: true,
          message: "Authorization header is malformed",
        });
      }
      if (type === "expired") {
        return res.status(401).json({
          error: true,
          message: "JWT token has expired",
        });
      }
      return res.status(401).json({
        error: true,
        message: "Invalid JWT token",
      });
}

// Require authentication for a route
export function requireAuth(req, res, next) {
    const parsed = parseAuthHeader(req);
    if (parsed.error) {
      return sendAuthError(res, parsed.error);
    }
  
    const payload = verifyToken(parsed.token);
    if (payload.error) {
      return sendAuthError(res, payload.error);
    }
  
    req.user = payload;
    next();
  }
  
  // Optional authentication for a route
  export function optionalAuth(req, res, next) {
    const parsed = parseAuthHeader(req);
    if (parsed.error === "missing") {
      req.user = null;
      return next();
    }
    if (parsed.error === "malformed") {
      return sendAuthError(res, "malformed");
    }
  
    const payload = verifyToken(parsed.token);
    if (payload.error) {
      return sendAuthError(res, payload.error);
    }
  
    req.user = payload;
    next();
  }
  
  // Sign a token for a user
  export function signToken(email, expiresInSeconds) {
    return jwt.sign({ email }, process.env.JWT_SECRET, {
      expiresIn: expiresInSeconds,
    });
  }
  