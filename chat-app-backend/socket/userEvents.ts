import { Server, Socket } from "socket.io";
import User from "../modals/User";
import { generateAccessToken } from "../utils/token";

interface UpdateProfileData {
  name?: string;
  avatar?: string;
}

export function registerUserEvents(_io: Server, socket: Socket) {
  socket.on("testSocket", () => {
    socket.emit("testSocket", { message: "Its working" });
  });

  /////// UPDATE PROFILE

  socket.on("updateProfile", async (data: UpdateProfileData) => {
    const userId = socket.data.userId as string | undefined;
    if (!userId) {
      socket.emit("updateProfile", { success: false, msg: "Unauthorized" });
      return;
    }

    try {
      const updates: Partial<UpdateProfileData> = {};

      // Validate name
      if (typeof data?.name === "string") {
        const trimmed = data.name.trim();
        if (!trimmed) {
          socket.emit("updateProfile", {
            success: false,
            msg: "Name cannot be empty",
          });
          return;
        }
        if (trimmed.length > 50) {
          socket.emit("updateProfile", {
            success: false,
            msg: "Name must be at most 50 characters",
          });
          return;
        }
        updates.name = trimmed;
      }

      // Validate avatar
      if (typeof data?.avatar === "string") {
        const avatar = data.avatar.trim();
        if (avatar.length > 0) {
          const looksLikeUrl = /^https?:\/\//i.test(avatar);
          if (!looksLikeUrl) {
            socket.emit("updateProfile", {
              success: false,
              msg: "Avatar must be a valid URL starting with http or https",
            });
            return;
          }
          updates.avatar = avatar;
        } else {
          // Allow explicit clearing of avatar
          updates.avatar = "";
        }
      }

      if (Object.keys(updates).length === 0) {
        socket.emit("updateProfile", {
          success: false,
          msg: "No valid fields to update",
        });
        return;
      }

      const updatedUser = await User.findByIdAndUpdate(userId, updates, {
        new: true,
      });

      if (!updatedUser) {
        socket.emit("updateProfile", { success: false, msg: "User not found" });
        return;
      }

      // Rotate access token after profile updates to keep client identity in sync
      const newAccessToken = generateAccessToken(updatedUser);

      socket.emit("updateProfile", {
        success: true,
        data: { token: newAccessToken },
        msg: "Profile updated successfully",
      });
    } catch {
      console.error("updateProfile failed");
      socket.emit("updateProfile", {
        success: false,
        msg: "Error updating profile",
      });
    }
  });

  /////// GET CONTACTS

  socket.on("getContacts", async () => {
    try {
      const currentUserId = socket.data.userId as string | undefined;
      if (!currentUserId) {
        socket.emit("getContacts", { success: false, msg: "Unauthorized" });
        return;
      }

      const users = await User.find(
        { _id: { $ne: currentUserId } },
        { password: 0, email: 0 }
      ).lean();

      const contacts = users.map((user: any) => ({
        id: user._id.toString(),
        name: user.name,
        avatar: user.avatar || "",
      }));

      socket.emit("getContacts", { success: true, data: contacts });
    } catch {
      console.error("getContacts failed");
      socket.emit("getContacts", {
        success: false,
        msg: "Failed to fetch contacts",
      });
    }
  });
}
