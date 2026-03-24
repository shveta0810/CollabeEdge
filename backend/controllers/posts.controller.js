import User from "../models/user.model.js";
import Post from "../models/posts.model.js";
import Comment from "../models/comments.model.js";

export const activeCheck = async (req, res) => {
  return res.status(200).json({ message: "active" });
};

export const createPost = async (req, res) => {
  try {
    const post = new Post({
      userId: req.user._id,
      body: req.body.body,
      media: req.file != undefined ? req.file.filename : "",
      fileType: req.file != undefined ? req.file.mimetype.split("/")[1] : "",
    });

    await post.save();

    // Populate user data before returning
    const populatedPost = await Post.findById(post._id).populate(
      "userId",
      "name username email profilePicture"
    );

    return res.status(200).json({ message: "Post created successfully", post: populatedPost });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Error creating post",
        error: error.message,
      });
  }
};

export const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("userId", "name username email profilePicture")
      .sort({ createdAt: -1 });
    return res.status(200).json({ posts });
  } catch (error) {
    return res.status(500).json({ message: "Error fetching posts", error: error.message });
  }
};

export const deletePost = async (req, res) => {
  const { post_id } = req.body;
  try {
    const post = await Post.findOne({ _id: post_id });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You are not authorized to delete this post" });
    }

    await Post.deleteOne({ _id: post_id });
    // Also delete associated comments
    await Comment.deleteMany({ postId: post_id });

    return res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Error deleting post", error: error.message });
  }
};

export const get_comments_by_post = async (req, res) => {
  const { post_id } = req.query;
  try {
    const post = await Post.findOne({ _id: post_id });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comments = await Comment.find({ postId: post_id })
      .populate("userId", "name username profilePicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({ comments });
  } catch (error) {
    return res.status(500).json({ message: "Error fetching comments", error: error.message });
  }
};

export const deleteComment = async (req, res) => {
  const { comment_id } = req.body;
  try {
    const comment = await Comment.findOne({ _id: comment_id });
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }
    if (comment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You are not authorized to delete this comment" });
    }
    await Comment.deleteOne({ _id: comment_id });
    return res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Error deleting comment", error: error.message });
  }
};

export const increment_likes = async (req, res) => {
  const { post_id } = req.body;

  try {
    const post = await Post.findOne({ _id: post_id });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.likes = post.likes + 1;
    await post.save();
    return res.status(200).json({ message: "Likes incremented successfully", likes: post.likes });
  } catch (error) {
    return res.status(500).json({ message: "Error incrementing likes", error: error.message });
  }
};
