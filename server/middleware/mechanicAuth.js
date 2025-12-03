import mechanicModel from "../models/mechanic.js";
import { decryptPassword } from "../utils/passwordEncryption.js";

const authenticateMechanic = async (req, res, next) => {
  try {
    const mechanicId = req.headers["x-mechanic-id"];

    if (!mechanicId) {
      return res.status(401).json({
        success: false,
        message: "No mechanic authentication provided",
      });
    }

    const mechanic = await mechanicModel
      .findById(mechanicId)
      .populate("garageId", "name")
      .select("-password");

    if (!mechanic) {
      return res.status(401).json({
        success: false,
        message: "Mechanic not found",
      });
    }

    req.mechanic = {
      id: mechanic._id.toString(),
      name: mechanic.name,
      email: mechanic.email,
      garageId: mechanic.garageId?._id?.toString(),
      garageName: mechanic.garageId?.name,
    };

    next();
  } catch (error) {
    console.error("Mechanic authentication error:", error);
    return res.status(401).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

export { authenticateMechanic };
