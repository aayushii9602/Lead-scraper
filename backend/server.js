import express from "express";
import multer from "multer";
import csv from "fast-csv";
import fs from "fs";
import axios from "axios";
import * as cheerio from "cheerio";
import cors from "cors";
import playwright from "playwright";
import { OpenRouter } from "@openrouter/sdk";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
const upload = multer({ dest: "uploads/" });

const openrouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function summarizeText(text) {
  try {
    const stream = await openrouter.chat.send({
      model: "meta-llama/llama-3.3-70b-instruct:free",
      messages: [
        {
          role: "user",
          content: `I will give you a company's website content. Based on that, write an email opener that starts exactly with: "I was on your site and saw "

Write describing something specific about the company based on the input.
Do NOT add anything else.
DO NOT write about discounts or sale.
WRITE solely about the company.

Here’s the input:
${text}`,
        },
      ],
      stream: false,
    });

    return stream.choices[0].message.content;
  } catch (err) {
    console.error("Summarization error:", err);
    return "Error generating summary";
  }
}

app.post("/process", upload.single("file"), async (req, res) => {
  const { websiteColumn } = req.body;
  const filePath = req.file.path;

  const rows = [];
  fs.createReadStream(filePath)
    .pipe(csv.parse({ headers: true }))
    .on("data", (row) => rows.push(row))
    .on("end", async () => {
      for (const row of rows) {
        const url = row[websiteColumn];

        try {
          const browser = await playwright.chromium.launch({ headless: false });
          const page = await browser.newPage();

          await page.goto(url, {
            timeout: 30000,
            waitUntil: "domcontentloaded",
          });

          const text = await page.evaluate(() => document.body.innerText);

          await browser.close();

          const scraped = text.slice(0, 5000);
          row["scraped_content"] = scraped;
          row["summary"] = await summarizeText(scraped);
        } catch (err) {
          console.log("ERRORS", err);
          row["scraped_content"] = "Error scraping website";
        }
      }

      const output = "output.csv";
      const ws = fs.createWriteStream(output);

      csv
        .write(rows, { headers: true })
        .pipe(ws)
        .on("finish", () => {
          res.download(output);
        });
    });
});

app.listen(4000, () => console.log("Server running on http://localhost:4000"));
