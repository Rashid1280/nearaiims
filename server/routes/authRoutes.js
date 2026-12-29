const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const AppError = require("../utils/AppError");
const setAuthCookie = require("../utils/setAuthCookie");
const { OAuth2Client } = require("google-auth-library");
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const router = express.Router();

//REGISTER A USER
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // check for a duplicate first so we can return a clean, specific message instead of letting MongoDB throw its own duplicate-key error
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(
        new AppError("An account with that email already exists", 409),
      );
    }

    // 10 salt rounds - increase in rounds also increase security but speed gets slower
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({ name, email, passwordHash, phone });

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
});

//LOGIN A USER
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return next(new AppError("Invalid email or password", 401));
    }

    // Google-only account: no password exists, so point them to Google
    if (!user.passwordHash) {
      return next(
        new AppError(
          "This account uses Google sign-in. Please use Continue with Google.",
          401,
        ),
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return next(new AppError("Invalid email or password", 401));
    }

    setAuthCookie(res, user._id);

    res.status(200).json({
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    next(error);
  }
});

// GOOGLE LOGIN: frontend sends the ID token Google gave it
router.post("/google", async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return next(new AppError("Google credential is required", 400));
    }

    // verifyIdToken checks the signature, expiry, issuer and audience
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return next(new AppError("Invalid Google token", 401));
    }

    const { sub, email, email_verified, name } = payload;
    if (!email_verified) {
      return next(new AppError("Google email is not verified", 401));
    }

    // 1) returning Google user  2) existing email account  3) brand new user
    let user = await User.findOne({ googleId: sub });
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        user.googleId = sub; // link Google to the existing account
        await user.save();
      } else {
        user = await User.create({ name, email, googleId: sub });
      }
    }

    setAuthCookie(res, user._id);
    res.status(200).json({
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    next(error);
  }
});

// LOGOUT — clears the auth cookie
router.post("/logout", (req, res) => {
  const isProduction = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  });
  res.status(200).json({ message: "Logged out" });
});

//DASHBOARD AFTER LOGIN
router.get("/me", requireAuth, (req, res) => {
  // requireAuth already found the user and attached it to req.user -
  // nothing left to do here
  res.status(200).json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
  });
});

module.exports = router;
