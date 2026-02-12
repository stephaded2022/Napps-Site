const { Octokit } = require("@octokit/rest");

// Initialize GitHub API helper
const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN // Set this in Netlify UI: Site Settings > Env Variables
});

const REPO_OWNER = "your-github-username";
const REPO_NAME = "your-repo-name";
const FILE_PATH = "schools.json";

exports.handler = async (event) => {
  // Only allow POST requests from Netlify Forms
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    // 1. Get the form data from Netlify
    const payload = JSON.parse(event.body);
    const newSchool = payload.data; // This is the data from your register.html form

    // 2. Fetch the current schools.json from GitHub
    const { data: fileData } = await octokit.repos.getContent({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      path: FILE_PATH,
    });

    const currentSchools = JSON.parse(Buffer.from(fileData.content, "base64").toString());

    // 3. Format and add the new school
    const formattedEntry = {
      school: newSchool.school_name,
      location: newSchool.address,
      about: `Proprietor: ${newSchool.proprietor_name}`,
      image: newSchool.image_url || "https://via.placeholder.com/400x200",
      phone: newSchool.phone,
      newlyAdded: true,
      status: "pending" // Set to 'pending' until they pay the ₦3,000
    };

    // Add to the top of the list
    currentSchools.unshift(formattedEntry);

    // 4. Push the update back to GitHub
    await octokit.repos.createOrUpdateFileContents({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      path: FILE_PATH,
      message: `New Registration: ${formattedEntry.school}`,
      content: Buffer.from(JSON.stringify(currentSchools, null, 2)).toString("base64"),
      sha: fileData.sha, // Required by GitHub to verify the update
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "School added to list and site rebuild triggered!" }),
    };

  } catch (error) {
    console.error(error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to update school directory" }),
    };
  }
};