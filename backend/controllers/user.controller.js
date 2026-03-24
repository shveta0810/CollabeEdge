import User from "../models/user.model.js";
import Profile from "../models/profile.model.js";
import ConnectionRequest from "../models/connections.model.js";
import Post from "../models/posts.model.js";
import Comment from "../models/comments.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import fs from "fs";
import crypto from "crypto";

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const convertUserDataToPDF = async (userData) => {
  const doc = new PDFDocument();
  const outputPath = crypto.randomBytes(32).toString("hex") + ".pdf";
  const stream = fs.createWriteStream("uploads/" + outputPath);

  doc.pipe(stream);

  if (userData.userId.profilePicture && userData.userId.profilePicture !== 'default.jpg') {
    try {
      doc.image(`uploads/${userData.userId.profilePicture}`, {
        align: "center",
        width: 150,
      });
    } catch (e) {
      // Skip image if file doesn't exist
    }
  }
  doc.fontSize(14).text(`Name: ${userData.userId.name}`);
  doc.fontSize(14).text(`Email: ${userData.userId.email}`);
  doc.fontSize(14).text(`Username: ${userData.userId.username}`);
  doc.fontSize(14).text(`Bio: ${userData.bio || 'N/A'}`);
  doc.fontSize(14).text(`Current Position: ${userData.currentposition || 'N/A'}`);
  doc.fontSize(14).text(`Past Work:`);
  if (userData.pastWork && userData.pastWork.length > 0) {
    userData.pastWork.forEach((work) => {
      doc.fontSize(12).text(`  Company: ${work.company}`);
      doc.fontSize(12).text(`  Position: ${work.position}`);
      doc.fontSize(12).text(`  Duration: ${work.years}`);
      doc.moveDown(0.5);
    });
  }

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on("finish", () => resolve(outputPath));
    stream.on("error", reject);
  });
};

export const register = async (req, res) => {
  try {
    const { name, email, password, username } = req.body;
    if (!name || !email || !password || !username) {
      return res
        .status(400)
        .json({ message: "Please provide name, email, username and password" });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.status(400).json({ message: "User with this email or username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      username,
    });

    await newUser.save();

    const profile = new Profile({ userId: newUser._id });
    await profile.save();

    const token = generateToken(newUser._id);

    return res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        username: newUser.username,
        profilePicture: newUser.profilePicture,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error registering user", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Please provide email and password" });

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id);

    return res.json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error logging in", error: error.message });
  }
};

export const uploadProfilePicture = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    user.profilePicture = req.file.filename;
    await user.save();

    return res.json({
      message: "Profile picture uploaded successfully",
      profilePicture: user.profilePicture,
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error uploading profile picture",
        error: error.message,
      });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const newUserData = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const { username, email } = newUserData;

    if (username || email) {
      const query = [];
      if (username) query.push({ username });
      if (email) query.push({ email });

      const existingUser = await User.findOne({ $or: query });
      if (existingUser && String(existingUser._id) !== String(user._id)) {
        return res
          .status(400)
          .json({ message: "Username or email already in use" });
      }
    }

    Object.assign(user, newUserData);
    await user.save();
    return res.json({ message: "Profile updated successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error updating profile", error: error.message });
  }
};

export const getUserAndProfile = async (req, res) => {
  try {
    const userProfile = await Profile.findOne({ userId: req.user._id }).populate(
      "userId",
      "name email username profilePicture",
    );

    if (!userProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    res.json(userProfile);
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error fetching user and profile",
        error: error.message,
      });
  }
};

export const updateProfileData = async (req, res) => {
  try {
    const newProfileData = req.body;

    const profile_to_update = await Profile.findOne({
      userId: req.user._id,
    });

    if (!profile_to_update) {
      return res.status(404).json({ message: "Profile not found" });
    }

    Object.assign(profile_to_update, newProfileData);
    await profile_to_update.save();

    return res.json({ message: "Profile data updated successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error updating profile data", error: error.message });
  }
};

export const getAllUserProfile = async (req, res) => {
  try {
    const profiles = await Profile.find().populate(
      "userId",
      "name email username profilePicture",
    );
    return res.json({ profiles });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error fetching all user profiles",
        error: error.message,
      });
  }
};

export const downloadProfile = async (req, res) => {
  try {
    const user_id = req.query.id || req.user._id;

    const userProfiles = await Profile.findOne({ userId: user_id }).populate(
      "userId",
      "name email username profilePicture",
    );

    if (!userProfiles) {
      return res.status(404).json({ message: "Profile not found" });
    }

    let outputPath = await convertUserDataToPDF(userProfiles);

    return res.json({ pdf: outputPath });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error downloading profile", error: error.message });
  }
};

export const sendConnectionRequest = async (req, res) => {
  const { connectionId } = req.body;
  try {
    const connectionUser = await User.findById(connectionId);
    if (!connectionUser) {
      return res.status(404).json({ message: "Connection user not found" });
    }

    if (String(req.user._id) === String(connectionId)) {
      return res.status(400).json({ message: "Cannot connect with yourself" });
    }

    const existingRequest = await ConnectionRequest.findOne({
      $or: [
        { userId: req.user._id, connectionId: connectionUser._id },
        { userId: connectionUser._id, connectionId: req.user._id },
      ],
    });

    if (existingRequest) {
      return res
        .status(400)
        .json({ message: "Connection request already sent" });
    }

    const request = new ConnectionRequest({
      userId: req.user._id,
      connectionId: connectionUser._id,
    });

    await request.save();
    return res.json({ message: "Connection request sent successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error sending connection request",
        error: error.message,
      });
  }
};

export const getMyConnectionsRequests = async (req, res) => {
  try {
    const connections = await ConnectionRequest
      .find({ connectionId: req.user._id, status_accepted: null })
      .populate("userId", "name email username profilePicture");
    return res.json({ connections });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error fetching connection requests",
        error: error.message,
      });
  }
};

export const whatAreMyConnections = async (req, res) => {
  try {
    const connections = await ConnectionRequest
      .find({
        $or: [
          { userId: req.user._id, status_accepted: true },
          { connectionId: req.user._id, status_accepted: true },
        ],
      })
      .populate("userId", "name email username profilePicture")
      .populate("connectionId", "name email username profilePicture");
    return res.json({ connections });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error fetching connections", error: error.message });
  }
};

export const acceptConnectionRequest = async (req, res) => {
  const { requestId, action_type } = req.body;
  try {
    const connection = await ConnectionRequest.findOne({ _id: requestId });
    if (!connection) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    // Only the recipient can accept/reject
    if (String(connection.connectionId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not authorized to accept this request" });
    }

    if (action_type === "accept") {
      connection.status_accepted = true;
    } else {
      connection.status_accepted = false;
    }
    await connection.save();

    return res.json({
      message: `Connection request ${action_type}ed successfully`,
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error accepting connection request",
        error: error.message,
      });
  }
};

export const commentPost = async (req, res) => {
  const { post_id, commentBody } = req.body;
  try {
    const post = await Post.findOne({ _id: post_id });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = new Comment({
      userId: req.user._id,
      postId: post_id,
      body: commentBody,
    });

    await comment.save();

    return res.status(200).json({ message: "Comment added successfully", comment });
  } catch (error) {
    return res.status(500).json({ message: "Error commenting on post", error: error.message });
  }
};
