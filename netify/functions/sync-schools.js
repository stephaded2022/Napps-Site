const { Octokit } = require("@octokit/rest");
const Busboy = require("busboy");

const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
const REPO_OWNER = "stephaded2022";
const REPO_NAME = "Napps-Site";
const SCHOOL_FILE = "schools.json";
const EXEC_FILE = "executives.json";

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const busboy = Busboy({ headers: event.headers });
    const fields = {};
    let fileBuffer;

    await new Promise((resolve, reject) => {
      busboy.on("file", (name, file) => {
        const chunks = [];
        file.on("data", (data) => chunks.push(data));
        file.on("end", () => {
          fileBuffer = Buffer.concat(chunks);
          fields[name] = "uploaded-file.png"; // placeholder filename
        });
      });

      busboy.on("field", (name, value) => {
        fields[name] = value;
      });

      busboy.on("finish", resolve);
      busboy.on("error", reject);

      busboy.write(event.body, event.isBase64Encoded ? "base64" : "binary");
      busboy.end();
    });

    // Example: upload file to GitHub repo (images folder)
    if (fileBuffer) {
      await octokit.repos.createOrUpdateFileContents({
        owner: REPO_OWNER,
        repo: REPO_NAME,
        path: `images/${Date.now()}-${fields.type}.png`,
        message: `Uploaded image for ${fields.type}`,
        content: fileBuffer.toString("base64"),
      });
    }

    // Then proceed with your existing JSON update logic (schools.json or executives.json)
    // using the `fields` object for text inputs.

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Registration submitted with image!" }),
    };

  } catch (error) {
    console.error("Error handling upload:", error);
    return { statusCode: 500, body: JSON.stringify({ error: "Upload failed" }) };
  }
};