import { Router } from "express";
import {
  login,
  register,
  uploadProfilePicture,
  updateUserProfile,
  downloadProfile,
  getUserAndProfile,
  updateProfileData,
  getAllUserProfile,
  sendConnectionRequest,
  getMyConnectionsRequests,
  whatAreMyConnections,
  acceptConnectionRequest,
} from "../controllers/user.controller.js";
import multer from "multer";
import auth from "../middleware/auth.js";

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage: storage });

// Public routes
router.route("/register").post(register);
router.route("/login").post(login);

// Protected routes
router.route("/update_profile_picture").post(auth, upload.single("profile_picture"), uploadProfilePicture);
router.route("/user_update").post(auth, updateUserProfile);
router.route("/get_user_and_profile").get(auth, getUserAndProfile);
router.route("/update_profile_data").post(auth, updateProfileData);
router.route("/get_all_user_profile").get(getAllUserProfile);
router.route("/user/download_resume").get(auth, downloadProfile);
router.route("/user/send_connection_request").post(auth, sendConnectionRequest);
router.route("/user/get_my_connections_requests").get(auth, getMyConnectionsRequests);
router.route("/user/what_are_my_connections").get(auth, whatAreMyConnections);
router.route("/user/accept_connection_request").post(auth, acceptConnectionRequest);

export default router;
