const express = require("express");
const multer = require("multer");
const csv = require("fast-csv");
const fs = require("fs");
const axios = require("axios");
const cheerio = require("cheerio");
const cors = require("cors");
const playwright = require("playwright");

const app = express();
app.use(cors());
const upload = multer({ dest: "uploads/" });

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

          row["scraped_content"] = text.slice(0, 5000);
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
