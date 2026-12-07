const mongoose = require("mongoose");

const Ledger = require("../models/Ledger");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const generateToken = require("../utils/generateToken");

const registerUser = async (req, res, next) => {
  let session;

  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    session = await mongoose.startSession();

    let user;
    let wallet;

    await session.withTransaction(async () => {
      [user] = await User.create([{ name, email, password }], { session });

      [wallet] = await Wallet.create([{ user: user._id }], { session });

      await Ledger.create(
        [
          {
            user: user._id,
            wallet: wallet._id,
            transactionType: "INITIAL",
            amount: wallet.balance,
            balanceBefore: 0,
            balanceAfter: wallet.balance,
            description: "Initial virtual wallet funding",
          },
        ],
        { session },
      );
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    return next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
};
