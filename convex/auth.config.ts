import type { AuthConfig } from "convex/server";
export default {
  providers: [
    {
      type: "customJwt",
      algorithm: "RS256",
      issuer: process.env.CONVEX_CLOUD_URL!,
      applicationID: "campusride",
      jwks: process.env.RIDE_JWKS!,
    },
  ],
} satisfies AuthConfig;
