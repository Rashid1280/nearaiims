const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      // only needed for email/password accounts; Google users have none
      required: function () {
        return !this.googleId;
      },
    },
    phone: {
      type: String,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true, // lets many users have no googleId without clashing
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

module.exports = User;
