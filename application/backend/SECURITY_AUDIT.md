# GatorAid Security Self Audit

## Security Practices + Findings

A security self audit was performed for the following: Node.js, Express, and MySQL backend. These took into account authentication, as well as db + api + user info security.

**Authentication and Password Security:** Bcrypt was chosen to hash a user's password using 12 salts, using signed JWTs with an expiresIn value of 8h. Session cookies are only http, have strict SameSite policy, and they also need https connection for production.

**Database Security:** Parameterization with SQL helps mitigate SQL injection during operations pertaining to account databases. Credentials are fetched from environment variables, with env ignored, as it should be. Integration testing involves a dedicated test database to protect from potential unwanted changes to the databse. We also audited privileges for the database, however constant reinforcement of the access policy with least privilege still needs to be done.

**Security Enhancements:** We implemented rate limited for both registering and for login using the express-rate-limit module which protects against certain breaches, as password guessing and spamming is mitigated with this add on. Integration testing was solely added to check for any http 429 response status codes when the limit of requests is surpassed.

**Remaining Risks and Recommendations:** Future improvements shall include stronger CSRF protections, server-side session revocation, continued SQL query reviews, and security monitoring. Production deployments should enforce HTTPS, maintain restricted database permissions, and use a shared rate-limit store if multiple backend instances are deployed.

## Conclusion

GatorAid demonstrates several established security practices and also has gained additional protection against authentication abuse and unauthorized cross origin browser access, and continued testing/security reviews are recommended to be under way as the application evolves.