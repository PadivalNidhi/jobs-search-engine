const { isIndRecognisedSponsor } = require("./sponsors");

require("dotenv").config();

const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());

const PORT = 5000;

const SEARCH_KEYWORDS = [
  "frontend developer",
  "front-end developer",
  "front end developer",
  "web developer",
  "angular",
  "vue",
  "vue.js",
  "vuejs",
  "java",
  "java developer",
  "backend developer",
  "back-end developer",
  "software engineer",
  "full stack"
];

const PRIORITY_KEYWORDS = [
  "visa",
  "visa sponsorship",
  "sponsorship",
  "relocation",
  "relocation provided",
  "work permit",
  "work authorization",
  "highly skilled migrant",
  "kennismigrant"
];

function cleanText(value) {
  if (!value) return "";

  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function containsSearchKeyword(job) {
  const text = `
    ${job.title || ""}
    ${job.description || ""}
    ${job.location || ""}
    ${job.tags || ""}
  `.toLowerCase();

  return SEARCH_KEYWORDS.some((keyword) => text.includes(keyword.toLowerCase()));
}

function scoreJob(job) {
  const text = `
    ${job.title || ""}
    ${job.description || ""}
    ${job.location || ""}
    ${job.tags || ""}
  `.toLowerCase();

  let score = 0;

  PRIORITY_KEYWORDS.forEach((keyword) => {
    if (text.includes(keyword.toLowerCase())) {
      score += 3;
    }
  });

  SEARCH_KEYWORDS.forEach((keyword) => {
    if (text.includes(keyword.toLowerCase())) {
      score += 1;
    }
  });

  return score;
}

function dedupeJobs(jobs) {
  const seen = new Set();

  return jobs.filter((job) => {
    const key = `${job.company}-${job.title}-${job.location}-${job.url}`
      .toLowerCase()
      .trim();

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

/**
 * Existing external APIs
 */
async function fetchArbeitnowJobs() {
  try {
    const response = await axios.get("https://www.arbeitnow.com/api/job-board-api");

    return response.data.data
      .map((job) => ({
        source: "Arbeitnow",
        company: job.company_name,
        title: job.title,
        location: job.location,
        url: job.url,
        description: Array.isArray(job.tags) ? job.tags.join(" ") : "",
        tags: Array.isArray(job.tags) ? job.tags.join(" ") : "",
        type: "aggregated"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error("Arbeitnow error:", error.message);
    return [];
  }
}

async function fetchRemotiveJobs() {
  try {
    const response = await axios.get("https://remotive.com/api/remote-jobs");

    return response.data.jobs
      .map((job) => ({
        source: "Remotive",
        company: job.company_name,
        title: job.title,
        location: job.candidate_required_location || "Remote",
        url: job.url,
        description: cleanText(job.description || ""),
        tags: job.category || "",
        type: "aggregated"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error("Remotive error:", error.message);
    return [];
  }
}

async function fetchRemoteOKJobs() {
  try {
    const response = await axios.get("https://remoteok.com/api", {
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });

    return response.data
      .filter((job) => job && job.position)
      .map((job) => ({
        source: "RemoteOK",
        company: job.company,
        title: job.position,
        location: job.location || "Remote",
        url: job.url,
        description: Array.isArray(job.tags) ? job.tags.join(" ") : "",
        tags: Array.isArray(job.tags) ? job.tags.join(" ") : "",
        type: "aggregated"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error("RemoteOK error:", error.message);
    return [];
  }
}

function generateLinkedInLinks() {
  const locations = ["Belgium", "Netherlands", "France", "Germany"];

  const searches = [
    "frontend developer visa sponsorship relocation",
    "angular developer visa sponsorship relocation",
    "vue developer visa sponsorship relocation",
    "java backend developer visa sponsorship relocation",
    "software engineer visa sponsorship relocation"
  ];

  const links = [];

  locations.forEach((location) => {
    searches.forEach((searchText) => {
      links.push({
        source: "LinkedIn",
        company: "Multiple companies",
        title: `${searchText} in ${location}`,
        location,
        url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
          searchText
        )}&location=${encodeURIComponent(location)}`,
        description: `LinkedIn search link for ${searchText} jobs in ${location}.`,
        tags: searchText,
        type: "linkedin"
      });
    });
  });

  return links;
}

/**
 * Company career pages from your image
 */
const COMPANIES = [
  {
    name: "ASML",
    careerUrl: "https://www.asml.com/en/careers/find-your-job",
    searchUrl:
      "https://www.asml.com/en/careers/find-your-job?search=frontend%20developer",
    ats: {
      type: "smartrecruiters",
      companyId: "ASML1"
    }
  },
  {
    name: "Booking.com",
    careerUrl: "https://jobs.booking.com/",
    searchUrl:
      "https://jobs.booking.com/?keyword=frontend%20developer"
  },
  {
    name: "ING",
    careerUrl: "https://careers.ing.com/en/search-jobs",
    searchUrl:
      "https://careers.ing.com/en/search-jobs?keywords=frontend%20developer"
  },
  {
    name: "Philips",
    careerUrl: "https://www.careers.philips.com/global/en",
    searchUrl:
      "https://philips.wd3.myworkdayjobs.com/jobs-and-careers"
  },
  {
    name: "NXP Semiconductors",
    careerUrl: "https://www.nxp.com/company/about-nxp/careers:CAREERS",
    searchUrl:
      "https://nxp.wd3.myworkdayjobs.com/careers"
  },
  {
    name: "Adyen",
    careerUrl: "https://careers.adyen.com/vacancies",
    searchUrl:
      "https://careers.adyen.com/vacancies?query=frontend",
    ats: {
      type: "greenhouse",
      board: "adyen"
    }
  },
  {
    name: "Shell",
    careerUrl: "https://www.shell.com/careers.html",
    searchUrl:
      "https://shell.wd3.myworkdayjobs.com/ShellCareers"
  },
  {
    name: "Unilever",
    careerUrl: "https://careers.unilever.com/en/search-jobs",
    searchUrl:
      "https://careers.unilever.com/en/search-jobs?keywords=frontend%20developer"
  },
  {
    name: "AkzoNobel",
    careerUrl: "https://careers.akzonobel.com/go/All-Jobs/3998501/",
    searchUrl:
      "https://careers.akzonobel.com/search/?q=frontend%20developer"
  },
  {
    name: "Heineken",
    careerUrl: "https://careers.theheinekencompany.com/",
    searchUrl:
      "https://careers.theheinekencompany.com/Job-Listing"
  },
  {
    name: "TomTom",
    careerUrl: "https://www.tomtom.com/careers/joboverview/",
    searchUrl:
      "https://www.tomtom.com/careers/joboverview/?query=frontend",
    ats: {
      type: "lever-eu",
      company: "tomtom"
    }
  },
  {
    name: "KLM",
    careerUrl: "https://careers.klm.com/en/jobs/",
    searchUrl:
      "https://careers.klm.com/en/jobs/"
  }
];

async function fetchGreenhouseJobs(companyConfig) {
  try {
    const url = `https://boards-api.greenhouse.io/v1/boards/${companyConfig.ats.board}/jobs?content=true`;
    const response = await axios.get(url);

    return response.data.jobs
      .map((job) => ({
        source: "Company Career Page",
        company: companyConfig.name,
        title: job.title,
        location: job.location?.name || "Not specified",
        url: job.absolute_url,
        description: cleanText(job.content || ""),
        tags: "greenhouse",
        type: "company-live"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error(`${companyConfig.name} Greenhouse error:`, error.message);
    return [];
  }
}

async function fetchLeverJobs(companyConfig) {
  try {
    const url = `https://api.eu.lever.co/v0/postings/${companyConfig.ats.company}?mode=json`;
    const response = await axios.get(url);

    return response.data
      .map((job) => ({
        source: "Company Career Page",
        company: companyConfig.name,
        title: job.text,
        location: job.categories?.location || "Not specified",
        url: job.hostedUrl,
        description: cleanText(job.descriptionPlain || job.description || ""),
        tags: [
          job.categories?.team,
          job.categories?.department,
          job.categories?.commitment
        ]
          .filter(Boolean)
          .join(" "),
        type: "company-live"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error(`${companyConfig.name} Lever error:`, error.message);
    return [];
  }
}

async function fetchSmartRecruitersJobs(companyConfig) {
  try {
    const url = `https://api.smartrecruiters.com/v1/companies/${companyConfig.ats.companyId}/postings`;
    const response = await axios.get(url);

    return response.data.content
      .map((job) => ({
        source: "Company Career Page",
        company: companyConfig.name,
        title: job.name,
        location: job.location?.city || job.location?.region || "Not specified",
        url: job.ref,
        description: cleanText(job.name || ""),
        tags: job.department?.label || "",
        type: "company-live"
      }))
      .filter(containsSearchKeyword);
  } catch (error) {
    console.error(`${companyConfig.name} SmartRecruiters error:`, error.message);
    return [];
  }
}

async function fetchCompanyLiveJobs(companyConfig) {
  if (!companyConfig.ats) return [];

  if (companyConfig.ats.type === "greenhouse") {
    return fetchGreenhouseJobs(companyConfig);
  }

  if (companyConfig.ats.type === "lever-eu") {
    return fetchLeverJobs(companyConfig);
  }

  if (companyConfig.ats.type === "smartrecruiters") {
    return fetchSmartRecruitersJobs(companyConfig);
  }

  return [];
}

function generateCompanyCareerSearchCards() {
  const searchTerms = [
    "frontend developer",
    "angular developer",
    "vue developer",
    "java backend developer"
  ];

  const cards = [];

  COMPANIES.forEach((company) => {
    searchTerms.forEach((term) => {
      const googleFallback = `https://www.google.com/search?q=${encodeURIComponent(
        `site:${company.careerUrl.replace(/^https?:\/\//, "")} ${term}`
      )}`;

      cards.push({
        source: "Official Career Search",
        company: company.name,
        title: `${term} openings at ${company.name}`,
        location: "Company career page",
        url: company.searchUrl || googleFallback,
        description: `Open ${company.name} official career page and search for "${term}".`,
        tags: term,
        type: "company-search"
      });
    });
  });

  return cards;
}

/**
 * Existing aggregated jobs tab endpoint
 */
app.get("/jobs", async (req, res) => {
  try {
    const [arbeitnowJobs, remotiveJobs, remoteOkJobs] = await Promise.all([
      fetchArbeitnowJobs(),
      fetchRemotiveJobs(),
      fetchRemoteOKJobs()
    ]);

    let jobs = [
      ...arbeitnowJobs,
      ...remotiveJobs,
      ...remoteOkJobs,
      ...generateLinkedInLinks()
    ];

    jobs = dedupeJobs(jobs)
      .map((job) => ({
        ...job,
        score: scoreJob(job)
      }))
      .sort((a, b) => b.score - a.score);

    res.json(jobs);
  } catch (error) {
    console.error("Job aggregation error:", error);
    res.status(500).json({
      message: "Error fetching jobs"
    });
  }
});

/**
 * New company career page tab endpoint
 */
app.get("/company-jobs", async (req, res) => {
  try {
    const liveJobResults = await Promise.all(
      COMPANIES.map((company) => fetchCompanyLiveJobs(company))
    );

    const liveJobs = liveJobResults.flat();

    let jobs = [
      ...liveJobs,
      ...generateCompanyCareerSearchCards()
    ];

    jobs = dedupeJobs(jobs)
      .map((job) => ({
        ...job,
        description: cleanText(job.description),
        score: scoreJob(job)
      }))
      .sort((a, b) => {
        if (a.type === "company-live" && b.type !== "company-live") return -1;
        if (a.type !== "company-live" && b.type === "company-live") return 1;
        return b.score - a.score;
      });

    res.json(jobs);
  } catch (error) {
    console.error("Company jobs error:", error);
    res.status(500).json({
      message: "Error fetching company jobs"
    });
  }
});

app.get("/", (req, res) => {
  res.send("Job Finder Backend is running. Use /jobs or /company-jobs.");
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});