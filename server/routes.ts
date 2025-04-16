import express, { type Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertUserSchema,
  insertProgressSchema,
  insertTipSchema
} from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(app: Express): Promise<Server> {
  // API Routes
  const apiRouter = express.Router();
  
  // User routes
  apiRouter.post("/users", async (req: Request, res: Response) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });
  
  apiRouter.post("/users/wallet", async (req: Request, res: Response) => {
    try {
      const { userId, walletAddress } = z.object({
        userId: z.number(),
        walletAddress: z.string()
      }).parse(req.body);
      
      const updatedUser = await storage.updateUserWallet(userId, walletAddress);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Failed to update wallet" });
    }
  });
  
  apiRouter.get("/users/wallet/:address", async (req: Request, res: Response) => {
    try {
      const { address } = req.params;
      const user = await storage.getUserByWalletAddress(address);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user by wallet address" });
    }
  });
  
  // Lesson routes
  apiRouter.get("/lessons", async (_req: Request, res: Response) => {
    try {
      const lessons = await storage.getLessons();
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ message: "Failed to get lessons" });
    }
  });
  
  apiRouter.get("/lessons/:id", async (req: Request, res: Response) => {
    try {
      const lessonId = parseInt(req.params.id);
      const lesson = await storage.getLesson(lessonId);
      
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      
      res.json(lesson);
    } catch (error) {
      res.status(500).json({ message: "Failed to get lesson" });
    }
  });
  
  // Progress routes
  apiRouter.get("/progress/:userId", async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      const progress = await storage.getProgressForUser(userId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ message: "Failed to get progress" });
    }
  });
  
  apiRouter.post("/progress", async (req: Request, res: Response) => {
    try {
      const progressData = insertProgressSchema.parse(req.body);
      
      // Check if progress already exists
      const existingProgress = await storage.getProgressForLesson(
        progressData.userId,
        progressData.lessonId
      );
      
      if (existingProgress) {
        // Update existing progress
        // Ensure we have valid values for percentComplete and completed
        // If values are not provided in progressData, use existing values from the database
        const percentComplete: number = 
          progressData.percentComplete !== undefined ? 
          Number(progressData.percentComplete) : 
          (existingProgress.percentComplete || 0);
          
        const completed: boolean = 
          progressData.completed !== undefined ? 
          Boolean(progressData.completed) : 
          (existingProgress.completed || false);
          
        const updatedProgress = await storage.updateProgress(
          existingProgress.id,
          percentComplete,
          completed
        );
        return res.json(updatedProgress);
      }
      
      // Create new progress
      const progress = await storage.createProgress(progressData);
      res.status(201).json(progress);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Failed to create/update progress" });
    }
  });
  
  // Tip routes
  apiRouter.post("/tips", async (req: Request, res: Response) => {
    try {
      const tipData = insertTipSchema.parse(req.body);
      const tip = await storage.createTip(tipData);
      res.status(201).json(tip);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Failed to create tip" });
    }
  });
  
  apiRouter.get("/tips/:userId", async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      const tips = await storage.getTipsForUser(userId);
      res.json(tips);
    } catch (error) {
      res.status(500).json({ message: "Failed to get tips" });
    }
  });
  
  // Analysis endpoint for audio input
  apiRouter.post("/analyze", async (req: Request, res: Response) => {
    try {
      // In a real implementation, this would use a music theory analysis library
      // For now, we'll provide mock responses based on the lesson context
      const { audioData, lessonId, targetNote } = z.object({
        audioData: z.string().optional(),
        lessonId: z.number(),
        targetNote: z.string().optional()
      }).parse(req.body);
      
      // Simple success response for demo purposes
      // In a real implementation, this would analyze the audio and provide feedback
      res.json({
        success: true,
        detectedPitch: targetNote || "C4",
        feedback: "Good job! Your pitch is accurate.",
        nextStep: "Try playing a different note."
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Failed to analyze audio" });
    }
  });
  
  // Register API routes
  app.use("/api", apiRouter);
  
  const httpServer = createServer(app);
  return httpServer;
}
