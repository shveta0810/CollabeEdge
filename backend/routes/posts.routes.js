import express from "express";
import multer from "multer";
import {
  activeCheck,
  createPost,
  getAllPosts,
  deletePost,
  get_comments_by_post,
  deleteComment,
  increment_likes,
} from "../controllers/posts.controller.js";
import { commentPost } from "../controllers/user.controller.js";
import auth from "../middleware/auth.js";

const router = express.Router();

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
router.route("/").get(activeCheck);
router.route("/posts").get(getAllPosts);
router.route("/get_comments").get(get_comments_by_post);

// Protected routes
router.route("/post").post(auth, upload.single("media"), createPost);
router.route("/delete").delete(auth, deletePost);
router.route("/comment").post(auth, commentPost);
router.route("/delete_comment").delete(auth, deleteComment);
router.route("/increment_post_likes").post(auth, increment_likes);

export default router;
