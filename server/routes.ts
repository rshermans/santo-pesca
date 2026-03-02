import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // High Scores API
  app.get(api.highScores.list.path, async (req, res) => {
    const scores = await storage.getHighScores();
    res.json(scores);
  });

  app.post(api.highScores.create.path, async (req, res) => {
    try {
      const input = api.highScores.create.input.parse(req.body);
      const score = await storage.createHighScore(input);
      res.status(201).json(score);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Questions API
  app.get(api.questions.list.path, async (req, res) => {
    const questions = await storage.getQuestions();
    res.json(questions);
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingQuestions = await storage.getQuestions();
  if (existingQuestions.length === 0) {
    const initialQuestions = [
      {
        type: 'quiz',
        question: "Qual peixe simboliza a traição por se camuflar?",
        options: ["Polvo", "Roncador", "Voador", "Pegador"],
        correctAnswer: "Polvo",
        points: 50
      },
      {
        type: 'quiz',
        question: "O peixe Rémora é pequeno, mas simboliza o quê?",
        options: ["Força e Orientação", "Vaidade", "Preguiça", "Gula"],
        correctAnswer: "Força e Orientação",
        points: 50
      },
      {
        type: 'quiz',
        question: "O peixe Torpedo dá descargas elétricas. O que ele representa?",
        options: ["Energia para acordar os dormentes", "Perigo mortal", "Luz no fundo do mar", "Velocidade"],
        correctAnswer: "Energia para acordar os dormentes",
        points: 50
      },
      {
        type: 'quiz',
        question: "O peixe Quatro-olhos vigia o quê?",
        options: ["O céu e o mar (Cima e Baixo)", "A frente e atrás", "Os amigos e inimigos", "A comida e o perigo"],
        correctAnswer: "O céu e o mar (Cima e Baixo)",
        points: 50
      },
      {
        type: 'quiz',
        question: "Qual o defeito do peixe Voador?",
        options: ["Vaidade e Ambição", "Preguiça", "Inveja", "Ira"],
        correctAnswer: "Vaidade e Ambição",
        points: 50
      },
       {
        type: 'quiz',
        question: "O Roncador é criticado por Santo António porquê?",
        options: ["Faz muito barulho e é arrogante", "Dorme muito", "Come demais", "É feio"],
        correctAnswer: "Faz muito barulho e é arrogante",
        points: 50
      }
    ];

    for (const q of initialQuestions) {
      await storage.createQuestion(q);
    }
    console.log("Database seeded with initial questions");
  }
}
