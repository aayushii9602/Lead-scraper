import React, { useState } from "react";
import Papa from "papaparse";
import axios from "axios";

export default function App() {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [websiteColumn, setWebsiteColumn] = useState("");

  const handleFile = (e) => {
    const f = e.target.files[0];
    setFile(f);

    Papa.parse(f, {
      complete: (result) => {
        setHeaders(result.data[0]); // first row
      },
    });
  };

  const processCSV = async () => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("websiteColumn", websiteColumn);

    const response = await axios.post("http://localhost:4000/process", formData, {
      responseType: "blob",
    });

    const blob = new Blob([response.data], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "scraped.csv";
    a.click();
  };

  const styles = {
    wrapper: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      minHeight: "100vh",
      background: "#f5f7fa",
      padding: 20,
    },
    card: {
      background: "#fff",
      padding: "40px 50px",
      borderRadius: 12,
      width: 400,
      boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
      textAlign: "center",
    },
    title: {
      marginBottom: 20,
      fontSize: 22,
      fontWeight: "600",
      color: "#333",
    },
    input: {
      margin: "10px 0 20px 0",
      padding: 10,
      width: "100%",
      border: "1px solid #ccc",
      borderRadius: 8,
    },
    select: {
      marginTop: 10,
      padding: 10,
      width: "100%",
      borderRadius: 8,
      border: "1px solid #ccc",
      background: "#fff",
    },
    button: {
      marginTop: 20,
      padding: "12px 20px",
      width: "100%",
      background: "#4f46e5",
      border: "none",
      color: "#fff",
      fontSize: 16,
      borderRadius: 8,
      cursor: "pointer",
      transition: "0.2s",
    },
    buttonDisabled: {
      background: "#a5b4fc",
      cursor: "not-allowed",
    },
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <h2 style={styles.title}>CSV Website Scraper</h2>

        <input
          type="file"
          accept=".csv"
          onChange={handleFile}
          style={styles.input}
        />

        {headers.length > 0 && (
          <>
            <h4 style={{ textAlign: "left", marginBottom: 6 }}>Select Website Column</h4>
            <select
              onChange={(e) => setWebsiteColumn(e.target.value)}
              style={styles.select}
            >
              <option>Select column</option>
              {headers.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </>
        )}

        <button
          onClick={processCSV}
          disabled={!websiteColumn}
          style={{
            ...styles.button,
            ...(websiteColumn ? {} : styles.buttonDisabled),
          }}
        >
          Scrape Websites
        </button>
      </div>
    </div>
  );
}
