import { highScores, questions, type InsertHighScore, type Question } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getHighScores(): Promise<typeof highScores.$inferSelect[]>;
  createHighScore(score: InsertHighScore): Promise<typeof highScores.$inferSelect>;
  getQuestions(): Promise<Question[]>;
  createQuestion(question: typeof questions.$inferInsert): Promise<Question>;
}

export class DatabaseStorage implements IStorage {
  async getHighScores(): Promise<typeof highScores.$inferSelect[]> {
    return await db.select()
      .from(highScores)
      .orderBy(desc(highScores.score))
      .limit(10);
  }

  async createHighScore(score: InsertHighScore): Promise<typeof highScores.$inferSelect> {
    const existing = await db.select()
      .from(highScores)
      .where(eq(highScores.playerName, score.playerName))
      .limit(1);

    if (existing.length > 0) {
      if (score.score > existing[0].score) {
        const [updated] = await db.update(highScores)
          .set({ score: score.score })
          .where(eq(highScores.playerName, score.playerName))
          .returning();
        return updated;
      }
      return existing[0];
    }

    const [newScore] = await db.insert(highScores).values(score).returning();
    return newScore;
  }

  async getQuestions(): Promise<Question[]> {
    return await db.select().from(questions);
  }

  async createQuestion(question: typeof questions.$inferInsert): Promise<Question> {
    const [newQuestion] = await db.insert(questions).values(question).returning();
    return newQuestion;
  }
}

export const storage = new DatabaseStorage();
