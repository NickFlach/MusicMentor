import { 
  users, type User, type InsertUser,
  lessons, type Lesson, type InsertLesson,
  progress, type Progress, type InsertProgress,
  tips, type Tip, type InsertTip
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

// Storage interface definition
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByWalletAddress(walletAddress: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserWallet(id: number, walletAddress: string): Promise<User | undefined>;
  
  // Lesson operations
  getLessons(): Promise<Lesson[]>;
  getLesson(id: number): Promise<Lesson | undefined>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;
  
  // Progress operations
  getProgressForUser(userId: number): Promise<Progress[]>;
  getProgressForLesson(userId: number, lessonId: number): Promise<Progress | undefined>;
  createProgress(progress: InsertProgress): Promise<Progress>;
  updateProgress(id: number, percentComplete: number, completed: boolean): Promise<Progress | undefined>;
  
  // Tip operations
  getTipsForUser(userId: number): Promise<Tip[]>;
  createTip(tip: InsertTip): Promise<Tip>;
}

// In-memory storage implementation
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private lessons: Map<number, Lesson>;
  private progress: Map<number, Progress>;
  private tips: Map<number, Tip>;
  
  private userIdCounter: number;
  private lessonIdCounter: number;
  private progressIdCounter: number;
  private tipIdCounter: number;

  constructor() {
    this.users = new Map();
    this.lessons = new Map();
    this.progress = new Map();
    this.tips = new Map();
    
    this.userIdCounter = 1;
    this.lessonIdCounter = 1;
    this.progressIdCounter = 1;
    this.tipIdCounter = 1;
    
    // Initialize with sample lessons
    this.initializeLessons();
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  
  async getUserByWalletAddress(walletAddress: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.walletAddress === walletAddress
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: now,
      walletAddress: insertUser.walletAddress ?? null,
      experienceLevel: insertUser.experienceLevel ?? null
    };
    this.users.set(id, user);
    return user;
  }
  
  async updateUserWallet(id: number, walletAddress: string): Promise<User | undefined> {
    const user = await this.getUser(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, walletAddress };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Lesson operations
  async getLessons(): Promise<Lesson[]> {
    return Array.from(this.lessons.values()).sort((a, b) => a.order - b.order);
  }

  async getLesson(id: number): Promise<Lesson | undefined> {
    return this.lessons.get(id);
  }

  async createLesson(insertLesson: InsertLesson): Promise<Lesson> {
    const id = this.lessonIdCounter++;
    const lesson: Lesson = { ...insertLesson, id };
    this.lessons.set(id, lesson);
    return lesson;
  }

  // Progress operations
  async getProgressForUser(userId: number): Promise<Progress[]> {
    return Array.from(this.progress.values()).filter(
      (progress) => progress.userId === userId
    );
  }

  async getProgressForLesson(userId: number, lessonId: number): Promise<Progress | undefined> {
    return Array.from(this.progress.values()).find(
      (progress) => progress.userId === userId && progress.lessonId === lessonId
    );
  }

  async createProgress(insertProgress: InsertProgress): Promise<Progress> {
    const id = this.progressIdCounter++;
    const now = new Date();
    const progress: Progress = { 
      ...insertProgress, 
      id, 
      lastAccessedAt: now,
      percentComplete: insertProgress.percentComplete ?? null,
      completed: insertProgress.completed ?? null
    };
    this.progress.set(id, progress);
    return progress;
  }

  async updateProgress(id: number, percentComplete: number, completed: boolean): Promise<Progress | undefined> {
    const existingProgress = this.progress.get(id);
    if (!existingProgress) return undefined;
    
    const now = new Date();
    const updatedProgress: Progress = { 
      ...existingProgress, 
      percentComplete, 
      completed,
      lastAccessedAt: now 
    };
    
    this.progress.set(id, updatedProgress);
    return updatedProgress;
  }

  // Tip operations
  async getTipsForUser(userId: number): Promise<Tip[]> {
    return Array.from(this.tips.values()).filter(
      (tip) => tip.userId === userId
    );
  }

  async createTip(insertTip: InsertTip): Promise<Tip> {
    const id = this.tipIdCounter++;
    const now = new Date();
    const tip: Tip = { 
      ...insertTip, 
      id, 
      timestamp: now 
    };
    this.tips.set(id, tip);
    return tip;
  }
  
  // Initialize with some default lessons
  private initializeLessons() {
    const sampleLessons: InsertLesson[] = [
      {
        title: "Basics of Music Notation",
        description: "Learn the fundamentals of reading and writing music notation.",
        durationMinutes: 15,
        difficulty: "beginner",
        order: 1,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "The Musical Staff",
              content: "The five-line staff is the foundation of written music. Each line and space represents a different pitch.",
              interactive: true
            },
            {
              title: "Note Values",
              content: "Notes have different durations, from whole notes to sixteenth notes and beyond.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Understanding Scales",
        description: "Explore major and minor scales and their importance in music.",
        durationMinutes: 20,
        difficulty: "beginner",
        order: 2,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Major Scales",
              content: "Major scales have a bright, happy sound and follow a specific pattern of whole and half steps.",
              interactive: true
            },
            {
              title: "Minor Scales",
              content: "Minor scales have a more melancholic sound and come in three varieties: natural, harmonic, and melodic.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Chord Construction",
        description: "Learn how to build and understand different chord types.",
        durationMinutes: 25,
        difficulty: "intermediate",
        order: 3,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Triads",
              content: "Triads are three-note chords built from the root, third, and fifth.",
              interactive: true
            },
            {
              title: "Seventh Chords",
              content: "Seventh chords add a fourth note to the triad, creating richer harmonies.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Rhythm Fundamentals",
        description: "Master the basics of rhythm, meter, and time signatures.",
        durationMinutes: 18,
        difficulty: "beginner",
        order: 4,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Time Signatures",
              content: "Time signatures tell you how many beats are in each measure and which note value gets one beat.",
              interactive: true
            },
            {
              title: "Rhythm Patterns",
              content: "Learn common rhythm patterns and how to count them properly.",
              interactive: true
            }
          ]
        })
      }
    ];
    
    sampleLessons.forEach(lesson => {
      const id = this.lessonIdCounter++;
      this.lessons.set(id, { ...lesson, id });
    });
  }
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }
  
  async getUserByWalletAddress(walletAddress: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.walletAddress, walletAddress));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }
  
  async updateUserWallet(id: number, walletAddress: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ walletAddress })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Lesson operations
  async getLessons(): Promise<Lesson[]> {
    return db.select().from(lessons).orderBy(lessons.order);
  }

  async getLesson(id: number): Promise<Lesson | undefined> {
    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id));
    return lesson || undefined;
  }

  async createLesson(insertLesson: InsertLesson): Promise<Lesson> {
    const [lesson] = await db
      .insert(lessons)
      .values(insertLesson)
      .returning();
    return lesson;
  }

  // Progress operations
  async getProgressForUser(userId: number): Promise<Progress[]> {
    return db.select().from(progress).where(eq(progress.userId, userId));
  }

  async getProgressForLesson(userId: number, lessonId: number): Promise<Progress | undefined> {
    const [progressEntry] = await db
      .select()
      .from(progress)
      .where(and(
        eq(progress.userId, userId),
        eq(progress.lessonId, lessonId)
      ));
    return progressEntry || undefined;
  }

  async createProgress(insertProgress: InsertProgress): Promise<Progress> {
    const [progressEntry] = await db
      .insert(progress)
      .values(insertProgress)
      .returning();
    return progressEntry;
  }

  async updateProgress(id: number, percentComplete: number, completed: boolean): Promise<Progress | undefined> {
    const now = new Date();
    const [progressEntry] = await db
      .update(progress)
      .set({ 
        percentComplete, 
        completed,
        lastAccessedAt: now 
      })
      .where(eq(progress.id, id))
      .returning();
    return progressEntry || undefined;
  }

  // Tip operations
  async getTipsForUser(userId: number): Promise<Tip[]> {
    return db.select().from(tips).where(eq(tips.userId, userId));
  }

  async createTip(insertTip: InsertTip): Promise<Tip> {
    const [tip] = await db
      .insert(tips)
      .values(insertTip)
      .returning();
    return tip;
  }

  // Helper method to seed initial data
  async seedInitialData() {
    // Check if we already have lessons
    const existingLessons = await db.select().from(lessons);
    if (existingLessons.length > 0) {
      console.log('Database already seeded, skipping initialization');
      return;
    }

    console.log('Seeding initial data...');
    
    const sampleLessons: InsertLesson[] = [
      {
        title: "Basics of Music Notation",
        description: "Learn the fundamentals of reading and writing music notation.",
        durationMinutes: 15,
        difficulty: "beginner",
        order: 1,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "The Musical Staff",
              content: "The five-line staff is the foundation of written music. Each line and space represents a different pitch.",
              interactive: true
            },
            {
              title: "Note Values",
              content: "Notes have different durations, from whole notes to sixteenth notes and beyond.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Understanding Scales",
        description: "Explore major and minor scales and their importance in music.",
        durationMinutes: 20,
        difficulty: "beginner",
        order: 2,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Major Scales",
              content: "Major scales have a bright, happy sound and follow a specific pattern of whole and half steps.",
              interactive: true
            },
            {
              title: "Minor Scales",
              content: "Minor scales have a more melancholic sound and come in three varieties: natural, harmonic, and melodic.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Chord Construction",
        description: "Learn how to build and understand different chord types.",
        durationMinutes: 25,
        difficulty: "intermediate",
        order: 3,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Triads",
              content: "Triads are three-note chords built from the root, third, and fifth.",
              interactive: true
            },
            {
              title: "Seventh Chords",
              content: "Seventh chords add a fourth note to the triad, creating richer harmonies.",
              interactive: true
            }
          ]
        })
      },
      {
        title: "Rhythm Fundamentals",
        description: "Master the basics of rhythm, meter, and time signatures.",
        durationMinutes: 18,
        difficulty: "beginner",
        order: 4,
        contentJson: JSON.stringify({
          sections: [
            {
              title: "Time Signatures",
              content: "Time signatures tell you how many beats are in each measure and which note value gets one beat.",
              interactive: true
            },
            {
              title: "Rhythm Patterns",
              content: "Learn common rhythm patterns and how to count them properly.",
              interactive: true
            }
          ]
        })
      }
    ];
    
    // Insert all lessons at once
    await db.insert(lessons).values(sampleLessons);
    console.log('Initial data seeding complete');
  }
}

// Initialize the storage with the database implementation
export const storage = new DatabaseStorage();
