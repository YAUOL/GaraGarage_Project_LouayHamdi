import { createClerkClient } from "@clerk/clerk-sdk-node";

const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const authenticateUser2 = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "No token" });
    }

    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = await clerk.verifyToken(token);

    if (!decoded) {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }

    // decoded.sub = userId
    const user = await clerk.users.getUser(decoded.sub);

    req.user = {
      id: user.id,
      email: user.emailAddresses[0]?.emailAddress,
      firstName: user.firstName,
      lastName: user.lastName,
    };

    next();
  } catch (err) {
    console.error("Authentication error:", err);
    res.status(401).json({ success: false, message: "Authentication failed" });
  }
};

export { authenticateUser2 };
